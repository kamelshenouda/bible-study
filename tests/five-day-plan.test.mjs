// node --test tests/five-day-plan.test.mjs — Five-Day plan logic, merge rules and its sync API (fakes for Google/Redis).
import test from "node:test";
import { isOwner } from "../api/_sync.js";
import assert from "node:assert/strict";
import F from "../books/five-day-plan/src/fiveday.cjs";
import { makeHandler } from "../api/five-day-plan.js";

test("plan: OT read once in order; NT read exactly k times; every reading day has both", () => {
  assert.equal(F.OT_CH.length, 929); assert.equal(F.NT_CH.length, 260);
  const ot = []; for (let i = 0; i < F.DAYS; i++) { const d = F.otDay(i); assert.ok(d.length >= 3 && d.length <= 4, "3–4 OT chapters on day " + i); ot.push(...d); }
  assert.deepEqual(ot, F.OT_CH);
  for (const k of F.NT_OPTS) {
    const nt = []; for (let i = 0; i < F.DAYS; i++) { const d = F.ntDay(i, k); assert.equal(d.length, k); nt.push(...d); }
    for (let r = 0; r < k; r++) assert.deepEqual(nt.slice(r * 260, r * 260 + 260), F.NT_CH, `NT round ${r + 1} of ${k}`);
  }
});

test("dates: Sunday–Thursday reading, Fri/Sat rest pointing at the next reading", () => {
  const start = "2026-12-13"; // a Sunday
  assert.equal(F.fromIso(start).getDay(), 0);
  assert.equal(F.iso(F.dateOf(start, 4)), "2026-12-17"); // Thu
  assert.equal(F.iso(F.dateOf(start, 5)), "2026-12-20"); // next Sun
  assert.deepEqual(F.position(start, new Date(2026, 11, 12)), { kind: "before", idx: 0, w: -1 });
  assert.deepEqual(F.position(start, new Date(2026, 11, 15)), { kind: "read", idx: 2, w: 0 });
  assert.deepEqual(F.position(start, new Date(2026, 11, 19)), { kind: "rest", idx: 5, w: 0 });
  assert.equal(F.position(start, new Date(2027, 11, 12)).kind, "complete");
  assert.equal(F.iso(F.nextSunday(new Date(2026, 11, 16))), "2026-12-20");
});

test("passage: Arabic ranges are isolated so they don't display reversed", () => {
  assert.equal(F.passage(F.otDay(0), F.OT, "en"), "Genesis 1–3");
  assert.equal(F.passage([[0, 50], [1, 1]], F.OT, "ar"), "التكوين ⁦50⁩؛ الخروج ⁦1⁩");
  assert.equal(F.passage(F.ntDay(0, 4), F.NT, "ar"), "متى ⁦1–4⁩");
});

test("cleanState: drops bad input, keeps only valid days", () => {
  assert.equal(F.cleanState({ start: "2026-12-14", nt: 4, days: {} }), null, "Monday start");
  assert.equal(F.cleanState({ start: "2026-12-13", nt: 3, days: {} }), null);
  assert.equal(F.cleanState({ start: "2026-02-30", nt: 1 }), null);
  const s = F.cleanState({ start: "2026-12-13", nt: 2, st: 5, days: { 0: { done: true, note: "x", t: 1 }, 260: { done: true }, "-1": { done: true }, "01": { done: true }, 3: { done: "yes", note: 7 }, 4: { note: "y".repeat(F.NOTE_MAX + 1000), t: 2 } } });
  assert.deepEqual(Object.keys(s.days), ["0", "4"]);
  assert.equal(s.days[4].note.length, F.NOTE_MAX);
});

test("mergeState: newer settings win; each day keeps its latest change, including unticks", () => {
  const a = { start: "2026-12-13", nt: 4, st: 10, days: { 0: { done: true, note: "", t: 5 }, 1: { done: true, note: "a", t: 1 } } };
  const b = { start: "2026-12-20", nt: 2, st: 20, days: { 0: { done: false, note: "", t: 9 }, 1: { done: true, note: "old", t: 0 }, 2: { done: true, note: "", t: 3 } } };
  const m = F.mergeState(a, b);
  assert.equal(m.start, "2026-12-20"); assert.equal(m.nt, 2);
  assert.deepEqual(m.days[0], { done: false, note: "", t: 9 }, "untick on the other device wins");
  assert.equal(m.days[1].note, "a"); assert.ok(m.days[2].done);
  assert.deepEqual(F.mergeState(b, a), m, "order doesn't matter when times differ");
  assert.deepEqual(F.mergeState(null, a), F.cleanState(a));
});

