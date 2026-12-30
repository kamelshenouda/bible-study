// node --test tests/five-day-plan-voice.test.mjs — spoken and typed reflections API, with fake Google, Redis and AI Gateway.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { makeHandler } from "../api/five-day-plan-voice.js";
import { STUDY_RULES, STUDY_CHECK_RULES, STUDY_LANG, FOR_ANYONE, OPEN_TO_ALL } from "../api/_voice.js";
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
    const result = c === "INCR" ? (db.set(k, String(Number(db.get(k) || 0) + 1)), Number(db.get(k))) : c === "EXPIRE" ? 1 : c === "SET" ? (db.set(k, v[0]), "OK") : c === "GET" ? db.get(k) ?? null : c === "MGET" ? [k, ...v].map(x => db.get(x) ?? null) : c === "SADD" ? (sets.set(k, s.add(v[0])), 1) : c === "SREM" ? ((n = v.filter(x => s.delete(x)).length) => (s.size || sets.delete(k), n))() : c === "SCARD" ? s.size : c === "SMEMBERS" ? [...s] : ([k, ...v].forEach(x => { db.delete(x); sets.delete(x); }), 1);
    return { ok: true, json: async () => ({ result }) };
  };
  const run = (h, method, who, body, query = {}) => new Promise(ok => { const res = { setHeader() {}, end(x) { ok({ status: res.statusCode, body: x ? JSON.parse(x) : null }); } }; h({ method, query, body, headers: { authorization: "Bearer " + who, "x-vercel-oidc-token": "oidc" } }, res); });
  return { db, sets, asked, f, run, h: makeHandler(f, { REFLECTION_EMAILS: " owner@example.com , other@example.com" }) };
}
const STUDY = { title: "God rescues", principle: "As a man of God, I shall trust God.", sections: [{ heading: "Peter slept", ref: "ACT 12:6", observation: "Peter slept between two soldiers.", points: ["He slept."], balance: "Herod had already killed James.", apply: "I rest." }], live: [{ word: "Rest", text: "Sleep." }], question: "Where?", connect: { day: 9, text: "Both slept." } };

test("everyone signed in may use it, within limits; only Kamel's verified accounts have none", async () => {
  const step = body => body.messages[0].content.startsWith("You turn") ? { title: "t", saw: ["x"], me: [] } : [];
  const w = world(step), go = (who, h = w.h) => w.run(h, "POST", who, { transcript: "x" });
  assert.equal((await go("stranger")).status, 401);
  for (const who of ["guest", "unverified"]) { for (let k = 0; k < 6; k++) assert.equal((await go(who)).status, 200); const r = await go(who); assert.deepEqual([r.status, r.body.error], [429, "daily limit"]); }
  for (let k = 0; k < 9; k++) assert.equal((await go("kamel")).status, 200);
  assert.equal((await go("guest", makeHandler(w.f, {}))).status, 429, "no list set: limits still hold");
  // The month's shared part is used up: others are told so, Kamel goes on, and no credit is spent.
  const m = world(step); m.db.set(`five-day-plan-use:${new Date().toISOString().slice(0, 7)}:shape`, "90");
  assert.equal((await m.run(m.h, "POST", "guest", { transcript: "x" })).status, 402); assert.equal(m.asked.length, 0);
  assert.equal((await m.run(m.h, "POST", "kamel", { transcript: "x" })).status, 200);
});

test("too many requests a minute is waited out, not lost; a wait that is too long is said", async () => {
  let n = 0; const flaky = async (url, o) => url.includes("ai-gateway") && n++ === 0 ? { ok: false, status: 429, json: async () => ({ error: "Rate limit exceeded. Retry after 0s." }) } : w.f(url, o);
  const w = world(b => b.messages[0].content.startsWith("You turn") ? { title: "t", saw: ["x"], me: [] } : []);
  assert.equal((await w.run(makeHandler(flaky, {}), "POST", "guest", { transcript: "x" })).status, 200);
  const long = async (url, o) => url.includes("ai-gateway") ? { ok: false, status: 429, json: async () => ({ error: "Retry after 600s." }) } : w.f(url, o);
  assert.equal((await w.run(makeHandler(long, {}), "POST", "guest", { transcript: "x" })).status, 429);
});

