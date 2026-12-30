// node --test tests/wiersbe.test.mjs — the Study Notes' section from Wiersbe's commentary, with made-up pages and a fake AI.
import test from "node:test";
import assert from "node:assert/strict";
import { seal, open, exact, copied, pages, wiersbe, STORE } from "../api/_wiersbe.js";
import { render, parse, apply } from "../api/_drive_md.js";
import { units, chaptersIn } from "../tools/wiersbe.mjs";
import { makeHandler as trial } from "../api/voice-trial.js";

process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";
const KEY = "k".repeat(40), env = { WIERSBE_KEY: KEY };
const TEXT = "The gate opened by itself, yet the man had to walk through it. The old preacher said, “Bread comes to those who bake it.” Doors move at a word, but feet must still be lifted. Perhaps he hummed a tune on the way out into the cold street.";
const DB = { "ACT.12": seal({ s: [{ t: "A TITLE", h: "God Opens Gates", ref: "12:5–17", text: TEXT }, { t: "A TITLE", h: "TENthe scrambled", ref: "12:18", text: "The king was proud and the crowd was loud." }] }, "ACT.12", KEY) };
const world = (replies, fit) => { const asked = [], fitted = [], f = async (url, o) => { const b = JSON.parse(o.body); if (url.includes("redis")) { if (b[0] === "HSET") for (let i = 2; i < b.length; i += 2) DB[b[i]] = b[i + 1]; return { ok: true, json: async () => ({ result: b[0] === "HGET" ? (assert.equal(b[1], STORE), DB[b[2]] ?? null) : 1 }) }; }
  const fits = b.messages[0].content.startsWith("A person thought"); if (fits) fitted.push(b); else asked.push(b); const r = fits ? (fit || [...b.messages[1].content.matchAll(/^(\d+)\. THOUGHT/gm)].map(m => ({ pair: +m[1], belongs: true, quote: true }))) : replies[asked.length - 1]; return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(r) } }] }) }; }; return { asked, fitted, f }; };
const ASK = { points: ["The gate opened", "Summer rain"], saw: ["The gate opened."], me: [], chapters: ["ACT 12"], lang: "en" };
const P = { point: 1, from: 1, say: "Wiersbe says God moves the door and leaves the walking to me.", quote: "Doors move at a word, but feet must still be lifted", mean: "x", view: false };

