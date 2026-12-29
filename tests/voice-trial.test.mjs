// node --test tests/voice-trial.test.mjs — spoken-reflection trial API, with a fake AI Gateway.
import test from "node:test";
import assert from "node:assert/strict";
import { makeHandler } from "../api/voice-trial.js";
import { addedWords, applyFixes, verse } from "../api/_voice.js";

const run = async (h, body, over = {}) => { const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { this.body = JSON.parse(s); } };
  await h({ method: "POST", headers: { "x-vercel-oidc-token": "tok" }, body, ...over }, res); return res; };
const json = (o, status = 200) => ({ ok: status < 400, status, json: async () => o });
const PREVIEW = { VERCEL_ENV: "preview" };
const chat = o => json({ choices: [{ finish_reason: "stop", message: { content: typeof o === "string" ? o : JSON.stringify(o) } }] });
const NOTES = { title: "God is faithful", passage: "Genesis 1", saw: ["God is faithful."], me: ["I need to trust."] };
const step = b => ({ "You turn": "shape", "You proo": "check", "You find": "verses", "You writ": "study", "You are ": "studyCheck", "You sort": "sort" })[b.messages[0].content.slice(0, 8)];
const gateway = replies => async (url, o) => chat(replies[step(JSON.parse(o.body))]);
const never = () => { throw new Error("must not call the gateway"); };

test("only runs on previews, with a token, for a POST with valid input", async () => {
  for (const env of [{}, { VERCEL_ENV: "production" }, { VERCEL_ENV: "development" }]) assert.equal((await run(makeHandler(never, env), { audio: "AAAA" })).statusCode, 404);
  const h = makeHandler(never, PREVIEW);
  assert.equal((await run(h, null, { method: "PUT" })).statusCode, 405);
  assert.equal((await run(h, { audio: "AAAA" }, { headers: {} })).statusCode, 503);
  for (const b of [null, {}, { audio: "" }, { audio: "not base64!" }, { transcript: "  " }, { transcript: "x".repeat(40001) }]) assert.equal((await run(h, b)).statusCode, 400);
  assert.equal((await run(h, { audio: "A".repeat(4000001) })).statusCode, 413);
});

test("every step asks for no training, and the second check fixes the notes", async () => {
  const calls = [], said = "um Genesis one God is only faithful I need to trust";
  const h = makeHandler(async (url, o) => { const b = JSON.parse(o.body); calls.push([url, o.headers, b]);
    if (url.includes("transcription")) return json({ text: ` ${said} `, durationInSeconds: 3 });
    return chat({ shape: { ...NOTES, chapters: ["GEN 1"] }, check: "```json\n" + JSON.stringify([{ find: "is faithful.", replace: "is only faithful." }]) + "\n```", verses: [], sort: { title: NOTES.title, ideas: [{ saw: [1], me: [1] }] } }[step(b)]); }, PREVIEW);
  assert.deepEqual((await run(h, { audio: "AAAA" })).body, { transcript: said, seconds: 3 });
  assert.deepEqual((await run(h, { transcript: said })).body, { ...NOTES, saw: ["God is only faithful."], groups: [{ saw: [0], me: [0] }], checked: true, verses: [null], lang: "en", eg: true, chapters: ["GEN 1"], added: [] });
  assert.equal(calls.length, 5);
  for (const [, headers, b] of calls) { assert.equal(headers.Authorization, "Bearer tok"); assert.deepEqual(b.providerOptions.gateway, { disallowPromptTraining: true }); }
  assert.ok(calls[0][2].providerOptions.azure.phraseList.phrases.includes("Genesis") && calls[0][2].providerOptions.azure.phraseList.phrases.includes("التكوين"));
});

test("if the second check fails, the notes still arrive and say so", async () => {
  let n = 0;
  const r = await run(makeHandler(async () => n++ ? json({ error: "x" }, 500) : chat(NOTES), PREVIEW), { transcript: "God is faithful" });
  assert.equal(r.statusCode, 200); assert.equal(r.body.checked, false); assert.deepEqual(r.body.saw, NOTES.saw);
});

