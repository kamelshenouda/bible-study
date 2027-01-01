// The Google Drive backup: the files, reading them back, and both sides staying the same. Google and Redis are faked.
import test from "node:test"; import assert from "node:assert/strict"; import { createHash } from "node:crypto";
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "shh", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t", REFLECTION_EMAILS: "kamel@example.com" });
import F from "../books/five-day-plan/src/fiveday.cjs"; import { render, parse, apply, nameOf, verseOf } from "../api/_drive_md.js"; import { sync, USERS, recKey, SCOPE } from "../api/_drive.js";
import { makeHandler } from "../api/five-day-plan-drive.js"; import daily, { run } from "../api/five-day-plan-drive-daily.js"; import { makeHandler as planApi } from "../api/five-day-plan.js"; import { verse } from "../api/_voice.js";

const v = verse("GEN 1:3"), en = () => ({ lang: "en", title: "God is never in a hurry", passage: "Genesis 1", saw: ["He spoke, and there was light", "He made it in order", "It was good_ish * really"], me: ["I need to slow down", "I can rest"], groups: [{ saw: [0, 2], me: [0] }, { saw: [1], me: [] }, { saw: [], me: [1] }], verses: [v, null, null], chapters: ["GEN 1"], tags: ["timing"], checked: true, added: ["x"], src: "abc", tr: { lang: "ar", title: "ربنا" },
  study: { lang: "en", title: "God prepares first", principle: "As a man of God, I shall wait.", checked: true, eg: true, sections: [{ heading: "Light comes first", verse: v, observation: "God speaks before anything is seen.", points: ["He is not in a hurry", "I don't lead Him"], apply: "I wait before I act." }, { heading: "Order", verse: null, observation: "", points: ["One day at a time"], apply: "" }], connect: { day: 3, text: "The same God." }, live: [{ word: "Wait", text: "Pray before I answer." }, { word: "", text: "Sleep early." }], question: "What am I rushing?" } });
const ar = () => ({ lang: "ar", title: "ربنا مش مستعجل", passage: "تكوين 1", saw: ["ربنا قال فكان نور", "عمل كل حاجة بترتيب"], me: ["محتاج slow down"], groups: null, verses: [v, null], study: { lang: "ar", title: "ربنا بيجهز الأول", principle: "كرجل لله، أستنى.", sections: [{ heading: "النور الأول", verse: v, observation: "ربنا بيتكلم.", points: ["مش مستعجل"], apply: "أستنى قبل ما أتحرك." }], connect: null, live: [{ word: "أستنى", text: "أصلي الأول." }], question: "أنا مستعجل على إيه؟" } });
const base = n => ({ kind: "bible", day: 1, date: "2026-12-24", reading: { en: "Genesis 1–3; Matthew 1", ar: "التكوين \u20661–3\u2069؛ متى \u20661\u2069" }, note: "First line\nsecond **bold** line\n\n- one\n- two\n1. first\n> a quote\n# not a title", n });
const mine = () => ({ kind: "mine", date: "2026-12-29", note: "A long day.\nGrateful.", n: { kind: "mine", lang: "en", title: "A long day", src: F.wordsId("A long day.\nGrateful."), parts: [{ h: "", items: [{ k: "p", s: "It was long." }, { k: "b", s: "Work" }, { k: "b", s: "Family" }, { k: "p", s: "Then rest." }] }, { h: "Thanks", items: [{ k: "b", s: "For health" }] }], tr: null } });
// What Google Docs does to a Markdown file when it saves: other bullets, backslashes, single line breaks lost, wide gaps.
const docs = md => md.replace(/^(\s*)- /gm, "$1* ").replace(/([.!\-+])(?=\s|$)/gm, (m, c, o, s) => /\n\s*$/.test(s.slice(0, o)) ? m : "\\" + c).replace(/\n\n/g, "\n\n\n").replace(/^\* .*(?:\n\* .*)*/gm, x => x + "\n") + "\n";

