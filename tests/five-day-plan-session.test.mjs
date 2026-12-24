// The lasting sign-in: api/five-day-plan-session.js, with Google and Redis faked.
import test from "node:test";
import assert from "node:assert/strict";
import { makeHandler } from "../api/five-day-plan-session.js";
import { makeHandler as makeSync } from "../api/five-day-plan.js";
process.env.PUBLIC_GOOGLE_CLIENT_ID = "ours.apps.googleusercontent.com"; process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";

function world() {
  const db = new Map(), cmds = [];
  const f = async (url, o = {}) => {
    if (url.includes("tokeninfo")) { const who = decodeURIComponent(url.split("id_token=")[1]); return { ok: ["owner", "guest"].includes(who), json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: who, email: who + "@example.com", email_verified: "true", name: "Sam; Reader", given_name: "Sam", picture: "https://pics.test/a.jpg", exp: String(Date.now() / 1000 + 3600) }) }; }
    const c = JSON.parse(o.body); cmds.push(c); const [cmd, k, v] = c;
    return { ok: true, json: async () => ({ result: cmd === "GET" ? db.get(k) ?? null : cmd === "SET" ? (db.set(k, v), "OK") : cmd === "DEL" ? Number(db.delete(k)) : 1 }) };
  };
  const run = async (h, method, bearer, { cookie, body } = {}) => { const r = { h: {}, setHeader(k, v) { this.h[k] = v; }, end(s) { this.body = s ? JSON.parse(s) : undefined; } }; await h({ method, headers: { ...(bearer ? { authorization: "Bearer " + bearer } : {}), ...(cookie ? { cookie } : {}) }, body }, r); return r; };
  return { db, cmds, run, h: makeHandler(f, { REFLECTION_EMAILS: "owner@example.com" }), sync: makeSync(f) };
}
const secret = r => r.h["Set-Cookie"][0].split(";")[0], start = async (w, who) => secret(await w.run(w.h, "POST", who));

test("a Google sign-in becomes a session: the secret is hidden from the page and stored only as a hash, with no name or email", async () => {
  const w = world(), r = await w.run(w.h, "POST", "guest"), [key, me] = r.h["Set-Cookie"], id = secret(r).split("=")[1];
  assert.equal(r.statusCode, 204); assert.match(key, /HttpOnly; Secure; SameSite=Strict/); assert.match(key, /Path=\/api;/); assert.doesNotMatch(me, /HttpOnly/);
  assert.equal(JSON.parse(decodeURIComponent(me.split(";")[0].slice(7))).name, "Sam; Reader");
  assert.equal(id.length, 43); const stored = JSON.stringify([...w.db]); assert.ok(!stored.includes(id) && !stored.includes("example.com") && !stored.includes("Sam"));
  assert.deepEqual(w.cmds[0].slice(3), ["EX", 180 * 86400]);
});
test("the session opens the person's own plan, and only when the page says it is using it", async () => {
  const w = world(), cookie = await start(w, "owner"); w.db.set("five-day-plan:owner", JSON.stringify({ start: "2026-12-27", nt: 1, on: true, days: {} }));
  const ok = await w.run(w.sync, "GET", "session", { cookie: "a=b; " + cookie }); assert.equal(ok.statusCode, 200); assert.equal(ok.body.state.on, true); assert.equal(ok.body.looks, true);
  assert.equal((await w.run(w.sync, "GET", "session", { cookie: await start(w, "guest") })).body.looks, undefined);
  assert.equal((await w.run(w.sync, "GET", null, { cookie })).statusCode, 401); assert.equal((await w.run(w.sync, "GET", "session")).statusCode, 401);
  assert.equal((await w.run(w.sync, "GET", "session", { cookie: "__Secure-fdp-session=" + "x".repeat(43) })).statusCode, 401);
});
test("renewing keeps the same session; signing out ends it; a session can't start another", async () => {
  const w = world(), cookie = await start(w, "guest");
  const r = await w.run(w.h, "PUT", "session", { cookie, body: { name: "Sam", email: "s@example.com", pic: "javascript:alert(1)" } }); assert.equal(r.statusCode, 204); assert.equal(secret(r), cookie);
  assert.equal(JSON.parse(decodeURIComponent(r.h["Set-Cookie"][1].split(";")[0].slice(7))).pic, ""); assert.equal(w.cmds.at(-1)[0], "EXPIRE");
  assert.equal((await w.run(w.h, "POST", "session", { cookie })).statusCode, 400); assert.equal((await w.run(w.h, "POST", "nobody")).statusCode, 401); assert.equal((await w.run(w.h, "PUT", "guest", { body: {} })).statusCode, 400);
  const out = await w.run(w.h, "DELETE", "session", { cookie }); assert.equal(out.statusCode, 204); assert.ok(out.h["Set-Cookie"].every(c => c.includes("Max-Age=0"))); assert.equal((await w.run(w.sync, "GET", "session", { cookie })).statusCode, 401);
});