test("letters left hanging before English words go, and the chapter is a digit", async () => {
  const said = "في تكوين واحد أنا محتاج أ slow down و listen وربنا قادر", notes = { title: "محتاج أ slow down", passage: "تكوين واحد", saw: ["ربنا قادر"], me: ["أنا محتاج أ slow down و listen"] };
  const r = await run(makeHandler(gateway({ shape: notes, check: [] }), PREVIEW), { transcript: said });
  assert.deepEqual(r.body, { title: "محتاج slow down", passage: "تكوين 1", saw: ["ربنا قادر"], me: ["أنا محتاج slow down و listen"], checked: true, verses: [null], lang: "ar", eg: false, chapters: [], added: ["ربنا"] });
});

test("verses come only from the real chapters, and a bad pick is dropped", async () => {
  const shape = { ...NOTES, saw: ["Light.", "Rest.", "Helper.", "Other book.", "Too long."], chapters: ["GEN 1", "GEN 2", "GEN 99", "XXX 1"] };
  const verses = [{ point: 1, ref: "GEN 1:3" }, { point: 2, ref: "GEN 2:2-3" }, { point: 3, ref: "GEN 2:99" }, { point: 4, ref: "JHN 1:5" }, { point: 5, ref: "GEN 1:1-31" }, { point: 9, ref: "GEN 1:1" }, null];
  const r = await run(makeHandler(gateway({ shape, check: [], verses }), PREVIEW), { transcript: "x" });
  assert.deepEqual(r.body.verses.map(v => v && [v.code, v.ch, v.from, v.to]), [["GEN", 1, 3, 3], ["GEN", 2, 2, 3], null, null, null]);
  assert.equal(r.body.verses[0].text, "وقال الله ليكن نور فكان نور."); assert.equal(r.body.verses[0].ar, "التكوين");
  const broken = await run(makeHandler(gateway({ shape, check: [], verses: "sorry" }), PREVIEW), { transcript: "x" });
  assert.equal(broken.statusCode, 200); assert.equal(broken.body.checked, true); assert.deepEqual(broken.body.verses, [null, null, null, null, null]);
  for (const bad of [null, "", "GEN 1", "GEN 0:1", "GEN 1:0", "GEN 1:3-2", "gen 1:3"]) assert.equal(verse(bad), null);
  assert.equal(verse("REV 22:21").en, "Revelation");
});

test("study notes: real references only, and the second reader corrects or removes single lines", async () => {
  const draft = { title: "T", principle: "As a man of God, I shall trust.", question: "Q?", live: [{ word: "Trust", text: "Pray first." }, { word: "x", text: "" }],
    sections: [{ heading: "Light", ref: "GEN 1:3", observation: "God spoke.", points: ["One.", "Invented.", "Three."], apply: "I trust." },
      { heading: "Creator", ref: "GEN 1:1-31", observation: "O", points: "no", apply: "A" }, { heading: "Elsewhere", ref: "JHN 1:5", observation: "O", points: [], apply: "A" }, null] };
  const fixes = [{ line: 6, text: "" }, { line: 5, text: "One, corrected." }, { line: 2, text: "" }, { line: 1, text: "y".repeat(200) }, { line: 99, text: "z" }, null];
  const input = { study: { transcript: "I trust God", saw: ["God spoke."], chapters: ["GEN 1"] } };
  const r = await run(makeHandler(gateway({ study: draft, studyCheck: fixes }), PREVIEW), input);
  assert.equal(r.statusCode, 200); const s = r.body;
  assert.equal(s.title, "T"); assert.equal(s.principle, draft.principle); assert.equal(s.checked, true); assert.equal(s.live.length, 1);
  assert.deepEqual(s.sections[0].points, ["One, corrected.", "Three."]); assert.equal(s.sections[0].verse.text, "وقال الله ليكن نور فكان نور.");
  assert.deepEqual(s.sections[1].verse, { code: "GEN", ch: 1, en: "Genesis", ar: "التكوين" }); assert.equal(s.sections[2].verse, null);
  const plain = await run(makeHandler(gateway({ study: draft, studyCheck: "oops" }), PREVIEW), input);
  assert.equal(plain.body.checked, false); assert.equal(plain.body.sections[0].points.length, 3);
  assert.equal((await run(makeHandler(gateway({ study: { title: "x" } }), PREVIEW), input)).statusCode, 502);
  for (const bad of [{}, { transcript: " " }, { transcript: "x".repeat(90000) }]) assert.equal((await run(makeHandler(never, PREVIEW), { study: bad })).statusCode, 400);
});