test("nothing changed: reading a file back changes nothing, also after Google Docs rewrote it", () => {
  for (const it of [base(en()), base(ar()), base(null), mine(), { ...mine(), n: null }]) for (const f of [x => x, docs, x => x.replace(/\n/g, "\r\n")]) {
    const got = apply(it, f(render(it))); assert.ok(got); assert.equal(got.noteChanged, false, f(render(it))); assert.equal(got.nChanged, false, f(render(it)) + JSON.stringify(parse(f(render(it))), null, 1)); assert.equal(got.note, it.note);
  }
});
test("the file reads well: everything Kamel asked for is in it", () => {
  const t = render(base(en())); for (const s of ["# God is never in a hurry", "Thursday", "Day 1 · Genesis 1–3; Matthew 1", "## My own words", "## My reflections", "### What I saw in Genesis 1", "- He spoke, and there was light (Genesis 1:3)", "    - **For me:** I need to slow down", "## Study Notes: God prepares first", "### 1. Light comes first (Genesis 1:3)", "**In my life:** I wait before I act.", "### A question to think about"]) assert.ok(t.includes(s), s + "\n" + t);
  assert.equal(nameOf(base(en())), "2026-12-24 Day 1 - God is never in a hurry.md"); assert.equal(nameOf({ ...mine(), n: { ...mine().n, title: "a/b: c?" } }), "2026-12-29 - a b c.md"); assert.ok(render(base(ar())).includes("**ليا أنا:** محتاج slow down"));
});
test("a file has the app's order, and one in the older order reads the same", () => {
  const order = t => t.match(/^## .*/gm).map(x => x.slice(3).split(":")[0]); assert.deepEqual(order(render(base(en()))), ["Study Notes", "My reflections", "My own words"]); assert.deepEqual(order(render(mine())), ["My notes", "My own words"]);
  for (const it of [base(en()), base(ar()), mine()]) { const [top, ...parts] = render(it).split(/^(?=## )/m), got = apply(it, [top, ...parts.map(x => x.trimEnd() + "\n\n").reverse()].join("")); assert.deepEqual([got.noteChanged, got.nChanged], [false, false]); }
});
test("every kind of edit comes back, and what the file doesn't show stays", () => {
  const it = base(en()), t = render(it), ed = (a, b, f = x => x) => { assert.ok(t.includes(a), a); return apply(it, f(t.replace(a, b))); };
  for (const f of [x => x, docs]) {
    let g = ed("# God is never in a hurry", "# God takes His time", f); assert.equal(g.n.title, "God takes His time"); assert.equal(g.n.tr, null); assert.deepEqual(g.n.tags, ["timing"]); assert.equal(g.n.study.title, "God prepares first"); assert.equal(g.noteChanged, false);
    g = ed("Study Notes: God prepares first", "Study Notes: He goes ahead", f); assert.equal(g.n.study.title, "He goes ahead"); assert.equal(g.n.study.eg, true); assert.deepEqual(g.n.saw, en().saw);
    g = ed("second **bold** line", "second **bolder** line", f); assert.equal(g.nChanged, false); assert.match(g.note, /second \*\*bolder\*\* line/); assert.match(g.note, /^First line/);
    g = ed("I need to slow down", "I need to stop", f); assert.deepEqual(g.n.me, ["I need to stop", "I can rest"]); assert.deepEqual(g.n.groups, [{ saw: [0, 1], me: [0] }, { saw: [2], me: [] }, { saw: [], me: [1] }]); assert.deepEqual(g.n.verses, [v, null, null]);
    g = ed("(Genesis 1:3)\n    -", "(Genesis 1:4-5)\n    -", f); assert.deepEqual([g.n.verses[0].from, g.n.verses[0].to], [4, 5]); assert.equal(g.n.verses[0].text, verse("GEN 1:4-5").text);
    g = ed("- He is not in a hurry", "- He is not in a hurry\n- A new point", f); assert.deepEqual(g.n.study.sections[0].points, ["He is not in a hurry", "A new point", "I don't lead Him"]);
    g = ed("What am I rushing?", "Where am I running?", f); assert.equal(g.n.study.question, "Where am I running?");
  }
  let g = apply(it, t.replace(/## Study Notes[^]*?(?=## My reflections)/, "")); assert.equal(g.n.study, null); assert.equal(g.n.stopped, true); assert.ok(g.n.saw.length);
  g = apply(it, t.slice(t.indexOf("## My own words"))); assert.equal(g.n, null); assert.equal(g.note, it.note); assert.equal(apply(it, ""), null); assert.equal(apply(it, "# Title only"), null);
  g = apply(it, "Just new words, no headings at all"); assert.equal(g.note, "Just new words, no headings at all");
  g = ed("(Genesis 1:3)\n    -", "(Genesis 99:3)\n    -"); assert.equal(g.n.verses[0], null); assert.ok(g.n.saw[0].endsWith("(Genesis 99:3)"));
  const m = mine(); g = apply(m, render(m).replace("- Work", "- Work and rest").replace("### Thanks", "### Thank You, Lord")); assert.equal(g.n.parts[0].items[1].s, "Work and rest"); assert.equal(g.n.parts[1].h, "Thank You, Lord"); assert.equal(g.n.kind, "mine"); assert.equal(g.n.eg, true); assert.equal(g.n.tr, null);
  const a = ar(); a.study.live[0].from = [1]; g = apply(base(a), render(base(a)).replace("ربنا بيتكلم.", "ربنا اتكلم.")); assert.deepEqual([g.n.eg, g.n.study.eg, g.n.study.lv], [true, true, 1], "the page leaves edited words alone");
});

// ---- a small Google Drive and Redis ----
const T0 = Date.parse("2026-12-29T01:00:00Z");
function world({ sub = "kamel", scope = "openid " + SCOPE } = {}) {
  const db = new Map(), sets = new Map(), files = new Map(), w = { db, sets, files, now: T0, calls: [], dead: false, n: 0 };
  const md5 = b => createHash("md5").update(b).digest("hex"), show = f => ({ ...f, data: undefined, md5Checksum: f.data === undefined ? undefined : md5(f.data) }), reply = (o, status = 200) => ({ ok: status < 300, status, json: async () => o, text: async () => typeof o === "string" ? o : JSON.stringify(o) });
  const props = (f, p) => { for (const k in p || {}) if (p[k] === null) delete f.appProperties[k]; else f.appProperties[k] = p[k]; };
  w.f = async (url, o = {}) => {
    if (url === "https://redis.test") { const [c, k, ...a] = JSON.parse(o.body), S = () => sets.get(k) || sets.set(k, new Set()).get(k); let r = null;
      if (c === "GET") r = db.get(k) ?? null; else if (c === "GETDEL") { r = db.get(k) ?? null; db.delete(k); } else if (c === "SET") r = a.includes("NX") && db.has(k) ? null : (db.set(k, a[0]), "OK"); else if (c === "DEL") r = Number(db.delete(k)); else if (c === "MGET") r = [k, ...a].map(x => db.get(x) ?? null); else if (c === "EXPIRE") r = 1; else if (c === "SADD") S().add(a[0]); else if (c === "SREM") S().delete(a[0]); else if (c === "SMEMBERS") r = [...S()]; else throw new Error(c); return reply({ result: r }); }
    if (url.includes("tokeninfo")) { const who = url.split("id_token=")[1]; return reply({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: who, email: who + "@example.com", email_verified: "true", exp: Date.now() / 1000 + 99 }); }
    if (url.endsWith("/revoke")) { w.revoked = new URLSearchParams(o.body).get("token"); return reply({}); }
    if (url.endsWith("/token")) { const b = new URLSearchParams(o.body); assert.equal(b.get("client_secret"), "shh"); if (w.dead) return reply({ error: "invalid_grant" }, 400); return reply(b.get("grant_type") === "refresh_token" ? { access_token: "at:" + b.get("refresh_token") } : { access_token: "a", refresh_token: "lasting-key", scope, id_token: "h." + Buffer.from(JSON.stringify({ sub })).toString("base64url") + ".s" }); }
    assert.ok(url.startsWith("https://www.googleapis.com/")); assert.equal(o.headers.Authorization, "Bearer at:lasting-key"); const u = new URL(url), id = u.pathname.split("/files/")[1], m = o.method || "GET"; w.calls.push(m + " " + (id || "")); if (w.breakAt && w.calls.length >= w.breakAt) return reply("no", 400);
    if (m === "GET" && !id) return reply({ files: [...files.values()].filter(f => !f.trashed).map(show) });
    if (m === "GET") return reply(files.get(id).data.toString()); if (m === "DELETE") { files.delete(id); return reply({}, 204); }
    const f = id ? files.get(id) : { id: "f" + String(++w.n).padStart(4, "0"), appProperties: {}, parents: ["my-drive"] }; let meta;
    if (u.pathname.startsWith("/upload")) { const s = Buffer.from(o.body).toString("latin1"), b = /boundary=(.+)/.exec(o.headers["Content-Type"])[1], part = s.split("--" + b).slice(1, 3).map(x => x.slice(x.indexOf("\r\n\r\n") + 4, -2)); meta = JSON.parse(Buffer.from(part[0], "latin1").toString()); f.data = Buffer.from(part[1], "latin1"); } else meta = JSON.parse(o.body);
    if (meta.name) f.name = meta.name; if (meta.parents) f.parents = meta.parents; if (meta.mimeType) f.mimeType = meta.mimeType; if (u.searchParams.get("addParents")) f.parents = [u.searchParams.get("addParents")]; props(f, meta.appProperties); f.modifiedTime = new Date(w.now).toISOString(); files.set(f.id, f); return reply(show(f));
  };
  w.api = async (h, method, who, body, query) => { const r = { h: {}, setHeader(k, x) { this.h[k] = x; }, end(s) { this.body = s ? JSON.parse(s) : undefined; } }; await h({ method, headers: who ? { authorization: "Bearer " + who } : {}, body, query: query || {} }, r); return r; };
  w.plan = s => s ? db.set("five-day-plan:kamel", JSON.stringify(F.cleanState(s))) : JSON.parse(db.get("five-day-plan:kamel")); w.note = (id, n) => n ? db.set("five-day-plan-note:kamel:" + id, JSON.stringify(n)) : JSON.parse(db.get("five-day-plan-note:kamel:" + id));
  w.at = p => { const f = [...files.values()].filter(x => p(x)); return f; }; w.k = k => w.at(f => f.appProperties.k === k)[0]; w.edit = (k, fn, t) => { const f = w.k(k); f.data = Buffer.from(fn(f.data.toString())); f.modifiedTime = new Date(t || w.now).toISOString(); };
  w.where = f => { const p = files.get(f.parents[0]); return (p ? w.where(p) : "") + "/" + f.name; }; w.sync = (t = 60000) => { w.now += t; return sync("kamel", w.f, { now: w.now }); };
  return w;
}
const S1 = "a".repeat(24), S2 = "b".repeat(24), plan = () => ({ start: "2026-12-20", nt: 1, ot: 1, on: true, st: 1, days: { 0: { done: true, note: "my words", t: 5, sn: S1, more: { 1: { note: "a second one" } } }, 1: { done: true, note: "", t: 6 }, 2: { done: false, note: "كلامي", t: 7, sn: S2 } } });
async function on() { const w = world(), h = makeHandler(w.f); w.h = h; const { body } = await w.api(h, "POST", "kamel", { connect: true }), st = new URL(body.url).searchParams.get("state"); w.back = await w.api(h, "GET", null, undefined, { code: "c", state: st }); w.st = st; w.plan(plan()); w.note(S1, en()); w.note(S2, ar()); return w; }

test("connecting: Kamel's accounts only, the same Google account, Drive allowed, one use of the link, the key encrypted", async () => {
  const w = await on(); assert.match(w.back.h.Location, /drive=ok$/); assert.ok(!w.db.get(recKey("kamel")).includes("lasting-key")); assert.deepEqual([...w.sets.get(USERS)], ["kamel"]);
  assert.match((await w.api(w.h, "GET", null, undefined, { code: "c", state: w.st })).h.Location, /drive=no$/); assert.equal((await w.api(w.h, "POST", "guest", { connect: true })).statusCode, 403); assert.equal((await w.api(w.h, "POST", null, { sync: true })).statusCode, 401);
  for (const [o, how] of [[{ sub: "other" }, "other"], [{ scope: "openid" }, "no"]]) { const x = world(o), h = makeHandler(x.f), st = new URL((await x.api(h, "POST", "kamel", { connect: true })).body.url).searchParams.get("state"); assert.match((await x.api(h, "GET", null, undefined, { code: "c", state: st })).h.Location, new RegExp(`drive=${how}$`)); assert.ok(!x.db.has(recKey("kamel"))); assert.equal(x.revoked, how === "other" ? "lasting-key" : undefined); }
  await w.api(w.h, "DELETE", "kamel"); assert.ok(!w.db.has(recKey("kamel"))); assert.equal(w.revoked, "lasting-key"); assert.deepEqual((await w.api(w.h, "POST", "kamel", { sync: true })).body, { on: false });
});
test("first backup, then nothing to do, then only what changed", async () => {
  const w = await on(), r = await w.sync(); assert.equal(r.err, ""); assert.equal(r.last, w.now);
  assert.deepEqual(w.at(f => f.data).map(w.where).sort(), ["/Five-Day Bible Plan/Bible journal/2026-12-20 Day 1 - God is never in a hurry.md", "/Five-Day Bible Plan/Bible journal/2026-12-20 Day 1 - a second one.md", "/Five-Day Bible Plan/Bible journal/2026-12-22 Day 3 - ربنا مش مستعجل.md", "/Five-Day Bible Plan/Safety copies/2026-12-29 everything.json"]);
  const all = JSON.parse(w.at(f => /everything/.test(f.name))[0].data); assert.deepEqual(all.state, w.plan()); assert.deepEqual(all.notes[S1], en());
  w.calls.length = 0; await w.sync(); assert.deepEqual(w.calls, ["GET "]);
  const p = w.plan(); p.days[0].more[1].note = "a second one, longer"; p.days[0].t = w.now; w.plan(p); w.calls.length = 0; await w.sync(); assert.equal(w.calls.length, 2); assert.match(w.k("r:0.1").data.toString(), /longer/);
});
test("an edit in Drive comes into the app once, stays, and an open page can't undo it", async () => {
  const w = await on(); await w.sync(); w.edit("r:0", t => docs(t.replace("# God is never in a hurry", "# God takes His time").replace("my words", "my better words")), w.now + 1000); const before = w.plan();
  const r = await w.sync(); assert.equal(r.changed, 1); const d = w.plan().days[0]; assert.equal(d.note, "my better words"); assert.notEqual(d.sn, S1); assert.equal(d.done, true); assert.equal(d.more[1].note, "a second one"); assert.equal(w.note(d.sn).title, "God takes His time"); assert.ok(d.t >= w.now);
  const mark = w.k("r:0").data.toString(); w.calls.length = 0; assert.equal((await w.sync()).changed, 0); assert.deepEqual(w.calls, ["GET "]); assert.equal(w.k("r:0").data.toString(), mark, "the file stays as I left it");
  await w.api(planApi(w.f), "PUT", "kamel", { ...before, v: 3 }); assert.equal(w.plan().days[0].note, "my better words");
});
test("changed in both places: the newer one stays, the other one is kept beside it", async () => {
  for (const drive of [true, false]) { const w = await on(); await w.sync(); const p = w.plan(); p.days[0].note = "from the app"; p.days[0].t = w.now + 5000; w.plan(p); w.edit("r:0", t => t.replace("my words", "from my Drive"), w.now + (drive ? 9000 : 1000)); await w.sync();
    assert.equal(w.plan().days[0].note, drive ? "from my Drive" : "from the app"); const o = w.at(f => f.data && /Other versions/.test(w.where(f))); assert.equal(o.length, 1); assert.match(o[0].data.toString(), drive ? /from the app/ : /from my Drive/); assert.match(w.k("r:0").data.toString(), drive ? /from my Drive/ : /from the app/); }
});
test("nothing is ever lost: emptied, deleted, removed in the app, too long, or no plan", async () => {
  const w = await on(); await w.sync(); w.edit("r:0", () => "", w.now + 1); await w.sync(); assert.equal(w.plan().days[0].note, "my words"); assert.match(w.k("r:0").data.toString(), /my words/);
  w.k("r:2").trashed = true; await w.sync(); assert.equal(w.at(f => f.appProperties.k === "r:2").length, 2); assert.equal(w.plan().days[2].note, "كلامي");
  w.edit("r:0", t => t.replace("my words", "long ".repeat(4000)), w.now + 1); let r = await w.sync(); assert.equal(r.long, 1); assert.equal(w.plan().days[0].note, "my words"); assert.ok(w.k("r:0").data.length > 19000);
  const p = w.plan(); delete p.days[0].more; p.days[0].t = w.now; w.plan(p); await w.sync(); const f = w.at(x => /a second one/.test(x.name))[0]; assert.match(w.where(f), /Removed from the app/); assert.equal(f.appProperties.k, undefined);
  w.db.delete("five-day-plan:kamel"); const n = w.files.size; await w.sync(); assert.equal(w.files.size, n); assert.ok(/Bible journal/.test(w.where(w.k("r:0"))));
  w.plan(plan()); w.db.delete("five-day-plan-note:kamel:" + S1); const was = w.k("r:0").data; await w.sync(); assert.equal(w.k("r:0").data, was, "notes that can't be read never empty the file");
});
test("a personal entry: its own folder, edits both ways, and aside when removed", async () => {
  const w = await on(), id = "1798502400000", p = w.plan(); p.mine = { [id]: { d: "2026-12-29", note: "A long day.\nGrateful.", sn: "c".repeat(24), t: 9 } }; w.plan(p); w.note("c".repeat(24), mine().n); await w.sync(); const f = w.k("m:" + id); assert.equal(w.where(f), "/Five-Day Bible Plan/Personal journal/2026-12-29 - A long day.md");
  w.edit("m:" + id, t => docs(t.replace("- Family", "- My family").replace("Grateful.", "Very grateful.")), w.now + 1); assert.equal((await w.sync()).changed, 1); const e = w.plan().mine[id]; assert.match(e.note, /Very grateful/); assert.equal(e.d, "2026-12-29"); assert.equal(w.note(e.sn).parts[0].items[2].s, "My family"); assert.equal(w.plan().days[0].note, "my words");
  const q = w.plan(); q.mine[id] = { d: e.d, note: "", t: e.t + 1 }; w.plan(q); await w.sync(); assert.match(w.where(f), /Removed from the app/); assert.equal((await w.sync()).changed, 0);
});
test("a personal entry whose words changed after they were organized: the file has my words alone, like the app", async () => {
  const w = await on(), id = "1798502400000", p = w.plan(); p.mine = { [id]: { d: "2026-12-29", note: "A long day.\nGrateful.", sn: "c".repeat(24), t: 9 } }; w.plan(p); w.note("c".repeat(24), mine().n); await w.sync(); const f = () => w.k("m:" + id).data.toString(); assert.match(f(), /- Family/);
  const q = w.plan(); q.mine[id] = { ...q.mine[id], note: "A long day.\nGrateful for rest.", t: 10 }; w.plan(q); await w.sync(); assert.match(f(), /Grateful for rest/); assert.doesNotMatch(f(), /- Family/); assert.equal(w.plan().mine[id].sn, "c".repeat(24));
  w.edit("m:" + id, t => t.replaceAll("for rest", "for sleep"), w.now + 1); await w.sync(); assert.match(w.plan().mine[id].note, /for sleep/); assert.equal(w.plan().mine[id].sn, "c".repeat(24));
});
test("an entry changes its kind: its one file goes along, and a change waiting in Drive is kept", async () => {
  const w = await on(), id = "1798502400000", p = w.plan(); p.mine = { [id]: { d: "2026-12-29", note: "A long day.\nGrateful.", t: 9 } }; w.plan(p); await w.sync(); const f = w.k("m:" + id), n = w.files.size;
  let q = w.plan(); q.mine[id] = { d: "2026-12-29", note: "", t: 10 }; q.days[3] = { done: false, note: "A long day.\nGrateful.", t: 10 }; w.plan(q); await w.sync(); assert.equal(w.k("r:3").id, f.id); assert.equal(w.files.size, n); assert.match(w.where(f), /Bible journal\/2026-12-23 Day 4 - A long day/); assert.match(f.data.toString(), /Day 4/); const c = w.calls.length; assert.equal((await w.sync()).changed, 0); assert.ok(w.calls.slice(c).every(x => x.startsWith("GET")));
  w.edit("r:3", t => t.replace("Grateful.", "Very grateful.")); q = w.plan(); q.days[3] = { done: false, note: "", t: 11 }; q.mine[id] = { d: "2026-12-29", note: "A long day.\nGrateful.", t: 11 }; w.plan(q); await w.sync(); assert.equal(w.k("m:" + id).id, f.id); assert.match(w.where(f), /Personal journal/); assert.ok(w.at(x => /from Drive/.test(x.name) && /Very grateful/.test(x.data)).length === 1); assert.ok(!w.at(x => x.data && /Removed/.test(w.where(x))).length);
  q = w.plan(); q.mine[id] = { d: "2026-12-29", note: "", t: 12 }; w.plan(q); await w.sync(); await w.sync(); assert.match(w.where(f), /Removed from the app/); assert.equal(w.plan().mine[id].note, "");
});
test("a link to a personal entry, and a line drawn across", () => {
  const at = 1798502400000, n = en(); n.study.connect = { day: 1003, at, text: "I felt this." }; const it = base(n), t = render(it); assert.match(t, /### Connected to my personal journal\n\nI felt this\./); assert.ok(!t.includes("1003")); assert.equal(apply(it, docs(t)).nChanged, false);
  assert.deepEqual(apply(it, t.replace("I felt this.", "I lived this.")).n.study.connect, { day: 1003, at, text: "I lived this." }); assert.deepEqual(apply(it, t.replace("What am I rushing?", "Why?")).n.study.connect, n.study.connect);
  const m = { ...mine(), n: null, note: "**Title**\none [**boxed**]\n---\ntwo" }; for (const f of [x => x, docs, x => x.replace("\n---\n", "\n* * *\n"), x => x.replace("\n---\n", "\n\\-\\-\\-\n")]) assert.equal(apply(m, f(render(m))).noteChanged, false, f(render(m)));
  assert.equal(apply(m, render(m).replace("\ntwo", "\nthree")).note, "**Title**\none [**boxed**]\n---\nthree");
});
test("photos of a personal entry are backed up, and stay with it after an edit in Drive", async () => {
  const w = await on(), id = "1798502400000", ph = "c".repeat(24); w.db.set("five-day-plan-photo:kamel:" + ph, "data:image/png;base64,QUJD"); const p = w.plan(); p.mine = { [id]: { d: "2026-12-29", note: "From my notebook.", ph: [ph], t: 9 } }; w.plan(p); await w.sync(); assert.match(w.where(w.k("p:" + ph)), /Photos/);
  w.edit("m:" + id, t => t.replace(/notebook\.\n$/, "old notebook.\n")); await w.sync(); assert.deepEqual([w.plan().mine[id].note, w.plan().mine[id].ph], ["From my old notebook.", [ph]]);
});
test("a run that breaks halfway goes on next time without doubles; a dead key asks to connect again", async () => {
  const w = await on(); w.breakAt = 5; assert.equal((await w.sync()).err, "later"); w.breakAt = 0; assert.equal((await w.sync()).err, ""); const ks = w.at(() => true).map(f => f.appProperties.k); assert.equal(new Set(ks).size, ks.length); assert.equal(w.at(f => /\.md$/.test(f.name)).length, 3);
  w.dead = true; assert.equal((await w.sync()).err, "reconnect"); w.dead = false; w.db.set(recKey("kamel") + ":busy", "x"); assert.equal((await w.sync()).busy, true);
});
test("the nightly run: 30 days of safety copies and the first of every month", async () => {
  const w = await on(); for (let i = 0; i < 70; i++) { w.now = T0 + i * 864e5; assert.deepEqual(await run(w.f, w.now), { people: 1, done: 1, failed: 0 }); }
  const d = w.at(f => /everything/.test(f.name)).map(f => f.name.slice(0, 10)).sort(); assert.equal(d.length, 33); assert.deepEqual(d.slice(0, 3), ["2026-12-29", "2027-01-01", "2027-02-01"]); assert.equal(d.at(-1), "2027-03-08");
  const r = { end() {} }; await daily({ headers: {} }, r); assert.equal(r.statusCode, 400);
});

test("a reflection I gave another date has it in its file, and keeps it after an edit in Drive", async () => {
  const w = await on(); await w.sync(); const p = w.plan(); p.days[0].dt = "2026-02-01"; if (p.days[0].more) p.days[0].more[1].dt = "2026-02-02"; p.days[0].t = w.now; w.plan(p); await w.sync();
  assert.match(w.k("r:0").name, /^2026-02-01 Day 1 /); assert.match(w.k("r:0.1").name, /^2026-02-02 Day 1 /);
  w.edit("r:0.1", t => t + "\nAnd one more line."); await w.sync(); assert.equal(w.plan().days[0].more[1].dt, "2026-02-02"); assert.equal(w.plan().days[0].dt, "2026-02-01");
});
test("an old title with a full stop is shown without it in the file, and that is not a change", () => {
  const n = en(); n.title += "."; n.study.title += "."; n.study.sections[0].heading += "."; const md = render(base(n));
  assert.ok(md.includes("God is never in a hurry\n") && md.includes("Light comes first") && !/hurry\.|God prepares first\.|Light comes first\./.test(md), md);
  const got = apply(base(en()), md); assert.equal(got.nChanged, false);
});
test("a verse typed by hand is looked up; one that doesn't exist is not accepted", () => {
  assert.equal(verseOf("Genesis 1:3").osis, v.osis); assert.equal(verseOf("تكوين 1:3").osis, v.osis); assert.ok(!verseOf("Genesis 99:1")); assert.ok(!verseOf("hello"));
});