// ---- API with fakes ----
process.env.PUBLIC_GOOGLE_CLIENT_ID = "ours.apps.googleusercontent.com";
process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";
const later = String(Math.floor(Date.now() / 1000) + 3600);
const TOKENS = { alice: { aud: "ours.apps.googleusercontent.com", iss: "accounts.google.com", sub: "111", exp: later },
  otherApp: { aud: "else.apps.googleusercontent.com", iss: "accounts.google.com", sub: "111", exp: later } };
function fakes() {
  const db = new Map(), calls = [];
  const handler = makeHandler(async (url, opts = {}) => {
    calls.push(url);
    if (url.startsWith("https://oauth2.googleapis.com/tokeninfo")) { const info = TOKENS[decodeURIComponent(url.split("id_token=")[1])]; return { ok: !!info, json: async () => info }; }
    const [cmd, key, val] = JSON.parse(opts.body);
    const result = cmd === "GET" ? (db.get(key) ?? null) : cmd === "SET" ? (db.set(key, val), "OK") : (db.delete(key), 1);
    return { ok: true, json: async () => ({ result }) };
  });
  return { db, calls, handler };
}
async function call(handler, method, who, body) {
  const res = { headers: {}, statusCode: 200, setHeader(k, v) { this.headers[k] = v; }, end(s) { this.body = s ? JSON.parse(s) : undefined; } };
  await handler({ method, headers: who ? { authorization: "Bearer " + who } : {}, body }, res);
  return res;
}

test("API: own key, cleaned, refuses other apps, deletes", async () => {
  const { handler, db, calls } = fakes();
  assert.equal((await call(handler, "GET", "otherApp")).statusCode, 401);
  assert.ok(calls.every(u => !u.startsWith("https://redis")));
  const put = await call(handler, "PUT", "alice", { start: "2026-12-13", nt: 4, days: { 1: { done: true, note: "hi", t: 3 }, 999: { done: true } } });
  assert.equal(put.statusCode, 200);
  assert.deepEqual([...db.keys()], ["five-day-plan:111"]);
  assert.deepEqual((await call(handler, "GET", "alice")).body.state.days, { 1: { done: true, note: "hi", t: 3 } });
  assert.equal((await call(handler, "PUT", "alice", { start: "2026-12-14", nt: 4 })).statusCode, 400);
  assert.equal((await call(handler, "DELETE", "alice")).statusCode, 204);
  assert.equal(db.size, 0);
});

test("looks: only the accounts in REFLECTION_EMAILS, with an email Google verified, may switch", () => {
  const e = { REFLECTION_EMAILS: "one@example.com, Two@example.com" };
  assert.equal(isOwner({ sub: "1", email: "two@example.com" }, e), true);
  assert.equal(isOwner({ sub: "2", email: "guest@example.com" }, e), false);
  assert.equal(isOwner({ sub: "3", email: "" }, e), false);
  assert.equal(isOwner({ sub: "4", email: "" }, {}), false);
});

test("a plan can start on any day: a short first week, then Sunday to Thursday", () => {
  const tue = new Date(2026, 11, 29), s = F.startOn(tue), at = d => F.position(s.start, F.addDays(tue, d), s.lag);
  assert.deepEqual(s, { start: "2026-12-27", lag: 2 });
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => F.iso(F.dateOf(s.start, i, s.lag))), ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-03", "2027-01-04", "2027-01-05"]);
  assert.deepEqual([-1, 0, 2, 3, 4, 5].map(d => { const p = at(d); return [p.kind, p.idx, p.w]; }), [["before", 0, -1], ["read", 0, 0], ["read", 2, 0], ["rest", 3, 0], ["rest", 3, 0], ["read", 3, 1]]);
  for (let i = 0; i < F.DAYS; i++) assert.ok(F.dateOf(s.start, i, s.lag).getDay() < 5);
  assert.deepEqual(F.startOn(new Date(2026, 11, 25)), { start: "2026-12-27", lag: 0 }); // Friday and Saturday: Sunday
  assert.deepEqual(F.startOn(new Date(2026, 11, 26)), { start: "2026-12-27", lag: 0 });
  assert.deepEqual(F.startOn(new Date(2026, 11, 27)), { start: "2026-12-27", lag: 0 });
  const c = F.cleanState({ ...s, nt: 1, on: true, days: {} }); assert.deepEqual([c.start, c.lag], [s.start, 2]);
});