test("his pages open only with the key, and only under their own name", async () => {
  assert.ok(!DB["ACT.12"].includes("gate")); assert.equal(open(DB["ACT.12"], "ACT.12", KEY).s.length, 2);
  assert.throws(() => open(DB["ACT.12"], "ACT.12", "x".repeat(40))); assert.throws(() => open(DB["ACT.12"], "ACT.13", KEY)); assert.throws(() => seal({}, "a", "short"));
  assert.deepEqual((await pages(["ACT 12", "ACT 12", "bad", "ACT 13"], world([]).f, env)).length, 2);
});
test("a quote is his, word for word, or it isn't shown", () => {
  assert.equal(exact("doors move at a word, but feet must still be lifted.", TEXT), "Doors move at a word, but feet must still be lifted.");
  assert.equal(exact("Doors move at one word, but feet must still be lifted", TEXT), "");
  assert.equal(exact("Bread comes to those who bake it", TEXT), "", "someone else's words");
  assert.equal(exact("had to walk", TEXT), "", "too short"); assert.equal(exact(TEXT, TEXT), "", "too long"); assert.equal(exact("Doors move at a word, but feet must", TEXT), "", "cut off halfway"); assert.equal(exact("oors move at a word, but feet", TEXT), "");
  assert.equal(copied("Perhaps he hummed a tune on the way home", TEXT), 8);
});
test("only what stands in his pages, read twice; what he doesn't speak of is left out", async () => {
  const w = world([{ points: [P, { ...P, point: 2, from: 9 }, { ...P, point: 7 }], plus: [{ near: 9, from: 1, word: "Far", say: "Wiersbe says something else.", quote: "", mean: "", view: false }, { near: 1, from: 2, marks: ["The king was proud and"], word: "The proud king.", say: "Wiersbe points at the king's pride.", quote: "not in the book at all", mean: "", view: true }] }, [{ line: 2, text: "Wiersbe names the king's pride." }]]);
  const r = await wiersbe(ASK, "tok", w.f, env); assert.equal(w.asked.length, 2);
  assert.deepEqual([r.points[0].quote, r.points[0].mean, r.points[0].src.h, r.points[0].src.ref], ["Doors move at a word, but feet must still be lifted.", "Doors move at a word, but feet must still be lifted.", "God Opens Gates", "12:5–17"]);
  assert.equal(r.points.length, 1); assert.equal(r.plus.length, 1);
  assert.deepEqual([r.plus[0].word, r.plus[0].say, r.plus[0].quote, r.plus[0].view, r.plus[0].src.h], ["The proud king", "Wiersbe names the king's pride.", "", true, ""]);
  assert.ok(w.asked.every(b => b.providerOptions.gateway.disallowPromptTraining)); assert.ok(!JSON.stringify(r).includes("hummed"));
});
test("copied lines are sent back, and dropped when they stay copied; no second reading, no section", async () => {
  const say = "Wiersbe says the gate opened by itself, yet the man had to walk through it.";
  const w = world([{ points: [{ ...P, say }], plus: [] }, []]), r = await wiersbe(ASK, "tok", w.f, env); assert.match(w.asked[1].messages[1].content, /\[copied\]/); assert.deepEqual([r.points, r.plus], [[], []]);
  await assert.rejects(wiersbe(ASK, "tok", world([{ points: [P], plus: [] }, { no: 1 }]).f, env), /checked/);
  assert.equal(await wiersbe({ ...ASK, chapters: ["ACT 13"] }, "tok", world([]).f, env), null);
});
test("he speaks of none of my points: nothing at all, not even what he adds", async () => {
  const w = world([{ points: [], plus: [{ near: 1, from: 2, marks: ["The king was proud and"], word: "The king", say: "Wiersbe names his pride.", quote: "", mean: "", view: false }] }]), r = await wiersbe(ASK, "tok", w.f, env);
  assert.deepEqual([r.points, r.plus, w.asked.length], [[], [], 1]);
  const v = world([{ points: [P], plus: [{ near: 1, from: 2, marks: ["The king was proud and"], word: "The king", say: "Wiersbe names his pride.", quote: "", mean: "", view: false }] }, [{ line: 1, text: "" }]]), q = await wiersbe(ASK, "tok", v.f, env); assert.deepEqual([q.points, q.plus], [[], []], "the second reading took the only point out");
});
test("what he adds stands in his text, away from what the points already tell", async () => {
  const far = "Rain falls on the hills and rivers. ".repeat(30) + "Later the watchmen looked for him in every room."; DB["ACT.20"] = seal({ s: [{ t: "", h: "H", ref: "", text: TEXT + " " + far }] }, "ACT.20", KEY);
  const plus = (word, ...marks) => ({ near: 1, from: 1, marks, word, say: "Wiersbe adds a thought.", quote: "", mean: "", view: false }), w = world([{ points: [{ ...P, marks: ["The gate opened by itself, yet"] }], plus: [plus("Same", "Perhaps he hummed a tune on"), plus("Nowhere", "These words are not there at all"), plus("None"), plus("New", "Later the watchmen looked for him"), plus("Again", "watchmen looked for him in every")] }, []]);
  assert.deepEqual((await wiersbe({ ...ASK, chapters: ["ACT 20"] }, "tok", w.f, env)).plus.map(o => o.word), ["New"]);
});
test("a note that only shares a word with my thought is left out", async () => {
  const two = { ...P, point: 2, say: "Wiersbe tells of the street.", quote: "" }, run = fit => wiersbe(ASK, "tok", world([{ points: [P, two], plus: [] }, []], fit).f, env);
  assert.deepEqual((await run([{ pair: 1, belongs: true, quote: true }, { pair: 2, belongs: false }])).points.map(o => o.on), ["The gate opened"]);
  assert.deepEqual((await run([{ pair: 2, belongs: true, quote: true }])).points.map(o => o.on), ["Summer rain"], "not judged: not shown");
  assert.equal((await run([{ pair: 1, belongs: true, quote: false }])).points[0].quote, "", "a quote that says nothing by itself"); assert.deepEqual((await run([])).points, []); await assert.rejects(run({ no: 1 }), /checked/);
});
test("Arabic: Egyptian summary, his quote stays English with its meaning", async () => {
  const w = world([{ points: [{ ...P, say: "ويرزبي بيقول إن ربنا بيفتح الباب، والمشي عليا أنا.", mean: "الباب بيتفتح بكلمة، بس الرجل لازم تتحرك." }], plus: [] }, [], [{ line: 1, text: "ويرزبي بيقول إن ربنا بيفتح الباب، وأنا اللي أمشي." }]]);
  const r = await wiersbe({ ...ASK, points: ["الباب اتفتح"], lang: "ar" }, "tok", w.f, env); assert.deepEqual([r.lang, r.eg, r.points[0].say, r.points[0].mean], ["ar", true, "ويرزبي بيقول إن ربنا بيفتح الباب، وأنا اللي أمشي.", "الباب بيتفتح بكلمة، بس الرجل لازم تتحرك."]); assert.match(r.points[0].quote, /^Doors/);
});
test("the backup file shows it, and what I change there comes back", () => {
  const src = { h: "God Opens Gates", ref: "12:5–17", code: "ACT", ch: 12, en: "Acts", ar: "أعمال" };
  const ww = { points: [{ on: "The gate opened", say: "Wiersbe says so.", quote: "Doors move.", mean: "Doors move.", view: true, src }, { on: "Rain", say: "He walks in it.", quote: "", mean: "", view: false, src }], plus: [{ word: "Pride", say: "He names it.", quote: "", mean: "", view: false, src }] };
  const it = { kind: "bible", date: "2026-12-24", day: 1, reading: { en: "Acts 12", ar: "أعمال 12" }, note: "words", n: { lang: "en", title: "T", passage: "Acts 12", saw: ["a"], me: [], groups: null, verses: [null], study: { lang: "en", title: "S", principle: "P", sections: [{ heading: "H", verse: null, observation: "O", points: ["x"], apply: "A" }], live: [], question: "Q?", connect: null, ww } } };
  const md = render(it); assert.match(md, /### Warren Wiersbe on my points/); assert.equal(apply(it, md).nChanged, false); assert.equal(parse(md).study.sections.length, 1);
  assert.deepEqual(apply(it, md.replace("Q?", "Why?")).n.study.ww, ww, "untouched when something else changed");
  const a = apply(it, md.replace("Wiersbe says so.", "Wiersbe says it.")).n.study.ww; assert.deepEqual([a.points[0].say, a.points[0].view, a.points[0].quote, a.points[1].say], ["Wiersbe says it.", true, "Doors move.", "He walks in it."]);
  assert.equal(apply(it, md.replace(/### Warren[\s\S]*?(?=### A question)/, "")).n.study.ww, null);
});
test("his books are cut into passages by their verses", () => {
  assert.deepEqual([...chaptersIn("4:25—6:8", 50)], [4, 5, 6]); assert.deepEqual([...chaptersIn("9:1, 7", 50)], [9]); assert.deepEqual([...chaptersIn("20; 21:22–34", 50, true)], [20, 21]);
  const u = units("# Acts\n\n## Acts 12 — WAKE UP!\n\nAn intro with a com\u00ad mon fault.\n\nGod Opens Gates (12:5–17) The gate opened.\n\nIt went on here.\n\nNotes 1 A source.", { code: "ACT", en: "Acts", n: 28 });
  assert.deepEqual(u[0].list.map(s => [s.h, s.text]), [["", "An intro with a common fault."], ["God Opens Gates", "The gate opened. It went on here."]]);
});
test("nobody without the key can store pages, and never on the public site", async () => {
  const run = async (body, e) => { const res = { setHeader() {}, end(s) { this.body = JSON.parse(s); } }; await trial(world([]).f, e)({ method: "POST", headers: { "x-vercel-oidc-token": "t" }, body }, res); return res.statusCode; }, good = { "ACT.14": seal({ s: [] }, "ACT.14", KEY) };
  assert.equal(await run({ wiersbe: good }, { VERCEL_ENV: "production", ...env }), 404); assert.equal(await run({ wiersbe: { "ACT.14": "AAAA" } }, { VERCEL_ENV: "preview", ...env }), 400); assert.equal(await run({ wiersbe: { "ACT.15": good["ACT.14"] } }, { VERCEL_ENV: "preview", ...env }), 400); assert.equal(await run({ wiersbe: good }, { VERCEL_ENV: "preview", ...env }), 200);
});