test("Study Notes assume nothing about anyone but Kamel", async () => {
  const count = (text, pairs) => pairs.forEach(([a]) => assert.equal(text.split(a).length, 2, a));
  count(STUDY_RULES, FOR_ANYONE.rules); count(STUDY_CHECK_RULES, FOR_ANYONE.check); for (const l of ["ar", "en"]) count(STUDY_LANG[l], FOR_ANYONE.lang[l]);
  const study = { transcript: "Peter was asleep", saw: ["Peter was asleep."], chapters: ["ACT 12"] }, anyone = { ...STUDY, principle: OPEN_TO_ALL.en + " trust God." };
  const w = world(b => b.messages[0].content.startsWith("You write") ? anyone : []);
  assert.equal((await w.run(w.h, "POST", "guest", { study })).body.principle, anyone.principle);
  for (const b of w.asked) assert.doesNotMatch(b.messages[0].content, /man of God|كرجل لله|شريكة حياتي|my wife|a man's/);
  const k = world(b => b.messages[0].content.startsWith("You write") ? STUDY : []);
  assert.equal((await k.run(k.h, "POST", "kamel", { study })).body.principle, STUDY.principle);
  assert.match(k.asked[0].messages[0].content, /As a man of God, I shall/);
});

test("notes: kept per person, read back by id, replaced and deleted; others can't read them", async () => {
  const w = world(() => ({}));
  const a = (await w.run(w.h, "POST", "kamel", { note: { title: "A" } })).body.id, b = (await w.run(w.h, "POST", "kamel", { note: { title: "B" } })).body.id;
  assert.deepEqual((await w.run(w.h, "GET", "kamel", null, { ids: `${a},${b},nope` })).body.notes, { [a]: { title: "A" }, [b]: { title: "B" } });
  assert.deepEqual((await w.run(w.h, "GET", "guest", null, { ids: a })).body.notes, {});
  assert.equal((await w.run(w.h, "DELETE", "guest", null, { id: a })).status, 204);
  assert.ok(w.db.has("five-day-plan-note:1:" + a), "another person's delete touches only their own keys");
  assert.equal((await w.run(w.h, "DELETE", "kamel", null, { id: a })).status, 204);
  assert.deepEqual((await w.run(w.h, "GET", "kamel", null, { ids: a })).body.notes, {});
  await w.run(w.h, "DELETE", "kamel", null, { all: "1" });
  assert.equal([...w.db.keys()].length + [...w.sets.keys()].length, 0);
  for (const bad of [{ note: "x" }, { note: null }, { note: [] }, { note: { x: "y".repeat(160000) } }]) assert.equal((await w.run(w.h, "POST", "kamel", bad)).status, 400);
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

test("an answer whose connection was lost can be picked up, by its owner only; failures too", async () => {
  const id = "ab".repeat(12), w = world(b => b.messages[0].content.startsWith("You turn") ? { title: "t", saw: ["x"], me: [] } : []), ask = who => w.run(w.h, "GET", who, null, { job: id });
  assert.deepEqual((await ask("kamel")).body, { job: null }, "never arrived");
  let during; const slow = async (u, o) => { if (u.includes("ai-gateway") && !during) during = (await ask("kamel")).body; return w.f(u, o); };
  const r = await w.run(makeHandler(slow, {}), "POST", "kamel", { transcript: "x", job: id });
  assert.deepEqual(during, { job: { running: true } }); assert.deepEqual((await ask("kamel")).body, { job: { status: 200, body: r.body } }); assert.deepEqual((await ask("guest")).body, { job: null });
  const bad = world(() => ({ status: 402 })); await bad.run(bad.h, "POST", "kamel", { transcript: "x", job: id });
  assert.equal((await bad.run(bad.h, "GET", "kamel", null, { job: id })).body.job.status, 402);
});

test("make: both parts in one go; a failure goes on where it stopped and counts once; it gives up in the end", async () => {
  const job = "cd".repeat(12); let broken = true;
  const w = world(b => { const c = b.messages[0].content; return c.startsWith("You turn") ? { title: "t", saw: ["Peter slept"], me: [], chapters: ["ACT 12"] } : c.startsWith("You write") ? broken ? { status: 500 } : { ...STUDY, principle: STUDY.principle.replace("man", "child") } : []; });
  const make = (transcript = "Peter slept") => w.run(w.h, "POST", "guest", { make: { transcript, others: [] }, job }), turns = () => w.asked.filter(b => b.messages[0].content.startsWith("You turn")).length, uses = s => Number(w.db.get([...w.db.keys()].find(k => k.startsWith("five-day-plan-use:") && k.includes(":" + s + ":guest") || k.startsWith("five-day-plan-use:") && k.includes(":" + s + ":2"))));
  const a = (await make()).body.job; assert.deepEqual([a.running, a.err, a.note.saw, a.study, a.over], [false, 502, ["Peter slept"], undefined, false]);
  assert.equal((await make("other words")).status, 400);
  broken = false; const b = (await make()).body.job; assert.equal(b.tries, 2); assert.ok(b.study.principle); assert.equal(turns(), 1, "the reflection isn't made again"); assert.deepEqual([uses("shape"), uses("study")], [1, 1]);
  const n = w.asked.length; assert.ok((await make()).body.job.study); assert.equal(w.asked.length, n, "asking again costs nothing"); assert.ok((await w.run(w.h, "GET", "guest", null, { job })).body.job.study); assert.equal((await w.run(w.h, "GET", "kamel", null, { job })).body.job, null);
  broken = true; let last; for (let k = 0; k < 6; k++) last = (await w.run(w.h, "POST", "guest", { make: { transcript: "x", have: { saw: ["x"], chapters: ["ACT 12"] } }, job: "ef".repeat(12) })).body.job; assert.equal(last.over, true); assert.equal(last.note, undefined);
});

test("translation: same lines in the other language; a missing line is asked for once more; limits hold", async () => {
  const rows = b => [...b.messages[1].content.matchAll(/^(\d+)\. (.*)$/gm)].map(m => ({ line: +m[1], text: "كلام " + m[1] }));
  let skip = true; const w = world(b => { const r = rows(b); if (skip) { skip = false; return r.filter(x => x.line !== 2); } return r; });
  const r = await w.run(w.h, "POST", "guest", { translate: { lines: ["one", "two", "", "four"], to: "ar" } });
  assert.deepEqual([r.status, r.body.lines], [200, ["كلام 1", "كلام 2", "", "كلام 4"]]); assert.equal(w.asked.length, 2); assert.ok(w.asked[1].messages[1].content.includes("2. two") && !w.asked[1].messages[1].content.includes("four"));
  assert.ok(w.asked.every(b => b.providerOptions.gateway.disallowPromptTraining));
  assert.equal((await w.run(w.h, "POST", "guest", { translate: { lines: ["كلام"], to: "en" } })).status, 502, "an answer in the wrong language is refused");
  for (const bad of [{ lines: ["a"], to: "fr" }, { lines: [], to: "ar" }, { lines: [1], to: "ar" }, { lines: ["x".repeat(40001)], to: "ar" }]) assert.equal((await w.run(w.h, "POST", "guest", { translate: bad })).status, 400);
  w.db.set(`five-day-plan-use:${new Date().toISOString().slice(0, 10)}:translate:2`, "6");
  assert.equal((await w.run(w.h, "POST", "guest", { translate: { lines: ["one"], to: "ar" } })).status, 429);
});

test("Arabic notes end in simple Egyptian; Scripture and the principle's opening are never touched", async () => {
  const eg = b => b.messages[0].content.startsWith("You are an Egyptian"), rows = b => [...b.messages[1].content.matchAll(/^(\d+)\. (.*)$/gm)].map(m => ({ line: +m[1], text: m[2] }));
  const fix = s => s.replace("لأكون مثله", "عشان أكون زيه");
  const w = world(b => eg(b) ? rows(b).map(r => r.line === 2 ? { ...r, text: "كلام «متغير»" } : r.line === 3 ? { ...r, text: "أثق في ربنا." } : r.line === 6 ? { ...r, text: "ربنا قال: مش كويس آدم يبقى لوحده." } : { ...r, text: fix(r.text) }) : []);
  const lines = ["دعوة لأكون مثله", "ربنا قال «ليكن نور»", "كرجل لله، أثق في ربنا.", "", "Genesis", "ربنا قال: ليس جيدا أن يكون آدم وحده.", "أتعلم الصبر في عملي النهاردة"];
  const r = await w.run(w.h, "POST", "guest", { egyptian: { lines } });
  assert.deepEqual([r.status, r.body.lines], [200, ["دعوة عشان أكون زيه", ...lines.slice(1, 6), "أتعلم الصبر في شغلي النهارده"]]); assert.ok(!w.asked[0].messages[1].content.includes("Genesis"));
  for (const bad of [{ lines: [] }, { lines: [1] }, { lines: ["x".repeat(40001)] }]) assert.equal((await w.run(w.h, "POST", "guest", { egyptian: bad })).status, 400);
  const AR = { title: "دعوة لأكون مثله", principle: "كرجل لله، أثق في ربنا.", sections: [{ heading: "ربنا صاحي", ref: "ACT 12:6", observation: "بطرس كان نايم.", points: ["لأكون مثله أنام في سلام."], apply: "أنام." }], live: [{ word: "أنام", text: "أصلي." }], question: "إيه اللي مصحيني؟" };
  const study = { transcript: "بطرس كان نايم", saw: ["بطرس كان نايم."], chapters: ["ACT 12"] };
  let ok = true; const k = world(b => eg(b) ? (ok ? rows(b).map(r => ({ ...r, text: fix(r.text) })) : []) : b.messages[0].content.startsWith("You write") ? AR : []);
  const s = (await k.run(k.h, "POST", "kamel", { study })).body; assert.deepEqual([s.title, s.sections[0].points[0], s.eg], ["دعوة عشان أكون زيه", "عشان أكون زيه أنام في سلام.", true]);
  ok = false; const s2 = (await k.run(k.h, "POST", "kamel", { study })).body; assert.deepEqual([s2.title, s2.eg], [AR.title, false], "a failed last step keeps the notes, to be put right later");
  // Every line of the reflection goes through too, and what still has a formal word goes once more.
  const o = world(b => eg(b) ? rows(b).map(r => ({ ...r, text: fix(r.text) })) : b.messages[0].content.startsWith("You turn") ? { title: "ربنا صاحي", saw: ["بطرس كان نايم.", "عايز لأكون مثله."], me: [] } : []);
  assert.deepEqual((await o.run(o.h, "POST", "kamel", { transcript: "بطرس كان نايم" })).body.saw, ["بطرس كان نايم.", "عايز عشان أكون زيه."]); assert.ok(o.asked.find(eg).messages[1].content.includes("نايم")); assert.equal(o.asked.filter(eg).length, 1);
  let turn = 0; const again = world(b => rows(b).map(r => ({ ...r, text: turn++ ? r.text.replace("أريد أن أتكلم إليك", "عايز أكلمك") : r.text })));
  assert.deepEqual((await again.run(again.h, "POST", "kamel", { egyptian: { lines: ["أريد أن أتكلم إليك"] } })).body.lines, ["عايز أكلمك"]); assert.match(again.asked[1].messages[0].content, /أريد، أن، إليك/);
  const down = world(b => eg(b) ? [] : b.messages[0].content.startsWith("You turn") ? { title: "ربنا صاحي", saw: ["بطرس كان نايم."], me: [] } : []), d = (await down.run(down.h, "POST", "kamel", { transcript: "بطرس كان نايم" })).body; assert.deepEqual([d.saw, d.eg], [["بطرس كان نايم."], false], "it couldn't run: the notes stay, and the page asks again later");
  assert.ok(F.formalAr("قصته اللي يراها حسنة") && !F.formalAr("ربنا قال «ليس جيدا» وأنا بثق فيه"));
  for (const s of ["ربنا يريدني أسمع", "أصلي أن يكون عندي صبر", "لأسمع أولادي", "عرفت أنني مستعجل", "أتكلم إليك", "تكون أنت معايا", "لا أستسلم"]) assert.ok(F.formalAr(s), s);
  for (const s of ["على قد ما أقدر", "عايز أفضل قريب منك", "لأن ربنا أمين", "لأول مرة", "سألته", "إني أسمعك وإنت معايا", "ماستسلمش", "هو لأهل بيته", "بفرح بكلامك"]) assert.ok(!F.formalAr(s), s);
});

test("God's help: every point of mine is listed, asked for again when missing, never removed, and stands in my own words in the end", async () => {
  const live = [{ from: [1], word: "Patient.:", text: "I ask You for patience at home." }, { from: [9], word: "x", text: "" }], me = ["I want patience at home.", "I want to pray daily.", "I need to call him."];
  const study = { transcript: "Peter", saw: ["Peter slept."], me, chapters: ["ACT 12"] }, says = b => b.messages[0].content;
  const go = async (more, check = []) => { const w = world(b => says(b).startsWith("You write") ? { ...STUDY, live } : says(b).startsWith("You list") ? more : says(b).startsWith("You are the careful") ? check : []); return { w, s: (await w.run(w.h, "POST", "kamel", { study })).body }; };
  const { w, s } = await go({ live: [{ from: [2], word: "Daily", text: "I pray every day." }] }, Array.from({ length: 12 }, (_, i) => ({ line: i + 1, text: "" })));
  assert.deepEqual(s.live, [{ word: "Patient", text: live[0].text }, { word: "Daily", text: "I pray every day." }, { word: "", text: me[2] }]); assert.equal(s.lv, 1);
  assert.match(w.asked[0].messages[1].content, /<me>\n1\. I want patience/); assert.match(w.asked.find(b => says(b).startsWith("You list")).messages[1].content, /<asked>2, 3<\/asked>/);
  assert.equal((await go("sorry")).s.live.length, 3);
  const old = world(() => ({ live: [{ from: [1, 2], word: "Honest", text: "Both." }] })), ask = (b, who = "guest") => old.run(old.h, "POST", who, { live: b });
  assert.deepEqual((await ask({ transcript: "Peter", saw: [], me })).body, { live: [{ word: "Honest", text: "Both." }, { word: "", text: me[2] }] });
  for (const bad of [{}, { transcript: "x", saw: "x", me: [] }, { transcript: "x", saw: [], me: [1] }]) assert.equal((await ask(bad)).status, 400);
  const off = world(() => ({ status: 500 })); assert.equal((await off.run(off.h, "POST", "guest", { live: { transcript: "x", saw: [], me } })).status, 502, "saved notes keep what they had");
});

test("several reflections a day: cleaned, merged with the day, and safe from pages that don't know them", async () => {
  const id = "b".repeat(24), start = "2026-12-20", day = { note: "a", t: 5, more: { 1: { note: "b", sn: id }, 2: { note: "" }, 9: { note: "no" }, x: { note: "no" } } };
  assert.deepEqual(F.cleanState({ start, nt: 1, days: { 3: day } }).days[3].more, { 1: { note: "b", sn: id } });
  assert.deepEqual(F.cleanState({ start, nt: 1, days: { 3: { more: { 2: { note: "only" } } } } }).days[3].more, { 2: { note: "only" } });
  const w = world(() => ({})), h = makeSync(w.f), put = body => new Promise(ok => { const r = { setHeader() {}, end() { ok(r.statusCode); } }; h({ method: "PUT", body, headers: { authorization: "Bearer kamel" } }, r); });
  const kept = () => JSON.parse([...w.db.values()][0]).days[3];
  await put({ start, nt: 1, days: { 3: day }, v: 2 }); assert.equal(kept().more[1].note, "b");
  await put({ start, nt: 1, days: { 3: { note: "new", t: 9 } } }); assert.deepEqual([kept().note, kept().more[1].note], ["new", "b"]);
  await put({ start, nt: 1, days: { 3: { note: "new", t: 10 } }, v: 2 }); assert.equal(kept().more, undefined, "a page that knows them can remove them");
});

test("similar points together with what they mean for me: every point once, no word changed, and a short clear title", async () => {
  const points = { saw: ["ربنا بيجهز.", "آدم اشتغل.", "ربنا جهز الجنة."], me: ["بأصلي أ-operate زيك.", "محتاج أثق."] }, was = "أنا بأصلي إنك تعلمني أ-operate";
  let answer; const w = world(() => answer), go = async a => { answer = a; return w.run(w.h, "POST", "kamel", { group: { ...points, title: was } }); };
  assert.deepEqual((await go({ title: "ربنا بيجهز كل حاجة الأول", ideas: [{ saw: [2], me: [] }, { saw: [3, 1], me: [1, 2] }] })).body, { title: "ربنا بيجهز كل حاجة الأول", groups: [{ saw: [0, 2], me: [0, 1] }, { saw: [1], me: [] }] });
  assert.deepEqual((await go({ title: "أتعلم أ-operate زيه", ideas: [{ saw: [1, 1, 9], me: [1] }, { saw: [1, "x"], me: [1] }] })).body, { title: was, groups: [{ saw: [0], me: [0] }, { saw: [1], me: [] }, { saw: [2], me: [] }, { saw: [], me: [1] }] }, "forgotten, repeated and made-up numbers; a mixed title is refused");
  for (const bad of ["God prepares first", "ربنا بيجهز كل حاجة قبل ما الإنسان يطلب منه أي حاجة خالص", ""]) assert.equal((await go({ title: bad, ideas: [{ saw: [1], me: [] }] })).body.title, was);
  assert.equal((await go([])).status, 502);
  for (const bad of [{}, { saw: [], me: [] }, { saw: [1], me: [] }, { saw: "x", me: [] }]) assert.equal((await w.run(w.h, "POST", "kamel", { group: bad })).status, 400);
  const n = world(b => b.messages[0].content.startsWith("You turn") ? { title: "I pray", saw: ["God prepares."], me: ["I trust."] } : b.messages[0].content.startsWith("You sort") ? { title: "God prepares first", ideas: [{ saw: [1], me: [1] }] } : []);
  const r = (await n.run(n.h, "POST", "kamel", { transcript: "God prepares. I trust." })).body; assert.deepEqual([r.title, r.groups], ["God prepares first", [{ saw: [0], me: [0] }]]);
});

test("topics: only from the plan's list, two to four, in both languages; limits hold; my own words are kept", async () => {
  let answer = ["trust", "timing", "made up", "trust", "~mine", "prayer", "voice", "rest"]; const w = world(b => (assert.match(b.messages[0].content, /timing: God's timing/), answer)), go = (body, who = "kamel") => w.run(w.h, "POST", who, { tags: body });
  assert.deepEqual((await go({ lines: ["ربنا مش مستعجل"] })).body, { tags: ["trust", "timing", "prayer", "voice"] });
  answer = []; assert.deepEqual((await go({ lines: ["x"] })).body, { tags: [] }); answer = { a: 1 }; assert.equal((await go({ lines: ["x"] })).status, 502);
  for (const bad of [{}, { lines: [] }, { lines: [1] }]) assert.equal((await go(bad)).status, 400);
  answer = ["trust"]; for (let n = 0; n < 6; n++) assert.equal((await go({ lines: ["x"] }, "guest")).status, 200); assert.equal((await go({ lines: ["x"] }, "guest")).status, 429);
  assert.ok(Object.entries(F.TOPICS).length > 40 && Object.values(F.TOPICS).every(([en, ar]) => /^[A-Z]/.test(en) && /^[\u0600-\u06ff ]+$/.test(ar) && !F.formalAr(ar)));
  assert.deepEqual(F.cleanTags(["trust", "~بيتي", "toString", "~", "~ x", "~" + "a".repeat(31), 4, "trust"]), ["trust", "~بيتي"]); assert.equal(F.cleanTags(undefined), null); assert.equal(F.cleanTags(Object.keys(F.TOPICS)).length, F.TAG_MAX);
});

test("notes are made in the language I used, also when Arabic is full of English words; the other language never costs me my notes", async () => {
  assert.equal(F.langOf("محتاج slow down وأعمل implementation consistently"), "ar"); assert.equal(F.langOf("God said ليكن نور and there was light in the dark"), "en"); assert.equal(F.langOf("Don't rush"), "en");
  const EN = { title: "t", saw: ["God prepares everything first."], me: [] }, AR = { title: "ت", saw: ["ربنا بيجهز everything الأول."], me: [] }, said = "ربنا بيجهز everything first، وأنا محتاج architecture";
  const make = list => { const w = world(b => b.messages[0].content.startsWith("You turn") ? list.shift() : []); return w.run(w.h, "POST", "kamel", { transcript: said }); };
  const ok = await make([EN, AR]); assert.deepEqual([ok.status, ok.body.lang, ok.body.saw], [200, "ar", AR.saw]);
  const both = await make([EN, EN]); assert.deepEqual([both.status, both.body.lang, both.body.saw], [200, "en", EN.saw], "really mixed: kept as it came");
  // Said in one language and twice written in the other: translated, not refused.
  const w = world(b => { const c = b.messages[0].content; return c.startsWith("You turn") ? EN : c.startsWith("You translate") ? [...b.messages[1].content.matchAll(/^(\d+)\. /gm)].map(m => ({ line: +m[1], text: "ربنا بيجهز كل حاجة" })) : []; });
  const r = await w.run(w.h, "POST", "kamel", { transcript: "ربنا بيجهز كل حاجة الأول وأنا لازم أصبر عليه" }); assert.deepEqual([r.status, r.body.lang, r.body.saw], [200, "ar", ["ربنا بيجهز كل حاجة"]]);
  assert.ok(w.asked.some(b => b.messages[0].content.includes("They spoke Arabic")), "the second try is told the language");
});

test("a cancelled job stops before its next step, and never starts again", async () => {
  const job = "12".repeat(12); let w; const stop = () => w.run(w.h, "DELETE", "guest", null, { job });
  w = world(b => { const c = b.messages[0].content; if (c.startsWith("You turn")) w.db.set([...w.db.keys()].find(k => k.endsWith(job)) + ":stop", "1"); return c.startsWith("You turn") ? { title: "t", saw: ["Peter slept"], me: [], chapters: ["ACT 12"] } : []; });
  const make = () => w.run(w.h, "POST", "guest", { make: { transcript: "Peter slept", others: [] }, job }), a = (await make()).body.job;
  assert.deepEqual([a.running, a.over, a.study], [false, true, undefined]); assert.equal(w.asked.filter(b => b.messages[0].content.startsWith("You write")).length, 0);
  w = world(() => ({ title: "t", saw: ["x"], me: [] })); assert.equal((await stop()).status, 204); assert.equal((await make()).body.job.over, true); assert.equal(w.asked.length, 0, "cancelled before it arrived: nothing is spent");
  assert.equal((await w.run(w.h, "DELETE", "guest", null, { job: "x" })).status, 400);
});

test("personal entry: only organized, everything in order, no Study Notes; a repeat costs nothing", async () => {
  const w = world(b => b.messages[0].content.startsWith("You put") ? { title: "The talk with Sam", parts: [{ heading: "Sam", blocks: [{ p: "I talked with Sam today." }, { points: ["Call him Friday.", "", "Bring the book."] }] }] } : []);
  const job = "ab".repeat(12), body = { make: { transcript: "um I talked with Sam today. Call him Friday, bring the book.", mine: true }, job };
  const r = await w.run(w.h, "POST", "guest", body); assert.equal(r.status, 200); const n = r.body.job.note;
  assert.deepEqual([n.kind, n.lang, n.title, n.parts], ["mine", "en", "The talk with Sam", [{ h: "Sam", items: [{ k: "p", s: "I talked with Sam today." }, { k: "b", s: "Call him Friday." }, { k: "b", s: "Bring the book." }] }]]);
  assert.equal(r.body.job.study, undefined); assert.ok(!w.asked.some(b => /^You (turn|write)/.test(b.messages[0].content)));
  const cost = w.asked.length; assert.deepEqual((await w.run(w.h, "POST", "guest", body)).body.job.note, n); assert.equal(w.asked.length, cost);
});

test("personal entry: always a title and headings; asked once more when one is missing", async () => {
  let n = 0; const part = heading => [{ heading, blocks: [{ p: "I talked with Sam." }] }], w = world(b => b.messages[0].content.startsWith("You put") ? n++ ? { title: "The talk with Sam", parts: part("Sam") } : { title: "", parts: part("") } : []);
  const r = await w.run(w.h, "POST", "guest", { make: { transcript: "I talked with Sam.", mine: true }, job: "ac".repeat(12) }); assert.deepEqual([r.body.job.note.title, r.body.job.note.parts[0].h, n], ["The talk with Sam", "Sam", 2]);
});

test("Study Notes may connect to a personal entry, by the moment it was begun", async () => {
  const at = 1798000000000, w = world(b => b.messages[0].content.startsWith("You write") ? { ...STUDY, connect: { day: 1002, text: "In my journal I was afraid too." } } : []);
  const r = await w.run(w.h, "POST", "kamel", { study: { transcript: "Peter was asleep", saw: ["Peter was asleep."], chapters: ["ACT 12"], others: [{ day: 3, passage: "Genesis 5", text: "Noah" }, { at, text: "I was afraid" }] } });
  assert.deepEqual(r.body.connect, { day: 1002, text: "In my journal I was afraid too.", at }); assert.match(w.asked[0].messages[1].content, /Personal journal 1002: I was afraid/);
});

test("starting the plan over deletes its notes and keeps the personal journal's", async () => {
  const w = world(() => []), add = async note => (await w.run(w.h, "POST", "guest", { note })).body.id, a = await add({ title: "Bible" }), b = await add({ kind: "mine", title: "Personal" });
  assert.equal((await w.run(w.h, "DELETE", "guest", null, { all: "1" })).status, 204);
  assert.ok(![...w.db.keys()].some(k => k.endsWith(a)) && [...w.db.keys()].some(k => k.endsWith(b)));
  assert.equal((await w.run(w.h, "DELETE", "guest", null, { all: "1", mine: "1" })).status, 204); assert.ok(![...w.db.keys()].some(k => k.endsWith(b)), "or those too, when asked");
});

test("personal entry in Arabic: every line is read once more for simple Egyptian; when that fails the page is told", async () => {
  let down = false; const w = world(b => { const c = b.messages[0].content; if (c.startsWith("You put")) return { title: "أمي", parts: [{ heading: "", blocks: [{ p: "أريد أن أكلم أمي." }] }] };
    return c.startsWith("You are an Egyptian") ? down ? { status: 500 } : [...b.messages[1].content.matchAll(/^(\d+)\. (.*)$/gm)].map(m => ({ line: +m[1], text: m[2].replace("أريد أن أكلم", "عايز أكلم") })) : []; });
  const go = async job => (await w.run(w.h, "POST", "guest", { make: { transcript: "عايز أكلم أمي النهارده", mine: true }, job })).body.job.note;
  let n = await go("cd".repeat(12)); assert.deepEqual([n.eg, n.parts[0].items[0].s], [true, "عايز أكلم أمي."]);
  down = true; n = await go("ef".repeat(12)); assert.deepEqual([n.eg, n.title], [false, "أمي"]);
});

test("a photo of a page: every line in order, the second look's corrections, words to check; bad pictures are refused", async () => {
  const w = world(b => b.messages[0].content.startsWith("You copy") ? { lines: ["29/12/2026", "**A sunny dai**", "", "", "", "Tea in the garden", "* bread", "----"], unsure: [{ word: "in", maybe: "on" }, { word: "not there", maybe: "x" }] }
    : [{ line: 2, text: "**A sunny day**" }, { after: 6, text: "Birds ...." }, { after: 6, text: "29/12/2026" }, { line: 99, text: "no" }]);
  const photo = "data:image/jpeg;base64,/9j/4AAQ", r = await w.run(w.h, "POST", "guest", { photo }); assert.equal(r.status, 200);
  assert.deepEqual(r.body, { text: "29/12/2026\n**A sunny day**\n\nTea in the garden\nBirds ....\n- bread\n---", unsure: [{ word: "in", maybe: "on" }], checked: true });
  assert.equal(w.asked[0].messages[1].content[1].image_url.url, photo); assert.ok(![...w.db.values()].some(v => String(v).includes("/9j/")), "the picture isn't kept here");
  assert.equal((await w.run(w.h, "POST", "guest", { photo: "https://example.com/a.jpg" })).status, 400);
  const none = world(() => ({ lines: [], unsure: [] })); assert.equal((await none.run(none.h, "POST", "guest", { photo })).body.text, ""); assert.equal(none.asked.length, 1);
});

test("a photo is only looked at first: is there writing in it", async () => {
  const look = "data:image/jpeg;base64,/9j/4AAQ", go = async out => { const w = world(() => out), r = await w.run(w.h, "POST", "guest", { look }); return { ...r, asked: w.asked }; };
  const r = await go({ text: false }); assert.deepEqual([r.status, r.body, r.asked.length], [200, { text: false }, 1]); assert.match(r.asked[0].messages[0].content, /^You look at a photo/);
  assert.equal((await go({ text: 1, choices: [{ finish_reason: "stop", message: { content: '{"text": true}' } }] })).body.text, true); assert.equal((await go({})).body.text, true); const w = world(() => ({})); assert.equal((await w.run(w.h, "POST", "guest", { look: "https://example.com/a.jpg" })).status, 400); assert.equal(w.asked.length, 0);
});
test("a photo is read as plain text, and one bad answer is never the end", async () => {
  const photo = "data:image/jpeg;base64,/9j/4AAQ", go = async (...answers) => { const w = world(b => b.messages[0].content.startsWith("You read a page") ? [] : b.messages[0].content.startsWith("You compare") ? { text: 1, choices: [said('[{"unsure": "هادي", "maybe": "هدي"}, {"unsure": "gone", "maybe": "x"}]')] } : { text: 1, choices: [answers.shift()] });
    const r = await w.run(w.h, "POST", "guest", { photo }); return { ...r, asked: w.asked }; };
  const said = (content, finish_reason = "stop") => ({ finish_reason, message: { content } });
  let r = await go(said('```\n29/12\n\nصباح [هادي] ....\nقال "تعالوا"\n```'));
  assert.deepEqual([r.status, r.body.text, r.asked.length], [200, '29/12\n\nصباح [هادي] ....\nقال "تعالوا"', 3]); // read, its verses, the second look
  assert.deepEqual(r.body.unsure, [{ word: "هادي", maybe: "هدي" }]);
  assert.ok(!/JSON object|unsure/.test(r.asked[0].messages[0].content) && r.asked[0].messages[0].content.includes("plain text"));
  r = await go(said("only the first li", "content_filter"), said('{"lines": ["**يوم**", "قال "تعالوا إليّ" يا رب", "a \\"b\\" c"], "unsure": [], "hand": true}')); // cut off, then bare quotation marks
  assert.deepEqual([r.status, r.body.text, r.asked.length], [200, '**يوم**\nقال "تعالوا إليّ" يا رب\na "b" c', 4]);
  r = await go(said("Title\n" + "same line\nother\n".repeat(400), "length")); assert.equal(r.body.text, "Title\nsame line\nother"); // caught in a loop
  r = await go(said("NONE")); assert.deepEqual([r.status, r.body.text], [200, ""]);
  r = await go(said("", "content_filter"), said("", "content_filter")); assert.equal(r.status, 502);
});

test("Claude reads only Arabic handwriting, and the free reading stands when it can't", async () => {
  const photo = "data:image/jpeg;base64,/9j/4AAQ", free = lines => b => b.messages[0].content.startsWith("You copy") ? { lines, unsure: [], hand: !lines[0].startsWith("Printed") } : [];
  const go = async (lines, answer, key = "k") => { const w = world(free(lines)), sent = [];
    const f = async (url, o) => { if (!String(url).includes("api.anthropic.com")) return w.f(url, o); sent.push(JSON.parse(o.body)); return new Response(JSON.stringify(answer), { status: answer.type === "error" ? 400 : 200, headers: { "content-type": "application/json" } }); };
    const r = await w.run(makeHandler(f, { ANTHROPIC_API_KEY: key }), "POST", "guest", { photo }); assert.equal(r.status, 200); return { ...r.body, sent, free: w.asked.length }; };
  const say = (o, stop_reason = "end_turn") => ({ type: "message", role: "assistant", model: "m", stop_reason, usage: {}, content: [{ type: "thinking", thinking: "", signature: "x" }, { type: "text", text: JSON.stringify(o) }] });
  let r = await go(["يوم جميل"], say({ lines: ["**يوم مشمس**", "", "الشمس بتنوّر"], unsure: [{ word: "بتنوّر", maybe: "بتدوّر" }] }));
  assert.deepEqual([r.text, r.unsure.length, r.sent.length, r.free], ["**يوم مشمس**\n\nالشمس بتنوّر", 1, 1, 1]);
  assert.deepEqual(r.sent[0].messages[0].content[0].source, { type: "base64", media_type: "image/jpeg", data: "/9j/4AAQ" });
  r = await go(["My own words"], say({})); assert.deepEqual([r.text, r.sent.length], ["My own words", 0], "English handwriting stays free");
  r = await go(["Printed كلام"], say({})); assert.equal(r.sent.length, 0, "printed Arabic stays free");
  r = await go(["يوم"], say({}), ""); assert.deepEqual([r.text, r.sent.length], ["يوم", 0], "no key");
  for (const bad of [say({ lines: ["x"], unsure: [] }, "max_tokens"), say({ lines: [], unsure: [] }), { type: "error", error: { type: "invalid_request_error", message: "credit" } }]) { r = await go(["يوم"], bad); assert.deepEqual([r.text, r.free], ["يوم", 3]); }
});

test("a page that quotes the Bible: the second look gets the printed verses, everyday words get none", async () => {
  const { quoted, mendQuotes } = await import("../api/_quotes.js"), refs = l => quoted(l).map(v => v.ref);
  assert.ok(refs(["في مراغ خضر يربطني إلى مياه الراحة يوردني"]).includes("المزامير 23:2"));
  assert.ok(refs(["كلمني عن حبة خردل .... صغيرة"]).includes("متى 13:32"), "and the verse after it");
  assert.deepEqual(refs(["شربت القهوة وقعدت ساكت شوية", "زعلان من نفسي لأني زعقت في الولاد الصبح ومش عارف أعتذر", "Coffee with Sam"]), []);
  const mend = l => mendQuotes(l, quoted(l));
  assert.deepEqual(mend(["**في مراع خضر** يربصني إلى مياه الراحه", "وقعدت مع أخويا نتكلم"]), ["**في مراع خضر** يربضني إلى مياه الراحه", "وقعدت مع أخويا نتكلم"], "a misread word of a verse");
  assert.deepEqual(mend(["في مراع خضر يربض صديقي إلى مياه الراحة"]), ["في مراع خضر يربض صديقي إلى مياه الراحة"], "a real word I chose stays");
  assert.deepEqual(mend(["لانههكذا احب الله العالم حتى بذل ابنه"]), ["لانه هكذا احب الله العالم حتى بذل ابنه"], "two words read as one");
  const photo = "data:image/jpeg;base64,/9j/4AAQ", w = world(b => ({ text: 1, choices: [{ finish_reason: "stop", message: { content: b.messages[0].content.includes("<verses> has them") ? "في مراع خضر يربضني الى مياه الراحة" : "في مراغ خضر يربطني الى مياه الراحة" } }] }));
  const r = await w.run(w.h, "POST", "guest", { photo }); assert.equal(r.body.text, "في مراع خضر يربضني الى مياه الراحة"); assert.match(w.asked[2].messages[1].content[0].text, /<verses>\nالمزامير 23:2: .?في مراع/);
});

test("the verses a page echoes are named first, then the page is read again with them", async () => {
  const photo = "data:image/jpeg;base64,/9j/4AAQ", plain = content => ({ text: 1, choices: [{ finish_reason: "stop", message: { content } }] });
  const go = async second => { const w = world(b => { const c = b.messages[0].content; return c.startsWith("You read a page") ? [{ line: 2, ref: "PSA 23:2" }, { line: 2, ref: "XXX 1:1" }] : c.startsWith("You compare") ? [] : c.includes("<verses> has them") ? plain(second) : plain("هدوء\nفي مواعيد خضر يريحني يا رب"); }); return { r: (await w.run(w.h, "POST", "guest", { photo })).body, asked: w.asked }; };
  let x = await go('هدوء\nفي مراع خضر يربضني و يهديني يا رب ""'); assert.equal(x.r.text, "هدوء\nفي مراع خضر يربضني ويهديني يا رب"); assert.equal(x.asked.length, 3);
  assert.match(x.asked[2].messages[1].content[0].text, /<verses>\nالمزامير 23:2: /); assert.ok(!x.asked[2].messages[1].content[0].text.includes("XXX"));
  x = await go("هدوء"); assert.equal(x.r.text, "هدوء\nفي مواعيد خضر يريحني يا رب", "a second reading with a part missing is not used"); assert.equal(x.asked.length, 4);
});

test("a photographed page keeps every line as it stands: the AI only says which lines belong together", async () => {
  const { tidy } = await import("../api/_voice.js"), page = "29/12/2026\n**يوم جميل**\nمشيت على **البحر** .... وسوف\nأرجع غداً\n---\n[**أشكرك**] يا رب\nBread\nWater\nLight", go = async a => { const w = world(() => a); return { n: await tidy(page, "t", w.f, true), w }; };
  let { n, w } = await go({ title_line: 1, title: "", parts: [{ heading: "على البحر", blocks: [{ p: [2, 3] }] }, { heading: "شكر", blocks: [{ p: [4] }, { points: [5, 7] }] }] }); // line 6 was forgotten
  assert.deepEqual([n.title, n.eg, n.lang, w.asked.length], ["يوم جميل", true, "ar", 1]); assert.match(w.asked[0].messages[1].content, /3\. أرجع غداً\n---\n4\. /);
  assert.deepEqual(n.parts, [{ h: "على البحر", items: [{ k: "p", s: "مشيت على **البحر** .... وسوف أرجع غداً" }] }, { h: "شكر", items: [{ k: "p", s: "[**أشكرك**] يا رب" }, { k: "b", s: "Bread" }, { k: "p", s: "Water" }, { k: "b", s: "Light" }] }]);
  ({ n } = await go({ title_line: 0, title: "البحر", parts: [{ heading: "ب", blocks: [{ p: [7, 1] }] }, { heading: "أ", blocks: [{ p: [2] }] }] })); // out of order
  assert.equal(n.title, "البحر"); assert.deepEqual(n.parts.flatMap(o => o.items.map(i => i.s)).join(" "), page.split("\n").filter(l => l !== "---").slice(1).join(" "));
  const long = world(b => b.messages[0].content.startsWith("You put") ? { title: "يوم", parts: [{ heading: "صلاتي", blocks: [{ p: "مشيت" }] }] } : []); await tidy("كلمة ".repeat(100), "t", long.f, true); assert.match(long.asked[0].messages[0].content, /exactly in their wording/);
});