test("lag shifts the plan; new settings fields are cleaned and merged", () => {
  const start = "2026-01-04"; // a Sunday
  const wed3 = new Date(2026, 0, 21); // week 3, Wednesday → calendar day 13
  assert.deepEqual(F.position(start, wed3), { kind: "read", idx: 13, w: 2 });
  assert.deepEqual(F.position(start, wed3, 13), { kind: "read", idx: 0, w: 0 });
  assert.equal(F.iso(F.dateOf(start, 0, 13)), "2026-01-21");
  assert.equal(F.position(start, new Date(2026, 0, 24), 0).kind, "rest");
  assert.equal(F.position(start, new Date(2027, 0, 10), 6).idx, 259); // week 53: day 260, thanks to the lag
  assert.equal(F.position(start, new Date(2027, 0, 10), 0).kind, "complete");
  const c = F.cleanState({ start, nt: 1, lag: -3, mode: "x", ack: 9999, days: {} });
  assert.deepEqual([c.on, c.lag, c.mode, c.ack], [false, 0, "", 260]);
  assert.equal(F.cleanState({ start, nt: 1, days: { 0: { done: true, t: 1 } } }).on, true); // older saves count as begun
  const m = F.mergeState({ start, nt: 1, on: true, lag: 4, mode: "spread", ack: 12, st: 5, days: {} }, { start, nt: 1, on: true, st: 2, days: {} });
  assert.deepEqual([m.lag, m.mode, m.ack], [4, "spread", 12]);
});

test("streak: reading days in a row; rest days and today's open reading don't break it", () => {
  const d = (...ids) => Object.fromEntries(ids.map(i => [i, { done: true, note: "", t: 1 }]));
  assert.deepEqual(F.streak(d(0, 1, 2), { kind: "read", idx: 3 }), { cur: 3, best: 3 });   // today (3) not read yet
  assert.deepEqual(F.streak(d(0, 1, 2, 3), { kind: "read", idx: 3 }), { cur: 4, best: 4 }); // today read
  assert.deepEqual(F.streak(d(3, 4), { kind: "rest", idx: 5 }), { cur: 2, best: 2 });       // Fri/Sat after Thu
  assert.deepEqual(F.streak(d(0, 1, 2, 4), { kind: "read", idx: 6 }), { cur: 0, best: 3 }); // day 5 missed
  assert.deepEqual(F.streak(d(0, 1), { kind: "before", idx: 0 }).cur, 0);
});

test("OT twice: every chapter twice, in order, half a year each; old saves read as once", () => {
  const all = []; for (let i = 0; i < F.DAYS; i++) all.push(...F.otDay(i, 2));
  assert.equal(all.length, 929 * 2);
  assert.deepEqual(all.slice(0, 929), F.OT_CH); assert.deepEqual(all.slice(929), F.OT_CH);
  assert.deepEqual(F.otDay(130, 2), F.otDay(0, 2));
  for (let i = 0; i < F.DAYS; i++) assert.ok(F.otDay(i, 2).length >= 7 && F.otDay(i, 2).length <= 8);
  assert.equal(F.cleanState({ start: "2026-01-04", nt: 1, days: {} }).ot, 1);
  assert.equal(F.cleanState({ start: "2026-01-04", nt: 1, ot: 3, days: {} }).ot, 1);
  assert.equal(F.mergeState({ start: "2026-01-04", nt: 1, ot: 2, st: 9, days: {} }, { start: "2026-01-04", nt: 1, st: 1, days: {} }).ot, 2);
});

