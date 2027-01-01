// Browser test of speaking or writing a reflection: real page + real API handlers; Google, Redis and the AI Gateway are faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan
//      NODE_PATH=$(npm root -g) node tests/five-day-plan-voice.e2e.mjs desktop|mobile|background|cancel|away [screenshotDir] [ar]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
// On a finished reflection Edit opens the editor; its own-words tab leads to the writing box.
const viaEditor = async p => { await p.click("#edit[open] [data-et=own]"); await p.click("#edVoice"); };
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright");
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t" });
const session = (await import("../api/five-day-plan-session.js")).makeHandler, sync = (await import("../api/five-day-plan.js")).makeHandler, voice = (await import("../api/five-day-plan-voice.js")).makeHandler, photos = (await import("../api/five-day-plan-photos.js")).makeHandler;
const F = require("../books/five-day-plan/src/fiveday.cjs");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), kind = process.argv[2] || "desktop", shots = process.argv[3] || path.join(ROOT, "tests/out");
fs.mkdirSync(shots, { recursive: true });
const ar = kind === "mobile" || process.argv[4] === "ar", OUT = path.join(ROOT, "dist/five-day-plan");
// What the fake AI answers, in the language of the run.
const SAID = ar ? "بطرس كان نايم في السجن في سلام. أنا محتاج السلام ده." : "Peter was calmly asleep in the prison. I need that peace.";
const REFL = ar ? { title: "بطرس كان نايم في سلام", passage: "أعمال 12", chapters: ["ACT 12"], saw: ["بطرس كان نايم في السجن في سلام."], me: ["أنا محتاج السلام ده."] } : { title: "Peter was calmly asleep", passage: "Acts 12", chapters: ["ACT 12"], saw: ["Peter was calmly asleep in the prison."], me: ["I need that peace."] };
const STUDY = ar ? { title: "ربنا صاحي وبطرس نايم", principle: "كرجل لله، أنام في سلام وأنا واثق إن ربنا صاحي.", sections: [{ heading: "السلام مش محتاج باب مفتوح", ref: "ACT 12:6", observation: "بطرس كان نايم بين عسكريين.", points: ["السلاسل كانت لسه في إيده.", "ربنا كان عارف مكانه."], balance: "هيرودس كان قتل يعقوب قبلها.", apply: "أسلّم ليلتي لربنا."}], live: [{ word: "أنام", text: "أصلي وأقفل الموبايل." }], question: "إيه اللي مصحّيني؟", connect: { day: 1, text: "في اليوم الأول شفت إن ربنا بيتكلم في الضلمة." } }
  : { title: "God is awake while Peter sleeps", principle: "As a man of God, I shall rest in peace because God is awake.", sections: [{ heading: "Peace does not wait for the door to open", ref: "ACT 12:6", observation: "Peter slept between two soldiers.", points: ["The chains were still on.", "God knew where he was."], balance: "Herod had already killed James.", apply: "I give Him my night." }], live: [{ word: "Rest", text: "Pray, then put the phone away." }], question: "What keeps me awake?", connect: { day: 1, text: "On Day 1 you saw God speak into the dark." } };
