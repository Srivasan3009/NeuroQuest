# Security Policy

## Secret & Environment Handling

- All `.env` and `.env.*` files (except the secret-free `.env.example` template) are excluded via `.gitignore`.
- `GEMINI_API_KEY` is read strictly on the server inside `server.ts` and is never exposed in `VITE_*` client environment variables or frontend bundles.
- Client-side Firebase configuration (`firebase-applet-config.json`) contains only public project identifiers, while all user data and leaderboard writes are enforced server-side by `firestore.rules`.

## Server & API Safeguards

- `server.ts` disables `x-powered-by`, sets standard browser security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, and HSTS in production), and caps request bodies at `100kb`.
- `POST /api/tutor` enforces same-origin validation when an `Origin` header is present, applies per-IP sliding-window rate limits (20/min, 120/hr), sanitizes context fields before inserting them into system instructions, and returns safe generic messages on unexpected server errors.
- Profile avatars strictly allow only `https://` URLs or base64-encoded raster images (`png`, `jpeg`, `webp`, `gif`), blocking script-capable `javascript:`, HTML, and SVG data URIs on both client and Firestore rules.

## Firestore Security Controls

See `security_spec.md` and `firestore.rules` for full data invariants, identity isolation (`/users/{userId}`), verified email checks, email ownership binding, URL/date/provider validation, and schema allowlists.

## Reporting a Vulnerability

If you discover a security issue in NeuroQuest AI Academy, please avoid opening a public issue with exploit details or credentials. Report it privately to the repository maintainer with reproduction steps and impact notes.