test("journey: chapters, books read through, and the day each book was finished", () => {
  const all = {}; for (let i = 0; i < F.DAYS; i++) all[i] = { done: true };
  const j = F.journey(all, 1, 2);
  assert.equal(j.ch, 929 + 520); assert.equal(j.total, 929 + 520); assert.equal(j.books, 66);
  assert.ok(j.fin.o.every(x => x >= 0) && j.fin.n.every(x => x >= 0));
  // Genesis is read through on the day that holds Genesis 50, and not before.
  const g50 = [...Array(F.DAYS).keys()].find(i => F.otDay(i, 1).some(([b, c]) => b === 0 && c === 50));
  const upTo = {}; for (let i = 0; i <= g50; i++) upTo[i] = { done: true };
  assert.equal(F.journey(upTo, 1, 1).fin.o[0], g50);
  delete upTo[3];
  const gap = F.journey(upTo, 1, 1);
  assert.equal(gap.fin.o[0], -1, "a skipped day leaves Genesis unfinished");
  assert.equal(gap.read.o[0], 50 - F.otDay(3, 1).length);
  assert.deepEqual(F.journey({}, 1, 4), { ch: 0, total: 929 + 1040, read: { o: F.OT.map(() => 0), n: F.NT.map(() => 0) }, fin: { o: F.OT.map(() => -1), n: F.NT.map(() => -1) }, books: 0 });
});

test("reflections: Markdown subset renders safely and reads back as plain text", () => {
  const md = "Hi **bold** *it* <img src=x onerror=alert(1)>\n- a\n- b\n1. c\n> q";
  const h = F.mdToHtml(md);
  assert.ok(!h.includes("<img"), "HTML is escaped");
  assert.ok(h.includes("<b>bold</b>") && h.includes("<i>it</i>") && h.includes("<ul><li>a</li><li>b</li></ul>") && h.includes("<ol><li>c</li></ol>") && h.includes("<blockquote>q</blockquote>"));
  assert.equal(F.mdPlain("**x** and *y*\n- one\n> two"), "x and y\none\ntwo");
});

test("half-ticked days: one Testament is kept; both make the day read", () => {
  const base = { start: "2026-11-22", nt: 4, days: {} };
  assert.deepEqual(F.cleanState({ ...base, days: { 3: { o: true, t: 5 } } }).days[3], { done: false, note: "", t: 5, o: true });
  assert.equal(F.cleanState({ ...base, days: { 3: { o: true, n: true, t: 5 } } }).days[3].done, true);
  assert.deepEqual(F.cleanState({ ...base, days: { 3: { done: true, o: true, t: 5 } } }).days[3], { done: true, note: "", t: 5 });
});

test("photos API: signed in only, small images only, own keys, delete one or all", async () => {
  const { makeHandler: makePhotos } = await import("../api/five-day-plan-photos.js");
  const db = new Map(), sets = new Map(); let n = 0;
  const handler = makePhotos(async (url, opts = {}) => {
    if (url.startsWith("https://oauth2.googleapis.com/tokeninfo")) { const info = TOKENS[decodeURIComponent(url.split("id_token=")[1])]; return { ok: !!info, json: async () => info }; }
    const [cmd, key, ...rest] = JSON.parse(opts.body), s = sets.get(key) || new Set();
    const result = cmd === "GET" ? (db.get(key) ?? null) : cmd === "SET" ? (db.set(key, rest[0]), "OK")
      : cmd === "SADD" ? (sets.set(key, s.add(rest[0])), 1) : cmd === "SREM" ? (s.delete(rest[0]), 1) : cmd === "SCARD" ? s.size
      : cmd === "SMEMBERS" ? [...s] : ([key, ...rest].forEach(k => { db.delete(k); sets.delete(k); }), 1);
    return { ok: true, json: async () => ({ result }) };
  }, () => Buffer.from([n++, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]));
  const photo = "data:image/jpeg;base64,/9j/4AAQ";
  assert.equal((await call(handler, "POST", "otherApp", { data: photo })).statusCode, 401);
  assert.equal((await call(handler, "POST", "alice", { data: "data:text/html;base64,PGI+" })).statusCode, 400);
  assert.equal((await call(handler, "POST", "alice", { data: "data:image/jpeg;base64," + "A".repeat(430000) })).statusCode, 400);
  const a = (await call(handler, "POST", "alice", { data: photo })).body.id, b = (await call(handler, "POST", "alice", { data: photo })).body.id;
  assert.match(a, /^[a-f0-9]{24}$/); assert.notEqual(a, b);
  const get = (id, q) => { const res = { headers: {}, statusCode: 200, setHeader(k, v) { this.headers[k] = v; }, end(s) { this.body = s ? JSON.parse(s) : undefined; } };
    return handler({ method: q ? "DELETE" : "GET", headers: { authorization: "Bearer alice" }, query: q || { id } }, res).then(() => res); };
  assert.equal((await get(a)).body.data, photo);
  assert.equal((await get("../x")).statusCode, 400);
  assert.equal((await get(null, { id: a })).statusCode, 204);
  assert.equal((await get(a)).statusCode, 404);
  const m = (await call(handler, "POST", "alice", { data: photo, mine: true })).body.id;
  assert.equal((await get(null, { all: "1" })).statusCode, 204);
  assert.equal(db.size, 1); assert.equal((await get(m)).body.data, photo); // the personal journal's photos stay when the plan starts over
  // an entry changed its kind: its photo leaves the personal journal, or joins it; only my own photos move
  const move = (who, ids, mine) => call(handler, "POST", who, { move: ids, mine });
  assert.equal((await move("alice", [m, "../x"], false)).statusCode, 204);
  assert.equal((await get(null, { all: "1" })).statusCode, 204); assert.equal((await get(m)).statusCode, 404);
  const own = (await call(handler, "POST", "alice", { data: photo })).body.id;
  await move("alice", [own], true); await get(null, { all: "1" }); assert.equal((await get(own)).body.data, photo);
  assert.equal((await get(null, { all: "1", mine: "1" })).statusCode, 204); assert.equal((await get(own)).statusCode, 404);
  assert.equal(db.size, 0);
});

