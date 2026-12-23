// node --test tests/five-day-plan-voice.test.mjs — spoken and typed reflections API, with fake Google, Redis and AI Gateway.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { makeHandler } from "../api/five-day-plan-voice.js";
import { makeHandler as makeSync } from "../api/five-day-plan.js";
const F = createRequire(import.meta.url)("../books/five-day-plan/src/fiveday.cjs");

process.env.PUBLIC_GOOGLE_CLIENT_ID = "ours"; process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";
const PEOPLE = { kamel: { sub: "1", email: "Owner@Example.com", email_verified: "true" }, guest: { sub: "2", email: "guest@example.com", email_verified: "true" }, unverified: { sub: "3", email: "owner@example.com", email_verified: "false" } };
function world(reply) {
  const db = new Map(), sets = new Map(), asked = [];
  const f = async (url, o = {}) => {
    if (url.includes("tokeninfo")) { const p = PEOPLE[url.split("id_token=")[1]]; return { ok: !!p, json: async () => ({ aud: "ours", iss: "accounts.google.com", exp: Date.now() / 1000 + 999, ...p }) }; }
    const b = JSON.parse(o.body);
    if (url.includes("ai-gateway")) { asked.push(b); const r = reply(b, url); return r.status ? { ok: false, status: r.status, json: async () => ({ error: { message: "no credit" } }) } : { ok: true, json: async () => r.text ? r : { choices: [{ finish_reason: "stop", message: { content: JSON.stringify(r) } }] } }; }
    const [c, k, ...v] = b, s = sets.get(k) || new Set();
    const result = c === "SET" ? (db.set(k, v[0]), "OK") : c === "GET" ? db.get(k) ?? null : c === "MGET" ? [k, ...v].map(x => db.get(x) ?? null) : c === "SADD" ? (sets.set(k, s.add(v[0])), 1) : c === "SREM" ? +s.delete(v[0]) : c === "SCARD" ? s.size : c === "SMEMBERS" ? [...s] : ([k, ...v].forEach(x => { db.delete(x); sets.delete(x); }), 1);
    return { ok: true, json: async () => ({ result }) };
  };
  const run = (h, method, who, body, query = {}) => new Promise(ok => { const res = { setHeader() {}, end(x) { ok({ status: res.statusCode, body: x ? JSON.parse(x) : null }); } }; h({ method, query, body, headers: { authorization: "Bearer " + who, "x-vercel-oidc-token": "oidc" } }, res); });
  return { db, sets, asked, f, run, h: makeHandler(f, { REFLECTION_EMAILS: " owner@example.com , other@example.com" }) };
}
const STUDY = { title: "God rescues", principle: "As a man of God, I shall trust God.", sections: [{ heading: "Peter slept", ref: "ACT 12:6", observation: "Peter slept between two soldiers.", points: ["He slept."], balance: "Herod had already killed James.", apply: "I rest." }], live: [{ word: "Rest", text: "Sleep." }], question: "Where?", connect: { day: 9, text: "Both slept." } };

test("only listed, Google-verified accounts may use it; nobody listed means nobody", async () => {
  const w = world(() => ({}));
  assert.equal((await w.run(w.h, "GET", "kamel")).status, 200);
  for (const who of ["guest", "unverified"]) for (const [m, b] of [["GET"], ["POST", { transcript: "hi" }], ["POST", { note: { a: 1 } }]]) assert.equal((await w.run(w.h, m, who, b)).status, 403);
  assert.equal((await w.run(w.h, "GET", "stranger")).status, 401);
  assert.equal((await w.run(makeHandler(w.f, {}), "GET", "kamel")).status, 403);
  assert.equal(w.asked.length, 0, "no AI credit spent on anyone else");
});

