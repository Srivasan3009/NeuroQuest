import { createHash } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import firebaseConfig from "../firebase-applet-config.json" with { type: "json" };

const WINDOW_SECONDS = 60;
const REQUESTS_PER_WINDOW = 12;
const localWindows = new Map<string, { count: number; expires: number }>();

async function consumeQuota(uid: string): Promise<boolean> {
  const key = "neuroquest:tutor:" + createHash("sha256").update(uid).digest("hex");
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    if (!url.startsWith("https://")) throw new Error("Invalid rate limit configuration");
    const script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n";
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", script, "1", key, String(WINDOW_SECONDS)]),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Rate limit service unavailable");
    const result = await response.json() as { result?: number };
    if (typeof result.result !== "number") throw new Error("Invalid rate limit response");
    return result.result <= REQUESTS_PER_WINDOW;
  }
  // Serverless instances do not share memory. Require a shared limiter in production.
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new Error("Shared rate limit service is required");
  }
  const now = Date.now();
  for (const [id, window] of localWindows) if (window.expires <= now) localWindows.delete(id);
  if (localWindows.size >= 10000 && !localWindows.has(key)) return false;
  const window = localWindows.get(key) ?? { count: 0, expires: now + WINDOW_SECONDS * 1000 };
  window.count++;
  localWindows.set(key, window);
  return window.count <= REQUESTS_PER_WINDOW;
}

export async function requireTutorUser(req: Request, res: Response, next: NextFunction) {
  const match = /^Bearer ([A-Za-z0-9_.-]+)$/.exec(req.get("authorization") || "");
  if (!match || match[1].length > 8192) {
    return res.status(401).json({ error: "Sign in with Google to use NeuroBot." });
  }
  try {
    // Identity Toolkit verifies the Firebase ID token and returns the associated account.
    const apiKey = process.env.FIREBASE_WEB_API_KEY || firebaseConfig.apiKey;
    const response = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: match[1] }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return res.status(401).json({ error: "Your sign-in has expired. Please sign in again." });
    const data = await response.json() as { users?: Array<{ localId?: string; emailVerified?: boolean; providerUserInfo?: Array<{ providerId?: string }> }> };
    const user = data.users?.[0];
    if (!user?.localId || !user.emailVerified || !user.providerUserInfo?.some((provider) => provider.providerId === "google.com")) {
      return res.status(403).json({ error: "A verified Google account is required." });
    }
    if (!await consumeQuota(user.localId)) {
      res.setHeader("Retry-After", String(WINDOW_SECONDS));
      return res.status(429).json({ error: "Too many tutor requests. Please try again in a minute." });
    }
    return next();
  } catch {
    return res.status(503).json({ error: "Tutor access is temporarily unavailable. Please try again later." });
  }
}