test("lifetime: years left until 80 or 90, times through each Testament; past it, the next 10 years", () => {
  assert.deepEqual(F.lifetime(1991, 80, 1, 4, 2026), { age: 35, past: false, years: 45, ot: 45, nt: 180 });
  assert.deepEqual(F.lifetime(1991, 90, 2, 2, 2026), { age: 35, past: false, years: 55, ot: 110, nt: 110 });
  assert.deepEqual(F.lifetime(1940, 80, 1, 1, 2026), { age: 86, past: true, years: 10, ot: 10, nt: 10 });
  assert.equal(F.lifetime(undefined, 70, 1, 1, 2026), null);
  const s = F.cleanState({ start: "2026-12-27", nt: 1, by: 1991, to: 90, days: {} });
  assert.equal(s.by, 1991); assert.equal(s.to, 90);
  const bad = F.cleanState({ start: "2026-12-27", nt: 1, by: "x", to: 75, days: {} });
  assert.equal(bad.by, undefined); assert.equal(bad.to, undefined);
  const m = F.mergeState({ start: "2026-12-27", nt: 1, st: 1, days: {} }, { start: "2026-12-27", nt: 1, st: 2, by: 1980, to: 90, days: {} });
  assert.equal(m.by, 1980); assert.equal(m.to, 90);
});
test("mergeState: a begun plan is never replaced by a copy that wasn't begun", () => {
  const mine = { start: "2026-11-29", nt: 2, on: true, st: 5, days: { 0: { t: 4, done: true } } };
  const phone = { start: "2026-12-27", nt: 1, on: false, st: 99, by: 1986, days: {} }; // a new phone: only the birth year was typed
  for (const m of [F.mergeState(mine, phone), F.mergeState(phone, mine)]) {
    assert.equal(m.on, true); assert.equal(m.start, "2026-11-29"); assert.equal(m.nt, 2); assert.equal(m.by, 1986); assert.ok(m.days[0].done);
  }
});
test("the birth year: kept when newer settings have none, the newest one wins, emptying the box clears it everywhere", () => {
  const s = { start: "2026-12-27", nt: 1, on: true, days: {} };
  assert.equal(F.mergeState({ ...s, st: 1, by: 1986 }, { ...s, st: 9 }).by, 1986);
  assert.equal(F.mergeState({ ...s, st: 1, by: 1986 }, { ...s, st: 9, by: 1987 }).by, 1987);
  assert.equal(F.mergeState({ ...s, st: 1, by: 1986 }, { ...s, st: 9, by: 0 }).by, 0);
  assert.equal(F.lifetime(0, 80, 1, 1, 2026), null);
});