const ANYONE = STUDY.principle.replace("As a man of God", "As a child of God").replace("كرجل لله", "عشان أنا من أولاد الله");
const TOKENS = { kamel: "h." + Buffer.from('{"email":"kamel@example.com","given_name":"Kamel"}').toString("base64url") + ".s", guest: "h." + Buffer.from('{"email":"guest@example.com","given_name":"Guest"}').toString("base64url") + ".s" };
const db = new Map(), sets = new Map(); let slow = 0, failShape = 0, failStudy = 0, asked = [], sortTitle = "", heard = "", sent = 0, audio = "";
const fake = async (url, o = {}) => {
  if (url.includes("tokeninfo")) { const tk = decodeURIComponent(url.split("id_token=")[1]), who = Object.keys(TOKENS).find(k => TOKENS[k] === tk); return { ok: !!who, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: who, email: who + "@example.com", email_verified: "true", exp: Date.now() / 1000 + 3600 }) }; }
  const b = JSON.parse(o.body);
  if (url.includes("transcription")) { sent++; audio = b.audio; if (slow) await new Promise(r => setTimeout(r, slow)); } if (url.includes("transcription")) return { ok: true, json: async () => ({ text: heard || SAID, durationInSeconds: 3 }) };
  if (url.includes("ai-gateway")) {
    const c = b.messages[0].content; asked.push(b); await new Promise(r => setTimeout(r, slow || 150));
    if (c.startsWith("You turn") && failShape && failShape-- || c.startsWith("You write") && failStudy && failStudy--) { return { ok: false, status: 500, json: async () => ({}) }; }
    if (c.startsWith("You are an Egyptian")) { const rows = [...b.messages[1].content.matchAll(/^(\d+)\. (.*)$/gm)].map(m => ({ line: +m[1], text: m[2].replace("لأكون مثله", "عشان أكون زيه") })); return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(rows) } }] }) }; }
    if (c.startsWith("You sort")) { const m = b.messages[1].content, n = (m.split("<me>")[0].match(/^\d+\. /gm) || []).length; return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ title: sortTitle || /<title>(.*)<\/title>/.exec(m)[1], ideas: Array.from({ length: n }, (_, i) => ({ saw: [i + 1], me: [i + 1] })) }) } }] }) }; }
    if (c.startsWith("You list")) return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ live: [{ from: [1], word: REFL.title + ".:", text: REFL.me[0] }] }) } }] }) };
    if (c.startsWith("You file")) return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(["peace", "trust"]) } }] }) };
    // The fake translation: each line comes back marked, in the other alphabet.
    if (c.startsWith("You translate")) { const rows = [...b.messages[1].content.matchAll(/^(\d+)\. /gm)].map(m => ({ line: +m[1], text: (/EGYPTIAN/.test(c) ? "سطر بالعربي " : "English line ") + m[1] })); return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(rows) } }] }) }; }
    return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(c.startsWith("You turn") ? REFL : c.startsWith("You find") ? [{ point: 1, ref: "ACT 12:6" }] : c.startsWith("You write") ? (/man of God|كرجل لله/.test(c) ? STUDY : { ...STUDY, principle: ANYONE }) : []) } }] }) };
  }
  const [c, k, ...v] = b, s = sets.get(k) || new Set();
  const result = c === "HGET" ? null : c === "INCR" ? (db.set(k, String(Number(db.get(k) || 0) + 1)), Number(db.get(k))) : c === "EXPIRE" ? 1 : c === "SET" ? (db.set(k, v[0]), "OK") : c === "GET" ? db.get(k) ?? null : c === "MGET" ? [k, ...v].map(x => db.get(x) ?? null) : c === "SADD" ? (sets.set(k, s.add(v[0])), 1) : c === "SREM" ? +s.delete(v[0]) : c === "SCARD" ? s.size : c === "SMEMBERS" ? [...s] : ([k, ...v].forEach(x => { db.delete(x); sets.delete(x); }), 1);
  return { ok: true, json: async () => ({ result }) };
};
const H = { "/api/five-day-plan-voice": voice(fake, { REFLECTION_EMAILS: "kamel@example.com" }), "/api/five-day-plan-photos": photos(fake), "/api/five-day-plan": sync(fake), "/api/five-day-plan-session": session(fake, { REFLECTION_EMAILS: "kamel@example.com" }) };
const server = http.createServer((q, r) => {
  const p = q.url.split("?")[0]; if (H[p]) { q.headers["x-vercel-oidc-token"] = "t"; return H[p](q, r); }
  const f = p.endsWith("voice-lame.js") ? "voice-lame.js" : "index.html"; r.setHeader("Content-Type", f.endsWith("js") ? "text/javascript" : "text/html"); r.end(fs.readFileSync(path.join(OUT, f)));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`;
const expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); }, T0 = Date.now(), step = n => console.log("✓", Math.round((Date.now() - T0) / 1000) + "s", n);
// What the page sends in the background arrives a little later: wait for it, up to 5 seconds, instead of a fixed moment.
const soon = async f => { for (let i = 0; i < 100; i++) { if (await f()) return true; await new Promise(r => setTimeout(r, 50)); } return false; };
// A plan that began three weeks ago, with Day 1 already written: a second source for the Study Notes.
const sun = F.nextSunday(new Date()), start = F.iso(F.addDays(sun, -28));
// Translate, edit and remove are behind a card's three dots.
const act = async (p, sel) => { const c = p.locator(CARD + " > .card:not([open]) > summary"); if (sel === CARD + " " + MAKE && await c.count()) await c.first().click(); const d = p.locator(sel).first().locator("xpath=ancestor::details[contains(@class,'cmore')]"); if (await d.count() && !(await d.evaluate(e => e.open))) await d.locator("summary").click(); await p.click(sel); };
const RETRY = "[data-a=vRetry]", MAKE = "[data-mk]", YESMAKE = "#askSheet[open] [data-a=vMakeNow]", MIC = "[data-a=vMic]", STOP = "[data-a=vStop]", CARD = "#refl .rcard", DONEB = "#vx [data-a=vDone]", att = { state: "attached" };
// Done keeps my words, then asks by itself: make the Study Notes now, or continue editing.
const makeNotes = async z => { await z.click(DONEB); await z.click(YESMAKE); };
const plan = () => JSON.stringify(F.cleanState({ start, nt: 1, on: true, st: 1, days: { 0: { note: "God spoke into the dark", t: 1 } } }));
const saved = who => JSON.parse(db.get("five-day-plan:" + who)), noteDay = who => Object.entries(saved(who).days).find(([, d]) => d.sn);
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }), errors = [];
async function open(who, light) {
  const { defaultBrowserType, ...o } = ar ? devices["iPhone 13"] : { viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 };
  const c = await browser.newContext({ ...o, permissions: ["microphone", "clipboard-read", "clipboard-write"], acceptDownloads: true });
  await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TOKENS[who])}}),30)},renderButton(){},disableAutoSelect(){}}}};` }));
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(e.message));
  await p.addInitScript(([l, th]) => { localStorage.setItem("five-day-plan-look", "0"); /* the current design, also for the owner */ if (!localStorage.getItem("five-day-plan-lang")) { localStorage.setItem("five-day-plan-lang", JSON.stringify(l)); localStorage.setItem("five-day-plan-theme", JSON.stringify(th)); } }, [ar ? "ar" : "en", light ? "light" : "dark"]);
  await p.goto(base); return p;
}
const shot = async (p, n) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, `${kind}-${n}.png`), fullPage: true }); };
const vnAdded = () => [...db].filter(([k]) => /note|voice|vn/.test(k)).flatMap(([, v]) => { const m = /"added":\[([^\]]*)\]/.exec(typeof v === "string" ? v : JSON.stringify(v)); return m && m[1] ? [m[1]] : []; });
const noScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
try {
  db.set("five-day-plan:kamel", plan()); db.set("five-day-plan:guest", plan());
  if (kind === "cancel") { // recordings made by mistake, and changing my mind at every step
    const made = w => asked.filter(b => b.messages[0].content.startsWith(w)).length, count = () => [made("You turn"), made("You write")], YES = "[data-a=vYes]", AGAIN = "[data-a=vAgain]", NO = "[data-a=vCancel]", DONE = CARD + " .study .principle";
    const words = () => (saved("guest").days[Object.keys(saved("guest").days).pop()] || {}).note || "", box = z => z.waitForSelector(MIC), record = async (z, ms) => { await z.click(MIC); await z.waitForSelector(STOP); await z.waitForTimeout(ms); await z.click(STOP); };
    const z = await open("guest"), n0 = count(); await box(z); await z.waitForFunction(() => /guest/i.test(document.getElementById("acct").textContent));
    expect(!(await z.$("#vFile")) && !(await z.$(".vsplit")), "voice memo is hidden for now"); await z.evaluate(() => localStorage.setItem("five-day-plan-voice-memo", "true")); await z.reload(); await box(z);
    expect(!(await z.isVisible(".vfile")), "voice memo waits behind the arrow in Record"); await z.click(".vsplit summary"); { const [f] = await Promise.all([z.waitForEvent("filechooser"), z.click(".popm .vfile")]); expect(!!f && await noScroll(z), "the arrow opens it"); } await z.evaluate(() => localStorage.removeItem("five-day-plan-voice-memo")); await z.reload(); await box(z);
    await z.click(MIC); await z.waitForSelector(STOP); await z.waitForTimeout(600); await shot(z, "9-recording"); // the wave: real sound, so it moves and it isn't flat
    { const ink = () => z.evaluate(() => { const c = document.getElementById("vWave"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0, s = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 40) { n++; s = (s * 31 + k) % 1e9; } return [n, s]; }); await z.waitForTimeout(1500); const w1 = await ink(); await z.waitForTimeout(700); const w2 = await ink(); expect(w1[0] > 500 && w1[1] !== w2[1], "a wave moves with the sound: " + w1 + " / " + w2); await shot(z, "9-wave"); } expect(!(await z.$("#vFile")), "nothing but Stop and Cancel while recording"); await z.click(NO); await box(z); await z.waitForTimeout(400);
    expect(sent === 0 && !(await z.$(STOP)) && !(await z.$(YES)), "cancelled while recording: nothing is sent"); step("Cancel while recording drops it");
    await record(z, 500); await z.waitForSelector(YES); await z.waitForTimeout(300); expect(sent === 0, "a very short recording is not sent before I say so"); await shot(z, "9-short"); await z.click(NO); await box(z); expect(sent === 0 && !(await z.$(YES)), "dropped");
    await record(z, 500); await z.click(AGAIN); await z.waitForSelector(STOP); heard = "So."; await z.waitForTimeout(3300); await z.click(STOP); await z.waitForSelector(YES); expect(/[“«]So\.[”»]/.test(await z.textContent(".vask")) && sent === 1 && words() === "God spoke into the dark", "a few words: shown and asked, not saved yet"); await shot(z, "9-few");
    await z.click(NO); await box(z); await z.waitForTimeout(400); expect(String(count()) === String(n0) && words() === "God spoke into the dark" && !(await z.$(CARD)), "nothing is made or kept from a mistake"); step("a very short recording, or a few words, asks first; Record again and Cancel");
    heard = ""; slow = 1200; await record(z, 3300); await z.waitForSelector("#vx .vpage"); await z.click(NO); await box(z); await z.waitForTimeout(1800); expect(!(await z.$(CARD)) && words() === "God spoke into the dark", "cancelled while it is written down"); step("Cancel while my words are written down drops the recording");
    const MORE = "#askSheet[open] [data-a=vMore]", few = async s => { await z.click("#todayNote"); await z.keyboard.press("Control+A"); await z.keyboard.type(s); await z.click(DONEB); };
    await few("God is with me"); await z.waitForSelector(MORE); await shot(z, "9-typed-few"); expect(String(count()) === String(n0) && await z.isVisible("#askSheet p"), "a few written words: the question says a sentence is better");
    await z.click(MORE); await z.waitForSelector(DONEB); expect(await z.evaluate(() => document.activeElement.id) === "todayNote" && /God is with me/.test(await z.textContent("#todayNote")), "Continue editing goes back to my words"); await z.keyboard.type("!"); expect(/God is with me!/.test(await z.textContent("#todayNote")), "at the end of them");
    await z.click(DONEB); await z.waitForSelector(MORE); await z.mouse.click(20, 20); await z.waitForSelector(MORE, { state: "detached" }); expect(await z.isVisible(CARD) && String(count()) === String(n0), "closing the question keeps my words and makes nothing"); await act(z, CARD + " " + MAKE); await z.click(MORE); await z.waitForSelector(DONEB); step("the check mark asks; Continue editing, closing the question, or making them from the three dots");
    slow = 3500; await few("God is with me"); await z.click(YESMAKE); await z.waitForSelector(CARD + " .vpage"); await z.click(NO); await act(z, CARD + " [data-edit]"); await z.waitForSelector("#todayNote"); step("Yes goes on with a few written words");
    await z.click("#todayNote"); await z.keyboard.press("Control+A"); await z.keyboard.type(SAID); await makeNotes(z); await z.waitForSelector(CARD + " .vpage"); await shot(z, "9-making"); await z.click(NO); await z.waitForSelector(CARD + " .cmore");
    expect(words() === SAID && !(await z.isVisible(CARD + " [data-edit]")), "my words stay, the rest is behind the three dots"); await z.click(CARD + " .cmore > summary"); expect(await z.isVisible(CARD + " [data-edit]") && await z.isVisible(CARD + " [data-rm]") && await noScroll(z), "edit and remove in the menu"); await z.keyboard.press("Escape"); expect(!(await z.isVisible(CARD + " .popm")), "Escape closes it"); await shot(z, "9-cancelled"); await z.waitForTimeout(7500); expect(made("You write") === n0[1] && !noteDay("guest"), "the server stops too");
    await z.reload(); await z.waitForSelector(CARD); await z.waitForTimeout(1500); expect(made("You write") === n0[1] && !(await z.$(".vpage")), "it doesn't start again by itself"); step("Cancel while my notes are made keeps my words and stops everything");
    await act(z, CARD + " " + MAKE); await z.waitForSelector(CARD + " .vwrite", { timeout: 20000 }); await z.click(NO); const STUDYB = CARD + " [data-a=vStudy]"; await z.waitForSelector(STUDYB); expect(await z.isVisible(CARD + " .prefl .vnote"), "my reflection stays"); await z.waitForTimeout(4000); const n1 = count();
    await z.reload(); await z.waitForSelector(STUDYB); await z.waitForTimeout(1500); expect(String(count()) === String(n1) && !(await z.$(".vwrite")), "the Study Notes don't start again by themselves"); slow = 0;
    await z.click(STUDYB); await z.waitForSelector(CARD + " > .card > summary .vnew", { timeout: 20000 }); await z.click(CARD + " > .card > summary"); await z.waitForSelector(DONE); // after a reload the card is closed
    step("Cancel while the Study Notes are written keeps the reflection; I can ask for them later");
    heard = "So."; await z.click("#addRefl"); await record(z, 3300); await z.click(YES); await z.waitForFunction(() => document.querySelectorAll("#refl .rcard .study").length === 2 || document.querySelectorAll("#refl .rcard").length === 2 && !document.querySelector(".vpage,.vask"), null, { timeout: 20000 }); heard = ""; step("Yes goes on with the few words");
    expect(await noScroll(z), "no sideways scroll"); expect(!errors.length, "page errors: " + errors.join(" | ")); console.log("CANCEL E2E PASS");
  } else if (kind === "away") { // I leave the page while recording: nothing said is lost, and I'm told when the microphone was off
    const GO = "[data-a=vGoOn]", USE = "[data-a=vUse]", NO = "[data-a=vCancel]", DONE = CARD + " .study .principle", text = z => z.textContent("#vx");
    const left = z => z.evaluate(() => new Promise(ok => { const q = indexedDB.open("five-day-plan-rec", 1); q.onsuccess = () => { const c = q.result.transaction("chunks").objectStore("chunks").count(); c.onsuccess = () => { q.result.close(); ok(c.result); }; }; }));
    const empty = z => soon(async () => await left(z) === 0), clean = () => { db.set("five-day-plan:guest", plan()); for (const k of [...db.keys()]) if (k.startsWith("five-day-plan-use:")) db.delete(k); };
    const ready = async z => { await z.waitForFunction(() => /guest/i.test(document.getElementById("acct").textContent)); await z.waitForSelector(MIC); }, secs = () => audio.length * .75 / 4000; // 32 kbps
    // The page's own microphone, with a volume the test can turn to nothing, and a page that can be "behind another app".
    const mic = z => z.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => { const ac = new AudioContext(), o = ac.createOscillator(), g = ac.createGain(), d = ac.createMediaStreamDestination(); g.gain.value = .2; o.connect(g).connect(d); o.start(); window.mic = { gain: v => { g.gain.value = v; }, track: d.stream.getAudioTracks()[0] }; return d.stream; };
      let hid = false; Object.defineProperty(document, "hidden", { get: () => hid }); window.away = v => { hid = v; document.dispatchEvent(new Event("visibilitychange")); };
      const m = new WeakMap(); Object.defineProperty(MediaStreamTrack.prototype, "muted", { get() { return !!m.get(this); } }); window.mute = v => { m.set(mic.track, v); mic.track.dispatchEvent(new Event(v ? "mute" : "unmute")); };
    });
    clean(); let z = await open("guest"); await ready(z); await z.click(MIC); await z.waitForSelector(STOP); await z.waitForTimeout(4500);
    const two = await z.context().newPage(); await two.goto(base); await two.waitForSelector("#refl"); await two.waitForTimeout(900); expect(!(await two.$(GO)), "another tab doesn't offer a recording that is still running"); await two.close();
    await z.reload(); await z.waitForSelector(GO); expect(/0:0[4-9]/.test(await text(z)) && !(await z.$(MIC)) && sent === 0, "after a reload it is still here: " + await text(z)); expect(await noScroll(z), "no sideways scroll"); await shot(z, "10-back");
    await z.click(GO); await z.waitForSelector(STOP); expect(/0:0[4-9]/.test(await z.textContent("#vTime")), "the clock goes on"); await z.waitForTimeout(4000); slow = 1500; await z.click(STOP); await z.waitForSelector("#vx .vpage"); expect(await soon(() => sent === 1) && secs() > 7, "both parts are sent as one: " + secs());
    await z.reload(); await z.waitForSelector(USE); step("a reload while recording, and while my words are written down: the recording is still here"); slow = 0; await z.waitForFunction(() => /guest/i.test(document.getElementById("acct").textContent)); await z.click(USE); await z.waitForSelector(DONE, att); expect(secs() > 7 && await empty(z), "deleted from the device once the words are saved");
    await z.reload(); await z.waitForSelector(CARD); await z.waitForTimeout(900); expect(!(await z.$(GO)), "not offered again"); await z.context().close(); step("I go on with it as one recording, and then it is gone from the device");

    clean(); z = await open("guest"); await mic(z); await z.reload(); await ready(z); const n0 = sent; await z.click(MIC); await z.waitForSelector(STOP); await z.waitForTimeout(3500);
    await z.evaluate(() => mute(true)); await z.waitForTimeout(2500); expect(/paused|وقّف المايك/.test(await text(z)), "says that the microphone is off"); await z.evaluate(() => mute(false)); expect(/0:0[23]/.test(await z.textContent("#vx .vmsg")), "says how long it was off: " + await text(z)); await shot(z, "10-gap");
