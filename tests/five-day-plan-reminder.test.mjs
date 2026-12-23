// node --test tests/five-day-plan-reminder.test.mjs — WhatsApp reminders, with fakes for Google, Redis and OpenWA.
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { makeHandler } from "../api/five-day-plan-reminder.js";
import { makeHandler as makeSync } from "../api/five-day-plan.js";
import { cairo, reminder, isDone } from "../api/_reminder.js";

const ENV = { KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t", PUBLIC_GOOGLE_CLIENT_ID: "ours", OPENWA_URL: "https://wa.test/", OPENWA_API_KEY: "k", OPENWA_SESSION_ID: "s1",
  OPENWA_WEBHOOK_SECRET: "a-long-webhook-secret", REMINDER_PHONE: "201000000000", REMINDER_EMAIL: "me@example.com", REMINDER_NAME: "Kamel", CRON_SECRET: "cron" };
Object.assign(process.env, ENV);
const PLAN = { start: "2027-01-03", nt: 1, on: true, st: 1, days: {} }; // Day 1 = Sunday 3 January 2027
const KEY = "five-day-plan:111";

function world(at, plan = PLAN) {
  const w = { at: new Date(at), sent: [], down: false, asleep: 0, waits: 0, db: new Map([["five-day-plan-reminder:sub", "111"], [KEY, JSON.stringify(plan)]]) };
  const net = async (url, o = {}) => {
    if (url.startsWith("https://oauth2")) return { ok: true, json: async () => ({ aud: "ours", iss: "accounts.google.com", sub: url.endsWith("me") ? "111" : "222", email: url.endsWith("me") ? "Me@example.com" : "other@example.com", email_verified: "true", exp: String(Date.now() / 1000 + 999) }) };
    if (url.startsWith("https://wa.test")) {
      assert.equal(o.headers["X-API-Key"], "k");
      if (url === "https://wa.test/api/sessions/s1") return w.asleep-- > 0 ? { ok: false, status: 502 } : { ok: true, json: async () => ({ status: "ready" }) };
      assert.equal(url, "https://wa.test/api/sessions/s1/messages/send-text");
      if (w.down) return { ok: false, status: 409 };
      w.sent.push(JSON.parse(o.body)); return { ok: true, status: 201 };
    }
    const [c, k, v, ...f] = JSON.parse(o.body); let result;
    if (c === "GET") result = w.db.get(k) ?? null;
    else if (c === "SET") { if (f.includes("NX") && w.db.has(k)) result = null; else { w.db.set(k, v); result = "OK"; } }
    else result = w.db.delete(k) ? 1 : 0;
    return { ok: true, json: async () => ({ result }) };
  };
  const h = makeHandler(net, () => w.at, async () => { w.waits++; }), sync = makeSync(net);
  w.cron = async (auth = "Bearer cron") => { const r = await h(new Request("https://x/api", { headers: { authorization: auth } })); return { status: r.status, ...(await r.json()) }; };
  w.reply = async (data, { secret = ENV.OPENWA_WEBHOOK_SECRET, at: ts = w.at.toISOString() } = {}) => {
    const body = JSON.stringify({ event: "message.received", timestamp: ts, sessionId: "s1", data: { from: "201000000000@c.us", fromMe: false, isGroup: false, ...data } });
    const r = await h(new Request("https://x/api", { method: "POST", body, headers: { "x-openwa-signature": "sha256=" + createHmac("sha256", secret).update(body).digest("hex") } }));
    return { status: r.status, ...(await r.json()) };
  };
  w.sync = async (method, who, body) => { const res = { setHeader() {}, end(s) { this.body = s && JSON.parse(s); } }; await sync({ method, headers: { authorization: "Bearer " + who }, body }, res); return res; };
  w.day = i => JSON.parse(w.db.get(KEY)).days[i];
  return w;
}
const MORN = "2027-01-03T05:05:00Z", EVE = "2027-01-03T19:05:00Z"; // 07:05 and 21:05 in Cairo (winter)

test("Cairo's clock, in winter and summer time", () => {
  assert.deepEqual(cairo(new Date("2027-01-03T22:30:00Z")), { iso: "2027-01-04", slot: "morning" });
  assert.deepEqual(cairo(new Date("2027-07-04T18:00:00Z")), { iso: "2027-07-04", slot: "evening" });
  assert.deepEqual(cairo(new Date("2027-07-04T21:30:00Z")), { iso: "2027-07-05", slot: "morning" }); // UTC+3
});

test("morning reminder once, evening nudge while the day is open", async () => {
  const w = world(MORN);
  assert.deepEqual(await w.cron(), { status: 200, sent: true, slot: "morning", day: 1 });
  assert.equal(w.sent[0].chatId, "201000000000@c.us");
  assert.equal(w.sent[0].text, "☀️ *Good morning, Kamel*\nDay 1 of 260\n\n📖 *Read*\nGenesis 1–3\nMatthew 1\n\n✍️ *Reflect*\nWhat stood out to you today?\nbible.kamelnabil.com/five-day-plan\n\nReply *done* when you finish.");
  assert.equal((await w.cron()).why, "already sent");
  w.at = new Date(EVE); assert.equal((await w.cron()).sent, true);
  assert.match(w.sent[1].text, /still open/); assert.equal(w.sent.length, 2);
});