test("chapters ticked one by one: kept, merged, counted, and a full reading when the last one is ticked", () => {
  const S = days => F.cleanState({ start: "2026-12-27", nt: 1, days }), one = c => S({ 0: { t: 5, c } }).days[0];
  assert.deepEqual(one({ o: [1, 0, 1, -2, "x", 5000] }).c, { o: [0, 1] }); assert.equal(one({ o: ["x"] }).c, undefined);
  const all = one({ o: [0, 1, 2] }); assert.deepEqual([all.o, all.c, all.done], [true, undefined, false]);
  assert.equal(one({ o: [0, 1, 2], n: [0] }).done, true); assert.equal(S({ 0: { t: 1, done: true, c: { o: [1] } } }).days[0].c, undefined);
  const d = one({ o: [0, 2] }), day1 = F.otDay(0, 1); assert.deepEqual(F.readCh(d, "o", day1).map(x => x[1]), [1, 3]); assert.deepEqual(F.readCh(undefined, "o", day1), []); assert.equal(F.readCh(all, "o", day1).length, 3);
  const j = F.journey({ 0: d, 1: { n: true } }, 1, 1); assert.deepEqual([j.ch, j.read.o[0], j.read.n[0]], [3, 2, 1]);
  assert.deepEqual(F.mergeState(S({ 0: { t: 5, c: { o: [0] } } }), S({ 0: { t: 6, c: { o: [0, 1] } } })).days[0].c, { o: [0, 1] });
  // A page still open from before chapters doesn't wipe them.
  const old = S({ 0: { t: 5, c: { o: [0] } } }), sent = () => S({ 0: { t: 7, note: "new" } });
  assert.deepEqual(F.keepMore(old, { v: 2 }, sent()).days[0].c, { o: [0] }); assert.equal(F.keepMore(old, { v: 3 }, sent()).days[0].c, undefined); assert.equal(F.keepMore(old, { v: 2 }, S({ 0: { t: 7, o: true } })).days[0].c, undefined);
});

test("personal journal: cleaned, merged entry by entry, and safe from pages that don't know it", () => {
  const A = 1798500000000, B = A + 1, S = mine => F.cleanState({ start: "2026-12-27", nt: 1, days: {}, mine });
  assert.equal(S({}).mine, undefined); assert.equal(F.isMine(A), true); assert.equal(F.isMine(259.5), false);
  const s = S({ [A]: { d: "2026-12-29", note: "hi", t: 5, sn: "x", other: 1 }, 12: { note: "a day's" }, [B]: "x" }); assert.deepEqual(s.mine, { [A]: { d: "2026-12-29", note: "hi", t: 5 } });
  const m = F.mergeState(S({ [A]: { d: "2026-12-29", note: "old", t: 5 }, [B]: { d: "2026-12-29", note: "kept", t: 1 } }), S({ [A]: { d: "2026-12-29", note: "", t: 6 } })); assert.deepEqual([m.mine[A].note, m.mine[B].note], ["", "kept"]);
  for (const v of [2, 3]) assert.equal(F.keepMore(s, { v }, S()).mine[A].note, "hi"); assert.equal(F.keepMore(s, { v: 8 }, S()).mine, undefined);
  // A page from before photos sends its entries without them: they stay, unless it removed the entry.
  const P = "ab".repeat(12), old = S({ [A]: { note: "hi", t: 5, ph: [P, P, "bad"] }, [B]: { note: "", t: 5, ph: [P] } }); assert.deepEqual([old.mine[A].ph, old.mine[B].ph], [[P], [P]]);
  assert.deepEqual(F.keepMore(old, { v: 4 }, S({ [A]: { note: "hi!", t: 6 } })).mine[A].ph, [P]); assert.equal(F.keepMore(old, { v: 4 }, S({ [A]: { note: "", t: 6 } })).mine[A].ph, undefined);
  // Which photos are only kept, not read: cleaned, and put back when an older page leaves it out.
  assert.equal(F.cleanState(S({ [A]: { note: "", t: 5, ph: [P], ax: [P, "f".repeat(24), 3] } })).mine[A].ax.join(), P); const kept = S({ [A]: { note: "hi", t: 5, ph: [P], ax: [P] } });
  assert.deepEqual(F.keepMore(kept, { v: 5 }, S({ [A]: { note: "hi!", t: 6, ph: [P] } })).mine[A].ax, [P]); assert.equal(F.keepMore(kept, { v: 5 }, S({ [A]: { note: "hi!", t: 6 } })).mine[A].ax, undefined); assert.deepEqual(F.keepMore(kept, { v: 4 }, S({ [A]: { note: "hi!", t: 6 } })).mine[A].ax, [P]); assert.equal(F.keepMore(kept, { v: 6 }, S({ [A]: { note: "hi!", t: 6, ph: [P] } })).mine[A].ax, undefined);
  assert.equal(F.keepMore(old, { v: 5 }, S({ [A]: { note: "hi!", t: 6 } })).mine[A].ph, undefined);
});