const gone = async () => { await z.evaluate(() => { away(true); mute(true); }); await z.waitForTimeout(3000); }, back = () => z.evaluate(() => away(false));
    await gone(); const was = await z.textContent("#vTime"); await back(); await z.waitForFunction(() => /0:0[3-6]/.test((document.querySelector("#vx .vmsg") || {}).textContent)); expect(await z.$(STOP) && !(await z.$(GO)) && sent === n0, "still off when I come back: it goes on by itself, from " + was + ": " + await text(z)); await shot(z, "10-again");
    await z.evaluate(() => { const real = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = async () => { navigator.mediaDevices.getUserMedia = real; throw new Error("no"); }; }); await gone(); await back(); await z.waitForSelector(GO); expect(sent === n0, "the phone refuses: it waits for me"); await shot(z, "10-cut");
    await z.click(NO); await z.waitForSelector(MIC); expect(await empty(z) && sent === n0, "Cancel deletes it from the device"); step("the phone turns the microphone off: I'm told, and nothing is lost");
    await z.click(MIC); await z.waitForSelector(STOP); await z.waitForTimeout(3600); await z.evaluate(() => mic.track.stop()); await z.waitForSelector(USE); await z.click(USE); await z.waitForSelector(DONE, att); step("the microphone ends by itself: I can make my notes from what was said");
    await z.click("#addRefl"); await z.click(MIC); await z.waitForSelector(STOP); await z.waitForTimeout(2500); expect(await left(z) > 0, "kept meanwhile"); await z.evaluate(() => document.getElementById("signout").click()); expect(await empty(z), "signing out deletes it"); await z.context().close(); step("signing out deletes the recording");

    // The Home Screen app on the iPhone: it stops where the phone takes the microphone, goes on when I'm back, and Safari is offered.
    clean(); z = await open("guest"); await z.addInitScript(() => { Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148" }); Object.defineProperty(navigator, "standalone", { get: () => true }); }); await mic(z); await z.reload(); await ready(z); await z.click(MIC); await z.waitForSelector(STOP);
    expect(/pauses|هيقف/.test(await text(z)) && (await z.getAttribute("[data-safari]", "href")).startsWith("x-safari-http"), "says so beforehand, and offers Safari"); expect(await noScroll(z), "no sideways scroll"); await shot(z, "10-home"); await z.waitForTimeout(3500);
    await z.evaluate(() => { away(true); mute(true); }); await z.waitForSelector(GO, { state: "attached" }); const at = await text(z); await z.waitForTimeout(4000); expect(!(await z.$(STOP)), "the microphone stays off while I'm away"); await z.evaluate(() => away(false)); await z.waitForSelector(STOP); await z.waitForTimeout(3000);
    const sec = t => +/0:(\d\d)/.exec(t)[1], clock = sec(await z.textContent("#vTime")) - sec(at); expect(clock >= 2 && clock <= 4 && /was off|كان مقفول/.test(await text(z)), "the time away isn't counted: " + at + " / " + await text(z)); const s0 = sent; await z.click(STOP); await z.waitForSelector(DONE, att); expect(sent === s0 + 1 && secs() > sec(at) + 1.5 && secs() < sec(at) + 6, "both parts are sent as one: " + secs()); step("Home Screen app: the recording goes on by itself when I come back");
    await z.goto(base + "?rec=mine#journal"); await z.waitForSelector("#jNew [data-a=vMic]"); expect(!/rec=/.test(z.url()) && !(await z.$(STOP)), "opened in Safari: a new entry is ready, and the microphone waits for my tap"); await z.context().close(); step("opened from the Home Screen app, Safari has a new entry ready");

    // Android: silence without a word from the browser.
    clean(); z = await open("guest"); await z.addInitScript(() => Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile" })); await mic(z); await z.reload(); await ready(z); await z.click(MIC); await z.waitForSelector(STOP); expect(/may turn|ممكن يقفل/.test(await text(z)), "Android: said beforehand"); await z.waitForTimeout(2000);
    await z.evaluate(() => { away(true); }); await z.waitForTimeout(6000); await z.evaluate(() => away(false)); await z.waitForTimeout(2500); expect(!/was off|كان مقفول/.test(await text(z)), "sound all the time: no warning");
    await z.evaluate(() => { away(true); mic.gain(0); }); await z.waitForTimeout(7000); await z.evaluate(() => { mic.gain(.2); away(false); }); await z.waitForFunction(() => /was off|كان مقفول/.test(document.getElementById("vx").textContent)); expect(/0:0[5-8]/.test(await z.textContent("#vx .vmsg")), "how long: " + await text(z)); await z.context().close(); step("Android: silence while I was away is noticed");
    expect(!errors.length, "page errors: " + errors.join(" | ")); console.log("AWAY E2E PASS");
  } else if (kind === "background") { // the phone drops the connection, the page is closed, there is no internet: the notes still come by themselves
    const made = w => asked.filter(b => b.messages[0].content.startsWith(w)).length, DONE = CARD + " .study .principle", api = "**/api/five-day-plan-voice*";
    const clean = () => { db.set("five-day-plan:guest", plan()); const s = sets.get("five-day-plan-notes:guest"); if (s) s.clear(); for (const k of [...db.keys()]) if (k.startsWith("five-day-plan-use:")) db.delete(k); };
    const start = async z => { await z.waitForSelector(MIC); await z.click("#todayNote"); await z.keyboard.type(SAID); await makeNotes(z); }, once = async (z, n0, m) => { await z.waitForSelector(DONE, { ...att, timeout: 40000 }); expect(!(await z.$(RETRY)) && made("You turn") === n0[0] + 1 && made("You write") === n0[1] + 1, m + ": " + [made("You turn") - n0[0], made("You write") - n0[1]]); await z.waitForTimeout(400); expect(!(await z.$("#refl :is(.vmsg:not(.wwb),.vpage)")), "nothing left to do"); };
    const count = () => [made("You turn"), made("You write")];
    clean(); let z = await open("guest"), n0 = count(), cut = 0; slow = 900;
    await z.route(api, async r => { if (r.request().method() !== "POST" || !r.request().postData().includes('"make"')) return r.continue(); cut++; r.fetch().catch(() => {}); await new Promise(ok => setTimeout(ok, 200)); r.abort("connectionreset"); });
    await start(z); await once(z, n0, "connection dropped: picked up, nothing made twice"); expect(cut === 1, "asked once: " + cut); await z.context().close(); step("a dropped connection: the page picks up the finished notes");

    clean(); z = await open("guest"); n0 = count(); await start(z); await z.waitForSelector(CARD + " .vpage"); await z.waitForTimeout(500); await z.route("**/away", r => r.fulfill({ contentType: "text/html", body: "away" })); await z.goto(base + "away"); await new Promise(ok => setTimeout(ok, 5000));
    expect(made("You write") === n0[1] + 1, "the server went on without the page"); await z.goto(base); await once(z, n0, "page closed: done when I come back"); await z.context().close(); slow = 0; step("the page closed halfway: the server finishes, and the notes are there on coming back");

    clean(); z = await open("guest"); n0 = count(); await z.waitForSelector(MIC); await z.waitForTimeout(500); await z.route("**/api/**", r => r.abort()); await start(z);
    await z.waitForFunction(() => /by itself|لوحد/.test((document.querySelector("#refl .rcard > .vx") || {}).textContent), null, { timeout: 25000 }); expect(!(await z.$(RETRY)) && !(await z.$(".vmsg.bad")) && made("You turn") === n0[0], "no internet: said calmly, no button"); await shot(z, "7-waiting");
    await z.unroute("**/api/**"); await z.evaluate(() => dispatchEvent(new Event("online"))); await once(z, n0, "back online: made at once"); step("no internet: it goes on by itself when it is back");

    // While it works: the parts being written, then the open reflection with the Study Notes being written, then a card that opens them.
    await z.context().close(); clean(); z = await open("guest"); n0 = count(); slow = 1500; await start(z); await z.waitForSelector(CARD + " .vpage"); expect((await z.$$(".vpage span")).length === 4, "the parts being written"); expect(await z.$eval(CARD + " .vpage", e => e.previousElementSibling.matches(".vtop") && !!e.previousElementSibling.textContent.trim()), "what is going on is said above the lines being written"); await shot(z, "8-making");
    await z.waitForSelector(CARD + " .vwrite .vpage", { timeout: 20000 }); expect(await z.isVisible(CARD + " .prefl .vnote") && await z.isVisible(CARD + " .vtop"), "I can read my reflection meanwhile"); await z.waitForTimeout(400);
    await z.evaluate(c => scrollBy(0, document.querySelector(c + " .prefl").getBoundingClientRect().top - 420), CARD); await z.waitForTimeout(500); const y0 = await z.$eval(CARD + " .prefl", e => e.getBoundingClientRect().top); expect(!(await z.$(".pstudy")), "measured before the Study Notes are there"); await z.waitForSelector(".pstudy.vnew", { timeout: 20000 }); await z.waitForTimeout(500); /* the card rises into place first */ slow = 0; const y1 = await z.$eval(CARD + " .prefl", e => e.getBoundingClientRect().top); expect(Math.abs(y1 - y0) < 3, "my place doesn't jump: " + y0 + " → " + y1); await shot(z, "8-ready");
    expect(/Ready|جاهزة/.test(await z.textContent(".pstudy.vnew > summary")) && !(await z.$("#refl .rcard > .vx > *")), "the section itself is highlighted, no box under the card"); await z.reload(); await z.waitForSelector(CARD + " .vnew"); await z.click(CARD + " > .card > summary");
    expect(await z.isVisible(DONE) && !(await z.$(".vnew,.vtag")), "the card opens straight on the Study Notes, and the highlight is gone"); await once(z, n0, "once"); await z.reload(); await z.waitForSelector(CARD); expect(!(await z.$(".vnew")), "and it stays away"); step("while it works: the page writes itself, my reflection to read, then the Study Notes highlighted until I open them");

    // A note left without Study Notes (from before this) gets them by itself.
    const id = noteDay("guest")[1].sn, key = [...db.keys()].find(k => k.startsWith("five-day-plan-note:guest") && k.endsWith(id)), old = JSON.parse(db.get(key)); old.study = null; await z.context().close(); db.set(key, JSON.stringify(old));
    z = await open("guest"); await z.waitForFunction(() => /Study Notes/.test((document.querySelector("#refl .ch .small") || {}).textContent), null, { timeout: 20000 }); expect(made("You turn") === n0[0] + 1 && made("You write") === n0[1] + 2, "only the missing part is made"); for (let t = 0; t < 40 && ![...db.keys()].some(k => k.startsWith("five-day-plan-note:guest") && k.endsWith(noteDay("guest")[1].sn)); t++) await z.waitForTimeout(150); /* the day is synced a moment after the note */ await z.context().close();
    // The same, when the words were changed and making them again had failed: both parts are made.
    const k2 = [...db.keys()].find(k => k.startsWith("five-day-plan-note:guest") && k.endsWith(noteDay("guest")[1].sn)), o2 = JSON.parse(db.get(k2)), n2 = count(); o2.study = null; o2.src = "old"; db.set(k2, JSON.stringify(o2));
    z = await open("guest"); await z.waitForFunction(() => /Study Notes/.test((document.querySelector("#refl .ch .small") || {}).textContent), null, { timeout: 20000 }); expect(made("You turn") === n2[0] + 1 && made("You write") === n2[1] + 1, "both parts made again"); await z.context().close(); step("a reflection left without Study Notes gets them by itself");
    expect(!errors.length, "page errors: " + errors.join(" | ")); console.log("BACKGROUND E2E PASS");
  } else {
  const g = await open("guest"); await g.waitForFunction(() => /guest/i.test(document.getElementById("acct").textContent)); await g.waitForSelector(MIC);
  expect(!(await g.$(".vai")) && (await g.textContent("#vx .vmsg")).trim() === "", "no grey text under the box"); await g.click("#acct"); expect(await g.isVisible("#privL") && /^\/privacy\//.test(await g.getAttribute("#privL", "href")), "Privacy is in the menu"); await g.keyboard.press("Escape"); await g.click("#todayNote"); await g.keyboard.type(SAID); await makeNotes(g); await g.waitForSelector(CARD + " .study .principle", att);
  expect((await g.textContent(CARD)).includes(ANYONE), "neutral wording for others"); step("anyone signed in: notes in wording that fits everyone");
  db.set(`five-day-plan-use:${new Date().toISOString().slice(0, 10)}:shape:guest`, "6"); await act(g, CARD + " [data-edit]"); await viaEditor(g); await g.keyboard.press("End"); await g.keyboard.type(" more"); await makeNotes(g); await g.waitForFunction(() => /limit|لحد/.test((document.querySelector("#refl .vmsg") || {}).textContent));
  expect(!(await g.$(RETRY)) && await g.$(CARD + " [data-edit]") !== undefined && await g.$(CARD + " .study"), "the daily limit is explained and nothing is lost"); step("the daily limit is explained; words and old notes stay");
  { // signed out: the box is there, and making notes asks for sign-in first
    const c = await browser.newContext(); c.setDefaultTimeout(9000); await c.route("https://accounts.google.com/gsi/client", r => r.abort()); const s = await c.newPage(); await s.addInitScript(pl => localStorage.setItem("five-day-plan-v1", pl), plan()); await s.goto(base);
    await s.waitForSelector(MIC); await s.click(MIC); expect(await s.isVisible("#gate"), "asks to sign in"); await c.close(); step("signed out: Record asks to sign in first");
  }

  const p = await open("kamel", ar);
  await p.waitForSelector(MIC); expect(await p.isVisible("#todayNote"), "the box is open on the day"); expect(!(await p.$(MAKE)), "nothing to make yet"); await shot(p, "1-empty");
  // Half-read days keep their tick when a reflection is written.
  await p.click("#today .chr[data-part=o]");
  await p.click("#todayNote"); await p.keyboard.type(SAID); await p.waitForSelector(DONEB + ".solid"); await shot(p, "1b-written");
  { const s = await p.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), B = r(".redit"), w = r("#todayNote"), m = r("#vx [data-a=vMic]"), d = r("#vx [data-a=vDone]"), f = r(".rt"); return { inside: [m, d, f].every(x => x.left >= B.left && x.right <= B.right && x.bottom <= B.bottom && x.top >= w.bottom), row: Math.abs(m.top - d.top) < 2 && Math.abs(f.top - d.top) < 6, end: document.documentElement.lang === "ar" ? d.right <= m.left && m.right <= f.left : f.right <= m.left && m.right <= d.left }; });
    expect(s.inside && s.row && s.end, "formatting, Record and Done in one row inside the box: " + JSON.stringify(s));
    const H = () => p.evaluate(() => { const e = document.getElementById("todayNote"); return [e.clientHeight, e.scrollHeight - e.scrollTop - e.clientHeight, e.scrollHeight]; }), h0 = await H(); for (let k = 0; k < 14; k++) await p.keyboard.press("Enter"); await p.keyboard.type("."); const h1 = await H(); await shot(p, "1c-long");
    expect(h1[0] > h0[0] && h1[0] <= 250 && h1[2] > h1[0] && h1[1] < 3, "it grows, then scrolls with the last line in view: " + [h0, h1]); for (let k = 0; k < 15; k++) await p.keyboard.press("Backspace"); step("the writing box: one row of buttons inside, grows then scrolls"); }
  // The AI fails, more than once: it is tried again by itself, and nothing asks for a tap.
  failShape = 2; failStudy = 3; await makeNotes(p); await p.waitForSelector(CARD + " .prefl .vnote", { timeout: 20000 });
  expect(!(await p.$("#todayNote")) && await p.isVisible(CARD) && await p.isVisible(CARD + " .vpage") && !(await p.$(RETRY)), "the reflection is a note, not a box, while its Study Notes are made");
  expect((await p.textContent(CARD + " .ch b")) === REFL.title && !(await p.$(CARD + " .study")), "the reflection shows and is saved before the Study Notes"); 
  const first = noteDay("kamel"); expect(first && first[1].o === true && first[1].note.includes(SAID.slice(0, 10)), "saved with the day, half tick kept: " + JSON.stringify(first));
  await p.waitForSelector(CARD + " .study .principle", { ...att, timeout: 40000 }); expect(!failShape && !failStudy, "every failure happened"); expect(vnAdded().length && !(await p.$(CARD + " .prefl .vfoot")), "no list of words under my reflection"); const t1 = await p.textContent(CARD);
  expect(t1.includes(STUDY.principle) && t1.includes(STUDY.sections[0].balance) && await p.$(CARD + " [data-goday='0']"), "Study Notes with the balancing fact and the link to Day 1");
  expect(asked.some(b => b.messages[1].content.includes("God spoke into the dark")), "other days' reflections were given as a second source");
  expect(await soon(() => sets.get("five-day-plan-notes:kamel").size === 1), "the replaced copy was deleted"); expect(!(await p.$(MAKE)), "nothing more to do");
  expect(await noScroll(p), "no sideways scroll"); await shot(p, "2-notes"); step("typed: reflection, then Study Notes, saved with the day; failed steps go on by themselves");

  const day = +first[0];
  { // every part opens and closes by itself, and stays that way when the page redraws
    const pts = () => p.$$eval("#refl .pstudy .pt", e => e.map(d => d.open)), open = c => p.$eval("#refl " + c, d => d.open);
    expect(await open(".prefl") && !(await open(".pstudy")) && !(await open(".vraw")), "my reflection open, the rest closed");
    const copy = async what => { await p.click("#refl .cpy"); await p.click(`#askSheet[open] [data-cp=${what}]`); await p.waitForSelector("#askSheet[open]", { state: "detached" }); return p.evaluate(() => navigator.clipboard.readText()); }, clean = t => !/\*\*|###|^- |[\u2066\u2069]/m.test(t);
    await p.click("#refl .cpy"); await p.waitForSelector("#askSheet[open]"); expect((await p.$$eval("#askSheet [data-cp]", e => e.map(b => b.dataset.cp).join())) === "study,refl,raw,all" && await noScroll(p), "the copy icon asks what"); await shot(p, "2-copy"); await p.keyboard.press("Escape");
    const cs = await copy("study"), cr = await copy("refl"), cw = await copy("raw"), got = await copy("all"), mine = t => REFL.saw.concat(REFL.me).every(x => t.includes("• " + x));
    expect(cs.startsWith("Study Notes") && cs.includes(STUDY.principle) && !cs.includes(REFL.saw[0]) && clean(cs), "only the Study Notes: " + cs); expect(cr.startsWith(REFL.title) && mine(cr) && !cr.includes(STUDY.principle) && !/• .+\n[^•\n]/.test(cr) && clean(cr), "only my reflections: " + cr);
    expect(cw.includes(SAID.slice(0, 10)) && !cw.includes(STUDY.principle), "only my own words: " + cw); expect(got.startsWith("Study Notes") && got.includes(STUDY.principle) && mine(got) && got.includes(cw) && clean(got), "all of them: " + got);
    expect(await open(".card") && await p.isVisible("#refl .cpy.ok [role=status]"), "copying says so and leaves the card open");
    await p.click("#refl .pstudy > summary"); expect(await p.isVisible("#refl .principle") && (await pts()).every(x => !x) && !(await p.$("#refl .prefl")) && !(await p.$("#refl .vnew, #refl .vtag")), "the card becomes the Study Notes: the principle, points closed, my reflections one line at the end"); expect(!(await p.$("#refl .study > h3")), "one title"); await shot(p, "2b-study");
    await p.click("#refl [data-torefl]"); await p.waitForSelector("#reader[open] .prefl .vnote"); expect(await p.isVisible("#journal") && (await p.textContent("#reader .prefl")).includes(REFL.me[0]), "My reflections opens this reflection in the Journal"); await p.waitForTimeout(300); await shot(p, "2b-torefl"); await p.click("#rX"); await p.click('#tabbar [data-v="today"]'); await p.waitForSelector("#refl .principle");
    await p.click("#refl .pstudy .pt > summary"); expect((await pts()).filter(Boolean).length === 1, "one point opens by itself"); await p.click("#today .chr[data-part=o]"); await p.waitForTimeout(200);
    expect(await p.isVisible("#refl .principle") && (await pts()).filter(Boolean).length === 1, "still open after a redraw"); await p.click("#today .chr[data-part=o]");
    await p.click("#refl .pstudy [data-all]"); expect((await pts()).every(Boolean), "all points open"); await shot(p, "2c-open"); await p.click("#refl .pstudy [data-all]"); expect((await pts()).every(x => !x), "all points close");
    await p.click("#refl .card > summary"); expect(!(await p.isVisible("#refl .pstudy")) && await p.isVisible(CARD + " .ch b"), "the note closes to its title"); expect(!(await p.isVisible("#refl .cpy")), "a closed note has no copy icon"); await shot(p, "2d-closed"); await p.click("#refl .card > summary"); step("note, My reflection, Study Notes and every point open and close, and stay so");
  }
  { // text size: bigger and smaller, on the box and the notes, remembered
    const size = () => p.$eval("#refl .pstudy .vnote", e => parseFloat(getComputedStyle(e).fontSize)), s0 = await size();
    await p.click('#refl [data-sz="1"]'); const s1 = await size(); await p.click('#refl [data-sz="-1"]'); await p.click('#refl [data-sz="-1"]'); const s2 = await size(); expect(s1 > s0 && s2 < s0, `sizes ${s0} ${s1} ${s2}`);
    for (let k = 0; k < 3; k++) await p.click('#refl [data-sz="-1"]'); expect(await p.isDisabled('#refl [data-sz="-1"]') && await size() > 9.5 && await size() < 11 && await p.evaluate(() => localStorage.getItem("five-day-plan-size")) === "-2", "two smaller steps; the sizes saved before keep their numbers");
    for (let k = 0; k < 7; k++) await p.click('#refl [data-sz="1"]'); expect(await noScroll(p) && await p.isDisabled('#refl [data-sz="1"]'), "largest text still fits the screen"); await shot(p, "2e-biggest");
  }
  { // translation: made once, saved with the note, and the original is one tap away
    const n0 = asked.length, was = await p.textContent("#refl .pstudy"); await act(p, "#refl [data-tr]"); await p.waitForFunction(w => document.querySelector("#refl .pstudy").textContent !== w, was);
    const now = await p.textContent(CARD); expect(/English line|سطر بالعربي/.test(now) && await p.$eval("#refl .pstudy .vnote", e => e.lang) === (ar ? "en" : "ar"), "shown in the other language"); expect(asked.length === n0 + 1, "one request"); await shot(p, "2f-translated");
    await act(p, "#refl [data-tr]"); expect((await p.textContent("#refl .pstudy")) === was, "the original is back"); await act(p, "#refl [data-tr]"); expect(asked.length === n0 + 1 && (await p.textContent("#refl .pstudy")) !== was, "the translation is kept, not made again"); await act(p, "#refl [data-tr]"); step("translate, view original, view translation");
  }
  await p.reload(); await p.waitForSelector(CARD); expect(!(await p.$("#todayNote")) && !(await p.$(CARD + " .prefl")), "after reloading: a closed note, no box");
  expect(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--rs").trim()) === "1.5", "text size remembered"); for (let k = 0; k < 3; k++) await p.click('#refl [data-sz="-1"]');
  await p.click("#refl .card > summary"); expect((await p.textContent(CARD)).includes(STUDY.principle), "opening it brings everything"); step("after reloading it is one closed note; text size is remembered");
  { // a second reflection on the same day
    await p.click("#addRefl"); await p.waitForSelector("#todayNote"); expect((await p.textContent("#todayNote")) === "" && (await p.$$(CARD)).length === 1, "an empty box under the first note"); const w2 = ar ? "ربنا بيسمع الصلاة في كل وقت." : "God hears prayer, also in the night.";
    await p.keyboard.type(w2); await p.waitForTimeout(200); await shot(p, "2g-second"); await makeNotes(p); await p.waitForFunction(() => document.querySelectorAll("#refl .rcard .study").length === 2); await p.waitForTimeout(200);
    const d = saved("kamel").days[day]; expect(d.more && d.more[1].sn && d.more[1].note.includes(w2) && d.sn && d.note.includes(SAID.slice(0, 10)) && d.o, "both saved with the day: " + JSON.stringify(d)); step("a second reflection the same day gets its own note and Study Notes");
    { const c2 = `#refl .rcard[data-k="${day}.1"]`; await p.waitForSelector(c2 + " .pstudy.vnew", att); await p.click(c2 + (await p.isVisible(c2 + " .pstudy") ? " .pstudy > summary" : " .card > summary")); expect(!(await p.$(c2 + " .vnew")) && !(await p.$(c2 + " .vtag")), "opening its Study Notes ends the highlight"); await p.reload(); await p.waitForSelector(c2); expect(!(await p.$(c2 + " .vnew")), "also after reloading"); await p.click(c2 + " .card > summary"); }
    // An old page that knows one reflection a day can't wipe the second.
    const oldPage = saved("kamel"); Object.values(oldPage.days).forEach(x => { delete x.more; x.t = Date.now(); });
    await p.evaluate(([b, k]) => fetch("/api/five-day-plan", { method: "PUT", headers: { Authorization: "Bearer " + k, "Content-Type": "application/json" }, body: JSON.stringify(b) }), [oldPage, TOKENS.kamel]); expect(saved("kamel").days[day].more, "kept when an old page syncs"); step("a page opened before this update can't lose it");
    await act(p, `#refl .rcard[data-k="${day}.1"] [data-rm]`); await act(p, `#refl .rcard[data-k="${day}.1"] [data-rm]`); expect(await soon(async () => !saved("kamel").days[day].more && saved("kamel").days[day].sn && (await p.$$(CARD)).length === 1), "removed alone"); step("removing it (two taps) leaves the first");
  }
  await p.click(`#today .sd[data-j="${day - 1}"]`); await p.waitForFunction(d => +document.getElementById("refl").dataset.day === d, day - 1);
  await p.click(MIC); await p.waitForSelector(STOP); await p.waitForTimeout(3300); await shot(p, "3-recording");
  await p.click(STOP); await p.waitForSelector(CARD + " .study", { ...att, timeout: 15000 });
  expect((await p.textContent(CARD + " .vraw")).includes(SAID.slice(0, 10)), "the words are kept"); step("spoken on another day: stopping starts everything by itself; the raw words are kept");
  await p.click(`#today .sd[data-j="${day - 2}"]`); await p.waitForFunction(d => +document.getElementById("refl").dataset.day === d, day - 2);
  await p.click(MIC); await p.waitForSelector(STOP); await p.waitForTimeout(3300); await p.click(`#today .sd[data-j="${day}"]`);
  await p.waitForFunction(() => !document.querySelector("[data-a=vStop]")); for (let k = 0; k < 40 && !(saved("kamel").days[day - 2] || {}).sn; k++) await p.waitForTimeout(150);
  expect(saved("kamel").days[day - 2].sn && +(await p.getAttribute("#refl", "data-day")) === day, "leaving the day finishes its recording for that day"); step("leaving the day while recording keeps the words with the right day");

  if (!(await p.$(CARD + " [data-edit]"))) await p.click("#refl .card > summary"); await act(p, CARD + " [data-edit]"); await viaEditor(p); await p.waitForSelector("#todayNote"); await p.keyboard.press("Control+End"); await p.keyboard.type(" more"); await p.waitForSelector(DONEB + ".solid"); await shot(p, "3b-edit");
  await p.click("[data-a=vDone]"); await p.waitForSelector(YESMAKE); await p.mouse.click(20, 20); await p.waitForSelector(CARD + " .study", att); expect(await p.locator(CARD + " " + MAKE).count() === 1, "old notes stay, with the offer to make them again"); step("Edit reopens the box; changed words offer to make the notes again");
  { const id = saved("kamel").days[day].sn; await act(p, CARD + " " + MAKE); for (let k = 0; k < 40 && (saved("kamel").days[day].sn === id || !(await p.$(CARD + " .study"))); k++) await p.waitForTimeout(150); expect(saved("kamel").days[day].sn !== id && !(await p.$(CARD + " " + MAKE)), "made again"); step("making the notes again replaces them"); }
  await p.waitForTimeout(500);

  const q = await open("kamel"); await q.waitForSelector(CARD); await q.click('#tabbar [data-v="journal"]'); await q.click('#jFold [data-fd="bible"]'); await q.waitForSelector("#journal .rcard"); expect(!(await q.$("#journal .principle")), "journal notes start closed"); await shot(q, "4-journal");
  await q.click("#journal .card > summary"); await q.waitForSelector("#journal .pstudy .vnote"); expect(!(await q.evaluate(() => document.getElementById("reader").open)), "opening a note stays in the list"); expect(await q.isVisible("#journal .principle") && await q.isVisible("#journal [data-torefl]"), "it opens on its Study Notes");
  await q.click('#jSz [data-sz="1"]'); expect(await noScroll(q), "journal: no sideways scroll"); await shot(q, "4b-journal-open"); await q.click('#jSz [data-sz="-1"]');
  await q.fill("#jq", ar ? "يعقوب" : "James"); await q.waitForTimeout(200); expect((await q.$$("#journal .ent")).length === 3, "search reaches the notes"); await q.fill("#jq", "");
  await q.click("#journal .eh"); await q.waitForSelector("#reader .study"); const order = await q.$$eval("#reader .part", e => e.map(x => x.className.split(" ").pop())); expect(order.join() === "pstudy,prefl" && await q.$eval("#reader .prefl > .fb", e => e.lastElementChild.matches(".vraw:not([open])")), "reflection with the own words closed at its foot, after the Study Notes: " + order);
  { const was = await q.textContent("#reader .prefl"); await act(q, "#reader [data-tr]"); await q.waitForFunction(w => document.querySelector("#reader .prefl").textContent !== w, was); await act(q, "#reader [data-tr]"); expect((await q.textContent("#reader .prefl")) === was, "original back in the reader"); }
  await q.waitForTimeout(500); await q.screenshot({ path: path.join(shots, `${kind}-5-reader.png`) }); await q.click("#rX");
  { // Day 1 has only typed words: its translation is kept on this device
    const c0 = '#journal .rcard[data-k="0"]'; await q.click(c0 + " summary"); await act(q, c0 + " [data-tr]"); const sideways = ar ? "سطر بالعربي" : "سطر بالعربي"; await q.waitForFunction(([c]) => !document.querySelector(c + " .rtext").textContent.includes("God spoke"), [c0]).catch(() => {}); await q.waitForTimeout(200);
    if (!ar) { expect((await q.textContent(c0 + " .rtext")).includes(sideways), "words without notes are translated too"); await act(q, c0 + " [data-tr]"); expect((await q.textContent(c0 + " .rtext")).includes("God spoke"), "and back"); }
    else await act(q, c0 + " [data-tr]"); // it was already in Arabic by itself, so the first tap showed the original
  }
  await q.click("#expBtn"); await q.click('[data-x="txt"]'); const [dl] = await Promise.all([q.waitForEvent("download"), q.click("#exGo")]); const md = fs.readFileSync(await dl.path(), "utf8");
  expect(md.includes(STUDY.principle) && md.includes(REFL.saw[0]) && md.includes("James") !== ar, "text export has all three parts");
  await q.click("#expBtn"); await q.click('[data-x="pdf"]'); const [w] = await Promise.all([q.waitForEvent("popup"), q.click("#exGo")]); await w.waitForSelector(".study"); expect((await w.textContent("body")).includes(STUDY.question), "booklet has the notes"); await w.close();
  step("another device: Journal, search, reader, translation and both exports have the notes");
  { // reflections follow the page's language by themselves; each is translated once, for every device
    const tr = () => asked.filter(b => b.messages[0].content.startsWith("You translate")).length, other = ar ? /English line/ : /سطر بالعربي/, dn = Object.entries(saved("kamel").days).filter(([, d]) => d.sn).length;
    const titles = pg => pg.$$eval("#journal .rcard .ch b", e => e.map(x => x.textContent)), all = pg => pg.waitForFunction(([src, n]) => [...document.querySelectorAll("#journal .rcard .ch b")].filter(x => new RegExp(src).test(x.textContent)).length >= n, [other.source, dn], { timeout: 20000 });
    const before = await titles(q); await q.click("#lang"); await all(q); await q.waitForTimeout(800); const n0 = tr();
    await q.waitForTimeout(1200); expect(tr() === n0, "nothing is translated twice"); await shot(q, "6-other-language");
    await q.click("#lang"); await q.waitForTimeout(300); expect((await titles(q)).join() === before.join(), "back in the first language, the originals"); await q.click("#lang"); await q.waitForTimeout(900); expect(tr() === n0, "kept, not made again");
    const z = await open("kamel"); await z.waitForSelector(CARD); const day1 = ar ? 1 : 0; await z.waitForTimeout(1500); const n1 = tr(); await z.click("#lang"); await z.click('#tabbar [data-v="journal"]'); await z.click('#jFold [data-fd="bible"]'); await all(z); await z.waitForTimeout(900); expect(tr() - n1 <= 1 - day1, "a new device uses the saved translations: " + (tr() - n1)); await z.context().close();
    step("the page's language decides: every reflection changes with it, translated once and kept");
  }
  { // Arabic Study Notes from before the Egyptian step are put right once, by themselves, and saved for every device
    const id = noteDay("kamel")[1].sn, key = [...db.keys()].find(k => k.startsWith("five-day-plan-note:kamel") && k.endsWith(id)), old = JSON.parse(db.get(key)), a = old.lang === "ar" ? old : old.tr, says = () => asked.filter(b => b.messages[0].content.startsWith("You are an Egyptian")).length;
    delete a.study.eg; a.study.title = "دعوة لأكون مثله"; db.set(key, JSON.stringify(old)); const n0 = says(), own = JSON.stringify([a.title, a.saw, a.me]);
    const now = () => { const x = JSON.parse(db.get([...db.keys()].find(k => k.startsWith("five-day-plan-note:kamel") && k.endsWith(noteDay("kamel")[1].sn)))); return x.lang === "ar" ? x : x.tr; };
    const z = await open("kamel"); await z.waitForSelector(CARD); for (let t = 0; t < 40 && !now().study.eg; t++) await z.waitForTimeout(250); await z.waitForTimeout(800);
    expect(now().study.title === "دعوة عشان أكون زيه" && JSON.stringify([now().title, now().saw, now().me]) === own && says() === n0 + 1, "an old note is put into simple Egyptian: " + now().study.title + " " + (says() - n0)); await z.reload(); await z.waitForSelector(CARD); await z.waitForTimeout(1500); expect(says() === n0 + 1, "only once"); await z.context().close();
    step("older Arabic Study Notes become simple Egyptian by themselves, once");
    // "I need God's help to live this out" from before it listed everything: made again once, in both languages.
    const rec = () => JSON.parse(db.get([...db.keys()].find(k => k.startsWith("five-day-plan-note:kamel") && k.endsWith(noteDay("kamel")[1].sn)))), lists = () => asked.filter(b => b.messages[0].content.startsWith("You list")).length, l0 = lists();
    const was = rec(); delete was.study.lv; was.study.live = []; db.set([...db.keys()].find(k => k.startsWith("five-day-plan-note:kamel") && k.endsWith(noteDay("kamel")[1].sn)), JSON.stringify(was));
    const y = await open("kamel"); await y.waitForSelector(CARD); expect(await soon(() => rec().study.lv === 1), "made again"); const nw = rec();
    expect(nw.study.live[0].word === REFL.title && nw.study.live[0].text === REFL.me[0] && (!nw.tr || nw.tr.study.live.length === 1 && nw.tr.study.live[0].text !== REFL.me[0]), "listed, and translated: " + JSON.stringify([nw.study.live, nw.tr && nw.tr.study.live])); await y.reload(); await y.waitForSelector(CARD); await y.waitForTimeout(1500); expect(lists() === l0 + 1, "only once"); await y.context().close();
    step("an older God's help part is made again by itself, once");
  }

  { // a reflection from before: similar points go together, each with what it means for me, and it gets a clear title, once
    const id = noteDay("kamel")[1].sn, key = [...db.keys()].find(k => k.startsWith("five-day-plan-note:kamel") && k.endsWith(id)), old = JSON.parse(db.get(key)), sorts = () => asked.filter(b => b.messages[0].content.startsWith("You sort")).length;
    expect(old.groups, "a new reflection is grouped from the start"); delete old.groups; old.saw.push(old.saw[0]); old.verses.push(null); old.me.push(old.me[0]); if (old.tr) { old.tr.saw.push(old.tr.saw[0]); old.tr.me.push(old.tr.me[0]); } db.set(key, JSON.stringify(old));
    sortTitle = old.lang === "ar" ? "ربنا صاحي وأنا نايم" : "God stays awake"; const n0 = sorts(), now = () => JSON.parse(db.get([...db.keys()].find(k => k.startsWith("five-day-plan-note:kamel") && k.endsWith(noteDay("kamel")[1].sn))));
    const z = await open("kamel"); await z.waitForSelector(CARD); for (let t = 0; t < 40 && !now().groups; t++) await z.waitForTimeout(250); await z.waitForTimeout(800); const n = now();
    expect(n.title === sortTitle && n.groups.length === 2 && JSON.stringify([n.saw, n.me]) === JSON.stringify([old.saw, old.me]) && sorts() === n0 + 1, "grouped once, words kept: " + n.title + " " + (sorts() - n0)); expect(!old.tr || n.tr.title !== old.tr.title || /1$/.test(n.tr.title), "the translation gets the new title");
    await z.click('#tabbar [data-v="journal"]'); await z.click('#jFold [data-fd="bible"]'); const lc = z.locator("#journal .rcard", { hasText: sortTitle }).first(); await lc.waitFor(); await lc.locator("summary").first().click(); await lc.locator("[data-torefl]").click(); const card = z.locator("#reader .rone", { hasText: sortTitle }).first(); await card.locator(".idea").first().waitFor(att);
    const order = await card.locator(".vnote:not(.study) .idea").evaluateAll(e => e.map(x => [x.open, x.querySelectorAll("h5").length, x.querySelectorAll(".fb > .forme").length].join())); expect(order.join("|") === "false,1,1|false,1,1", "each idea is one closed line, with its own part inside: " + order.join("|"));
    await card.locator(".idea > summary").first().click(); expect(await card.locator(".idea .forme").first().isVisible() && !(await card.locator(".idea .forme").nth(1).isVisible()), "a point opens by itself"); await card.locator(".prefl .vall").click(); expect(await card.locator(".idea .forme").nth(1).isVisible(), "all points open together");
    await z.reload(); await z.waitForSelector(CARD, att); await z.waitForTimeout(1500); expect(sorts() === n0 + 1, "only once"); await z.context().close(); sortTitle = ""; step("older reflections: similar points together with what they mean for me, and a clear title, once");
  }

  { // topics: made by themselves, once; the thread joins them in Bible order; I can take one away and write my own
    const files = () => asked.filter(b => b.messages[0].content.startsWith("You file")).length, notes = () => Object.values(saved("kamel").days).filter(d => d.sn).map(d => JSON.parse(db.get([...db.keys()].find(k => k.startsWith("five-day-plan-note:kamel") && k.endsWith(d.sn))))), T = (en, a) => ar ? a : en;
    const z = await open("kamel"); await z.waitForSelector(CARD, att); for (let t = 0; t < 60 && !notes().every(n => n.tags); t++) await z.waitForTimeout(250);
    expect(notes().every(n => n.tags && n.tags.join() === "peace,trust"), "every reflection has its topics: " + JSON.stringify(notes().map(n => n.tags))); await z.waitForTimeout(500);
    const n0 = files(), len = notes().length; await z.click('#tabbar [data-v="journal"]'); await z.click('#jFold [data-fd="bible"]'); await z.click('[data-jtop="1"]');
    expect((await z.$$(".thr li")).length === len && !(await z.isVisible("#jFind")) && (await z.textContent(".thh")) === T("Trust", "الثقة في ربنا"), "the thread of the most used topic"); await z.waitForTimeout(900); await shot(z, "9-thread");
    await z.click("[data-jt2=peace]"); expect((await z.textContent(".thh")) === T("Peace", "السلام"), "a topic found together with it"); expect(await noScroll(z), "topics: no sideways scroll");
    await z.click(".thr button"); await z.waitForSelector("#reader .tags"); expect(await z.isDisabled("#rPrev") && !(await z.isDisabled("#rNext")), "the reader walks along the thread"); await z.click("#reader .tge"); await shot(z, "9b-edit");
    await z.click("#reader [data-tgx=trust]"); await z.fill("#reader .tgi", T("My home", "بيتي")); await z.keyboard.press("Enter"); await z.fill("#reader .tgi", T("pray", "صلاة")); await z.waitForTimeout(100); await z.keyboard.press("Enter"); await z.click("#reader .tge");
    const own = "~" + T("My home", "بيتي"), done = n => n.tags.join() === "peace," + own + ",prayer" && n.mine; for (let t = 0; t < 40 && !notes().some(done); t++) await z.waitForTimeout(150);
    expect(notes().filter(done).length === 1, "my changes are saved: " + JSON.stringify(notes().map(n => n.tags)));
    await z.click(`#reader [data-tg="${own}"]`); expect(!(await z.evaluate(() => document.getElementById("reader").open)) && (await z.textContent(".thh")) === own.slice(1) && (await z.$$(".thr li")).length === 1, "a topic opens its thread");
    await z.click('[data-jtop=""]'); expect(await z.isVisible("#journal .ent") && await z.isVisible("#jFind"), "back to the list");
    await z.reload(); await z.waitForSelector("#journal .jc"); await z.waitForTimeout(1500); expect(files() === n0 && sets.get("five-day-plan-notes:kamel").size === len, "never made twice, and no copy left behind"); await z.context().close(); step("topics: by themselves, the thread, my own changes, once");
  }

  await p.click("#planBtn"); await p.click("#shReset"); await p.click("#shReset"); await p.waitForTimeout(600);
  expect(![...db.keys()].some(k => k.startsWith("five-day-plan-note:kamel")), "start over deletes the notes"); step("start over deletes the notes everywhere");
  expect(!errors.length, "page errors: " + errors.join(" | ")); console.log(kind, "VOICE E2E PASS");
  }
} catch (e) { console.error(e.stack.slice(0, 900), errors); process.exitCode = 1; }
finally { await browser.close(); server.close(); }