test("notes: kept per person, read back by id, replaced and deleted; others can't read them", async () => {
  const w = world(() => ({}));
  const a = (await w.run(w.h, "POST", "kamel", { note: { title: "A" } })).body.id, b = (await w.run(w.h, "POST", "kamel", { note: { title: "B" } })).body.id;
  assert.deepEqual((await w.run(w.h, "GET", "kamel", null, { ids: `${a},${b},nope` })).body.notes, { [a]: { title: "A" }, [b]: { title: "B" } });
  assert.equal((await w.run(w.h, "GET", "guest", null, { ids: a })).status, 403);
  assert.equal((await w.run(w.h, "DELETE", "guest", null, { id: a })).status, 204);
  assert.ok(w.db.has("five-day-plan-note:1:" + a), "another person's delete touches only their own keys");
  assert.equal((await w.run(w.h, "DELETE", "kamel", null, { id: a })).status, 204);
  assert.deepEqual((await w.run(w.h, "GET", "kamel", null, { ids: a })).body.notes, {});
  await w.run(w.h, "DELETE", "kamel", null, { all: "1" });
  assert.equal([...w.db.keys()].length + [...w.sets.keys()].length, 0);
  for (const bad of [{ note: "x" }, { note: null }, { note: [] }, { note: { x: "y".repeat(80000) } }]) assert.equal((await w.run(w.h, "POST", "kamel", bad)).status, 400);
});

test("typed words → notes; the day's reading only helps find chapters; credit running out is 402", async () => {
  const w = world(b => b.messages[0].content.startsWith("You turn") ? { title: "asleep", passage: "acts 12", chapters: ["ACT 12"], saw: ["Peter was asleep."], me: [] } : b.messages[0].content.startsWith("You find") ? [{ point: 1, ref: "ACT 12:6" }] : []);
  const r = await w.run(w.h, "POST", "kamel", { transcript: "acts 12: Peter was asleep....", reading: "Acts 12" });
  assert.equal(r.status, 200); assert.equal(r.body.verses[0].from, 6); assert.deepEqual(r.body.added, []);
  assert.match(w.asked[0].messages[1].content, /<reading>Acts 12<\/reading>/);
  assert.equal((await w.run(world(() => ({ status: 403 })).h, "POST", "kamel", { transcript: "x" })).status, 402);
  assert.equal((await w.run(w.h, "POST", "kamel", { audio: "A".repeat(4000001) })).status, 413);
});

test("Study Notes: the balancing fact is a point; a link to another day only when that day was given", async () => {
  const w = world(b => b.messages[0].content.startsWith("You write") ? STUDY : []);
  const study = { transcript: "Peter was asleep", saw: ["Peter was asleep."], chapters: ["ACT 12"] };
  const none = await w.run(w.h, "POST", "kamel", { study });
  assert.deepEqual(none.body.sections[0].points, ["He slept.", "Herod had already killed James."]);
  assert.equal(none.body.connect, undefined); assert.doesNotMatch(w.asked[0].messages[0].content, /<others>/);
  const linked = await w.run(w.h, "POST", "kamel", { study: { ...study, others: [{ day: 9, passage: "Mark 4", text: "Jesus slept in the storm" }] } });
  assert.deepEqual(linked.body.connect, { day: 9, text: "Both slept." });
  const wrong = await w.run(w.h, "POST", "kamel", { study: { ...study, others: [{ day: 8, passage: "Mark 4", text: "Jesus slept" }] } });
  assert.equal(wrong.body.connect, undefined, "a day that wasn't given can't be invented");
});

test("the day keeps its note id through cleaning and merging, and a full year of long reflections still syncs", async () => {
  const id = "a".repeat(24), start = "2026-12-20";
  assert.equal(F.cleanState({ start, nt: 1, days: { 3: { sn: id } } }).days[3].sn, id);
  assert.equal(F.cleanState({ start, nt: 1, days: { 3: { note: "x", sn: "../" } } }).days[3].sn, undefined);
  assert.equal(F.mergeState({ start, nt: 1, days: { 3: { t: 1 } } }, { start, nt: 1, days: { 3: { t: 2, sn: id } } }).days[3].sn, id);
  const w = world(() => ({})), days = Object.fromEntries(Array.from({ length: 260 }, (_, i) => [i, { note: "ك".repeat(F.NOTE_MAX), t: 1 }]));
  const raw = JSON.stringify({ start, nt: 1, days });
  const res = await new Promise(ok => { const r = { setHeader() {}, end() { ok(r.statusCode); } }; makeSync(w.f)({ method: "PUT", headers: { authorization: "Bearer kamel" }, [Symbol.asyncIterator]: async function* () { yield raw; } }, r); });
  assert.equal(res, 200);
});
