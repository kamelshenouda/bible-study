// node --test tests/reading-plan.test.mjs — plan logic and the sync API (Google + Redis replaced by fakes).
import test from "node:test";
import assert from "node:assert/strict";
import Plan from "../books/reading-plan/src/plan.cjs";
import { makeHandler } from "../api/reading-plan.js";

test("plan: 1,189 chapters, each exactly once, for every length offered", () => {
  assert.equal(Plan.CHAPTERS.length, 1189);
  for (const n of Plan.LENGTHS) {
    const p = Plan.buildPlan(n);
    assert.equal(p.length, n);
    assert.deepEqual(p.flat(), Plan.CHAPTERS);
    assert.ok(p.every(d => d.length >= 1));
  }
});

test("mergeState: same plan → union; different plan → preferred wins; nulls", () => {
  const a = { days: 90, start: "2026-12-01", done: [0, 2] }, b = { days: 90, start: "2026-12-01", done: [1, 2] };
  assert.deepEqual(Plan.mergeState(a, b).done, [0, 1, 2]);
  assert.deepEqual(Plan.mergeState(a, { ...b, days: 365 }), a);
  assert.deepEqual(Plan.mergeState(null, b), b);
  assert.equal(Plan.mergeState(null, null), null);
});

// ---- API with fakes ----
process.env.PUBLIC_GOOGLE_CLIENT_ID = "ours.apps.googleusercontent.com";
process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";
const later = String(Math.floor(Date.now() / 1000) + 3600), past = String(Math.floor(Date.now() / 1000) - 10);
const TOKENS = {
  alice: { aud: "ours.apps.googleusercontent.com", iss: "https://accounts.google.com", sub: "111", exp: later },
  bob: { aud: "ours.apps.googleusercontent.com", iss: "accounts.google.com", sub: "222", exp: later },
  otherApp: { aud: "someone-else.apps.googleusercontent.com", iss: "accounts.google.com", sub: "111", exp: later },
  expired: { aud: "ours.apps.googleusercontent.com", iss: "accounts.google.com", sub: "111", exp: past },
};
function fakes() {
  const db = new Map(), calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push(url);
    if (url.startsWith("https://oauth2.googleapis.com/tokeninfo")) {
      const info = TOKENS[decodeURIComponent(url.split("id_token=")[1])];
      return { ok: !!info, json: async () => info };
    }
    assert.equal(url, "https://redis.test"); assert.equal(opts.headers.Authorization, "Bearer t");
    const [cmd, key, val] = JSON.parse(opts.body);
    const result = cmd === "GET" ? (db.get(key) ?? null) : cmd === "SET" ? (db.set(key, val), "OK") : (db.delete(key), 1);
    return { ok: true, json: async () => ({ result }) };
  };
  return { db, calls, handler: makeHandler(fetchImpl) };
}
async function call(handler, method, who, body) {
  const res = { headers: {}, statusCode: 200, setHeader(k, v) { this.headers[k] = v; }, end(s) { this.body = s ? JSON.parse(s) : undefined; } };
  await handler({ method, headers: who ? { authorization: "Bearer " + who } : {}, body }, res);
  return res;
}

test("API: refuses missing, foreign-app and expired tokens without touching storage", async () => {
  const { handler, calls } = fakes();
  assert.equal((await call(handler, "GET", null)).statusCode, 401);
  assert.equal((await call(handler, "GET", "otherApp")).statusCode, 401);
  assert.equal((await call(handler, "GET", "expired")).statusCode, 401);
  assert.equal((await call(handler, "GET", "forged")).statusCode, 401);
  assert.ok(calls.every(u => !u.startsWith("https://redis")), "storage never reached");
});

test("API: save, read back, people kept apart, delete", async () => {
  const { handler, db } = fakes();
  assert.deepEqual((await call(handler, "GET", "alice")).body, { state: null });
  const plan = { days: 180, start: "2026-12-01", done: [3, 1, 1, 999, "x"] };
  const put = await call(handler, "PUT", "alice", plan);
  assert.equal(put.statusCode, 200);
  assert.deepEqual(put.body.state, { days: 180, start: "2026-12-01", done: [1, 3] }, "cleaned before saving");
  assert.deepEqual([...db.keys()], ["reading-plan:111"], "keyed by Google account id");
  assert.deepEqual((await call(handler, "GET", "alice")).body.state.done, [1, 3]);
  assert.deepEqual((await call(handler, "GET", "bob")).body, { state: null }, "bob can't see alice");
  assert.equal((await call(handler, "DELETE", "alice")).statusCode, 204);
  assert.deepEqual((await call(handler, "GET", "alice")).body, { state: null });
});

test("API: rejects bad plans and other methods", async () => {
  const { handler, db } = fakes();
  assert.equal((await call(handler, "PUT", "alice", { days: 7, start: "2026-12-01", done: [] })).statusCode, 400);
  assert.equal((await call(handler, "PUT", "alice", "not json{")).statusCode, 400);
  assert.equal((await call(handler, "POST", "alice", {})).statusCode, 405);
  assert.equal(db.size, 0);
});

test("API: says so when storage isn't set up yet", async () => {
  const { handler } = fakes();
  const url = process.env.KV_REST_API_URL; delete process.env.KV_REST_API_URL;
  try { assert.equal((await call(handler, "GET", "alice")).statusCode, 503); }
  finally { process.env.KV_REST_API_URL = url; }
});