test("study notes in the wrong language or without the opening are asked for again, the language always, the opening once", async () => {
  const ok = { title: "ربنا أمين", principle: "كرجل لله، أثق فيه.", sections: [{ heading: "ربنا أمين", ref: "GEN 1:3", points: ["وعده ثابت."] }], live: [], question: "" };
  const input = { study: { transcript: "أنا محتاج أثق في ربنا و recharge", saw: [], chapters: ["GEN 1"] } };
  const h = drafts => { let n = 0; return makeHandler(async (u, o) => chat(step(JSON.parse(o.body)) === "study" ? drafts[n++] : []), PREVIEW); };
  const wrongLanguage = { ...ok, title: "God is faithful", sections: [{ heading: "God is faithful and keeps every promise He makes", points: ["His word stands."] }] }, noOpening = { ...ok, principle: "أثق فيه." };
  for (const first of [wrongLanguage, noOpening]) { const r = await run(h([first, ok]), input); assert.equal(r.statusCode, 200); assert.equal(r.body.lang, "ar"); assert.equal(r.body.principle, ok.principle); }
  assert.equal((await run(h([noOpening, wrongLanguage]), input)).statusCode, 502);
  const r = await run(h([noOpening, noOpening]), input); assert.deepEqual([r.statusCode, r.body.principle], [200, noOpening.principle], "still worth having");
});

test("applyFixes takes only small replacements that match exactly once", () => {
  const n = { title: "نور", passage: "", saw: ["ربنا رأى آدم", "يخلق نور"], me: ["محتاج نور"] };
  assert.deepEqual(applyFixes(n, [{ find: "رأى", replace: "شاف" }, { find: "نور", replace: "ضلمة" }, { find: "missing", replace: "x" }, { find: "محتاج", replace: "y".repeat(90) }, { find: "آدم", replace: "" }, null]),
    { ...n, saw: ["ربنا شاف آدم", "يخلق نور"] });
  for (const bad of [null, {}, "x"]) assert.deepEqual(applyFixes(n, bad), n);
});

test("silence, missing credit and cut-off answers are errors, never half a reflection", async () => {
  assert.equal((await run(makeHandler(async () => json({ text: "" }), PREVIEW), { audio: "AAAA" })).statusCode, 422);
  const r = await run(makeHandler(async () => json({ error: "ZDR requires a paid account" }, 403), PREVIEW), { audio: "AAAA" });
  assert.equal(r.statusCode, 402); assert.match(r.body.error, /paid/);
  assert.equal((await run(makeHandler(async () => json({ choices: [{ finish_reason: "length", message: { content: "{\"title\": \"God" } }] }), PREVIEW), { transcript: "God is faithful" })).statusCode, 502);
  for (const bad of ["sorry, no", { title: "x", saw: [], me: [] }]) assert.equal((await run(makeHandler(async () => chat(bad), PREVIEW), { transcript: "God is faithful" })).statusCode, 502);
});

test("addedWords finds what wasn't said, and ignores Arabic spelling variants", () => {
  assert.deepEqual(addedWords("Um, I I think God is patient", "I think God is patient and kind."), ["and", "kind"]);
  assert.deepEqual(addedWords("احنا شفنا ان ربنا امين في الرحله على طول", "إحنا شفنا إن ربنا أمين في الرحلة علي طول."), []);
  assert.deepEqual(addedWords("ربنا كان معاه", "ربنا كان معاه في السجن"), ["في", "السجن"]);
  assert.deepEqual(addedWords("في تكوين واحد", "تكوين 1، 2"), ["2"]);
});
