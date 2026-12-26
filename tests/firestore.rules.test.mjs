import test from "node:test";
import assert from "node:assert/strict";

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host) throw new Error("Run through npm run test:rules");
const project = "demo-neuroquest";
const root = "http://" + host + "/v1/projects/" + project + "/databases/(default)/documents";
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function token(uid) {
  const now = Math.floor(Date.now() / 1000);
  return encode({ alg: "none", typ: "JWT" }) + "." + encode({
    iss: "https://securetoken.google.com/" + project, aud: project,
    sub: uid, user_id: uid, iat: now, exp: now + 3600, auth_time: now,
    email: uid + "@example.com", email_verified: true,
    firebase: { sign_in_provider: "google.com", identities: {} },
  }) + ".";
}
async function request(path, bearer, method = "GET", body) {
  return fetch(root + path, {
    method,
    headers: { ...(bearer ? { Authorization: "Bearer " + bearer } : {}), "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
test("private profiles reject anonymous access", async () => {
  assert.equal((await request("/users/alice")).status, 403);
});
test("private profiles reject cross-user access", async () => {
  assert.equal((await request("/users/alice", token("bob"))).status, 403);
});
test("users cannot list profiles", async () => {
  assert.equal((await request("/users", token("alice"))).status, 403);
});
test("clients cannot publish leaderboard entries", async () => {
  const response = await request("/leaderboard/alice", token("alice"), "PATCH", {
    fields: { uid: { stringValue: "alice" }, xp: { integerValue: "9999999" } },
  });
  assert.equal(response.status, 403);
});
test("clients cannot create privileged profiles", async () => {
  const response = await request("/users/alice", token("alice"), "PATCH", {
    fields: { id: { stringValue: "alice" }, isPlus: { booleanValue: true } },
  });
  assert.equal(response.status, 403);
});

function value(v) {
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return { integerValue: String(v) };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(value) } };
  return { mapValue: { fields: fields(v) } };
}
function fields(object) {
  return Object.fromEntries(Object.entries(object).map(([key, v]) => [key, value(v)]));
}
test("owners can create a basic profile but cannot promote themselves to Plus", async () => {
  const profile = {
    id: "cadet", email: "cadet@example.com", fullName: "Cadet", username: "cadet",
    avatarUrl: "", level: 1, xp: 0, sparks: 0, streakDays: 1,
    lastActiveDate: "2026-01-01", currentStageId: "ai-foundations",
    completedQuestIds: [], inProgressQuestIds: [], openedChests: [],
    mascotRole: "detective", isPlus: false, theme: "neumorphic",
    questScores: {}, skills: [], achievements: [], joinedDate: "Recently", authProvider: "google",
  };
  const name = "projects/" + project + "/databases/(default)/documents/users/cadet";
  const commitUrl = "http://" + host + "/v1/projects/" + project + "/databases/(default)/documents:commit";
  const commit = (write) => fetch(commitUrl, {
    method: "POST", headers: { Authorization: "Bearer " + token("cadet"), "Content-Type": "application/json" },
    body: JSON.stringify({ writes: [write] }),
  });
  const created = await commit({
    update: { name, fields: fields(profile) },
    updateTransforms: [
      { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" },
      { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
    ],
  });
  assert.equal(created.status, 200, await created.text());
  assert.equal((await request("/users/cadet", token("cadet"))).status, 200);
  const promoted = await commit({
    update: { name, fields: fields({ isPlus: true }) },
    updateMask: { fieldPaths: ["isPlus"] },
    updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }],
  });
  assert.equal(promoted.status, 403);
});
