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