test("no nudge once the day is read; a half-read day names only what's left", async () => {
  const done = world(EVE, { ...PLAN, days: { 0: { done: true, t: 1 } } });
  assert.equal((await done.cron()).why, "nothing due"); assert.equal(done.sent.length, 0);
  const half = world(EVE, { ...PLAN, days: { 0: { o: true, t: 1 } } });
  await half.cron(); assert.ok(!half.sent[0].text.includes("Genesis")); assert.ok(half.sent[0].text.includes("Matthew 1"));
});

test("rest days, before the start and after the end", () => {
  const all = Object.fromEntries([0, 1, 2, 3, 4].map(i => [i, { done: true, t: 1 }])), { 1: _, ...gap } = all;
  assert.equal(reminder({ ...PLAN, days: all }, "2027-01-08", "morning", "en"), null);
  const m = reminder({ ...PLAN, days: gap }, "2027-01-08", "morning", "en");
  assert.equal(m.idx, 1); assert.match(m.text, /^🌿 \*Rest day\*\n1 reading is waiting/);
  assert.equal(reminder({ ...PLAN, days: gap }, "2027-01-08", "evening", "en"), null);
  assert.equal(reminder(PLAN, "2027-01-02", "morning", "en"), null);
  assert.equal(reminder(PLAN, "2028-01-10", "morning", "en"), null);
  assert.equal(reminder({ ...PLAN, on: false }, "2027-01-03", "morning", "en"), null);
  assert.match(reminder(PLAN, "2027-01-03", "morning", "ar").text, /التكوين/);
});

test("a \"done\" reply ticks the reminded day, keeps its note, and quiets the evening", async () => {
  const w = world(MORN, { ...PLAN, days: { 0: { note: "kept", t: 1 } } });
  await w.cron();
  assert.deepEqual(await w.reply({ body: "Done!" }), { status: 200, ticked: true, day: 1 });
  assert.deepEqual(w.day(0), { done: true, note: "kept", t: w.at.getTime() });
  assert.match(w.sent[1].text, /Day 1 is read/);
  assert.equal((await w.reply({ body: "تم" })).ticked, false);
  w.at = new Date(EVE); assert.equal((await w.cron()).sent, false);
});

test("a reply after midnight still ticks the day it was reminded about", async () => {
  const w = world(EVE); await w.cron(); w.at = new Date("2027-01-03T22:20:00Z");
  assert.equal((await w.reply({ body: "خلصت" })).day, 1);
});

test("only Kamel's own signed, fresh, whole-word reply counts", async () => {
  const w = world(MORN); await w.cron();
  assert.equal((await w.reply({ body: "done" }, { secret: "another-secret-entirely" })).status, 401);
  for (const d of [{ body: "not done yet" }, { body: "done", from: "20999@c.us" }, { body: "done", isGroup: true }, { body: "done", fromMe: true }, { body: "done", from: "5@lid" }, { body: "done", from: "5@lid", senderPhone: "20999" }])
    assert.equal((await w.reply(d)).ticked, false, JSON.stringify(d));
  assert.equal((await w.reply({ body: "done" }, { at: "2027-01-01T00:00:00Z" })).ticked, false);
  assert.equal(w.day(0), undefined);
  assert.equal((await w.reply({ body: "done", from: "5@lid", senderPhone: "201000000000" })).ticked, true);
  assert.ok(isDone("✅") && isDone(" DONE ") && !isDone("") && !isDone("I'm done with this"));
});

test("schedule secret, gateway down (tries again), and off until set up", async () => {
  const w = world(MORN);
  assert.equal((await w.cron("Bearer no")).status, 401);
  w.down = true; assert.equal((await w.cron()).status, 502);
  w.down = false; assert.equal((await w.cron()).sent, true);
  const z = world(MORN); z.asleep = 3; assert.equal((await z.cron()).sent, true); assert.deepEqual([z.waits, z.sent.length], [3, 1], "wakes a sleeping gateway, sends once");
  const gone = world(MORN); gone.asleep = 99; assert.equal((await gone.cron()).status, 502); assert.equal(gone.sent.length, 0);
  const key = process.env.OPENWA_API_KEY; delete process.env.OPENWA_API_KEY;
  assert.equal((await world(MORN).cron()).why, "reminders are not set up"); process.env.OPENWA_API_KEY = key;
});

test("sync: links the reminder to its owner only, and an older open page can't undo a WhatsApp tick", async () => {
  const w = world(MORN); w.db.delete("five-day-plan-reminder:sub");
  await w.sync("GET", "other"); assert.equal(w.db.has("five-day-plan-reminder:sub"), false);
  await w.sync("GET", "me"); assert.equal(w.db.get("five-day-plan-reminder:sub"), "111");
  await w.cron(); await w.reply({ body: "done" });
  await w.sync("PUT", "me", { ...PLAN, days: { 1: { done: true, note: "", t: 5 } } });
  assert.ok(w.day(0).done && w.day(1).done);
  await w.sync("PUT", "me", { ...PLAN, days: { 0: { done: false, note: "", t: w.at.getTime() + 1 } } });
  assert.equal(w.day(0).done, false, "a later untick still wins");
});