test("a photographed page: a drawn line, and each line reading its own way", () => {
  assert.equal(F.mdToHtml("A quiet walk by the river today\n- شمس\n- هوا\n> سلام"), '<div>A quiet walk by the river today</div><ul dir="rtl"><li>شمس</li><li>هوا</li></ul><blockquote dir="rtl">سلام</blockquote>');
  assert.equal(F.mdToHtml("يوم **جميل** جديد\n---\nA quiet walk"), '<div>يوم <b>جميل</b> جديد</div><hr><div dir="ltr">A quiet walk</div>');
  assert.equal(F.mdPlain("a\n---\nb"), "a\n\nb");
});

test("a reflection keeps the date I gave it, also through a page that doesn't know it", () => {
  const S = days => F.cleanState({ start: "2026-01-04", nt: 1, on: true, st: 1, days }), old = S({ 3: { note: "a", t: 5, dt: "2026-02-01", more: { 1: { note: "b", dt: "2026-02-02" }, 2: { note: "c", dt: "never" } } }, 4: { t: 5, dt: "2026-02-01" } });
  assert.equal(old.days[3].dt, "2026-02-01"); assert.equal(old.days[3].more[1].dt, "2026-02-02"); assert.equal(old.days[3].more[2].dt, undefined); assert.equal(old.days[4].dt, undefined);
  const sent = () => S({ 3: { note: "a!", t: 6, more: { 1: { note: "b" } } } }), kept = F.keepMore(old, { v: 6 }, sent()).days[3];
  assert.equal(kept.dt, "2026-02-01"); assert.equal(kept.more[1].dt, "2026-02-02"); assert.equal(kept.note, "a!"); assert.equal(F.keepMore(old, { v: 7 }, sent()).days[3].dt, undefined);
  assert.equal(F.mergeState(old, S({ 3: { note: "a", t: 7, dt: "2026-03-01" } })).days[3].dt, "2026-03-01");
});

test("titles end without a full stop; a question, dots and B.C. stay", () => {
  for (const [a, b] of [["God keeps His promise.", "God keeps His promise"], ["ربنا أمين.", "ربنا أمين"], ["He said \"come.\"", "He said \"come\""], ["Where am I?", "Where am I?"], ["He waited…", "He waited…"], ["He waited...", "He waited..."], ["Babylon, 605 B.C.", "Babylon, 605 B.C."], ["No stop", "No stop"], ["", ""]]) { assert.equal(F.noStop(a), b); assert.equal(F.noStop(b), b); }
});

test("a pinned reflection stays pinned, also through a page that doesn't know pins", () => {
  const A = "1767225600000", S = (days, mine) => F.cleanState({ start: "2026-01-04", nt: 1, on: true, st: 1, days, mine }), old = S({ 3: { note: "a", t: 5, pin: true, more: { 1: { note: "b", pin: true }, 2: { note: "c", pin: 1 } } }, 4: { t: 5, pin: true } }, { [A]: { note: "m", t: 5, pin: true } });
  assert.equal(old.days[3].pin, true); assert.equal(old.days[3].more[1].pin, true); assert.equal(old.days[3].more[2].pin, undefined); assert.equal(old.days[4].pin, undefined); assert.equal(old.mine[A].pin, true);
  const sent = () => S({ 3: { note: "a!", t: 6, more: { 1: { note: "b" } } } }, { [A]: { note: "m!", t: 6 } });
  for (const v of [4, 6, 7]) { const k = F.keepMore(old, { v }, sent()); assert.equal(k.days[3].pin, true); assert.equal(k.days[3].more[1].pin, true); assert.equal(k.mine[A].pin, true); assert.equal(k.mine[A].note, "m!"); }
  const off = F.keepMore(old, { v: 8 }, sent()); assert.equal(off.days[3].pin, undefined); assert.equal(off.mine[A].pin, undefined); assert.equal(F.mergeState(old, off).mine[A].pin, undefined);
});
