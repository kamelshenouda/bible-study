// Browser test of the Study Notes' section from Wiersbe's commentary: by itself for new notes, by a button for older ones, and nothing
// at all when he doesn't speak of my points. Real page + real API handlers; Google, Redis, the AI and the pages are made up.
// Run: build as for the other five-day-plan tests, then
//      NODE_PATH=$(npm root -g) node tests/five-day-plan-wiersbe.e2e.mjs [screenshotDir or -] [phone|phone-ar|desktop|desktop-ar]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
import { seal } from "../api/_wiersbe.js";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright"), KEY = "k".repeat(40);
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t" });
const env = { REFLECTION_EMAILS: "kamel@example.com", WIERSBE_KEY: KEY }, api = async n => (await import(`../api/${n}.js`)).makeHandler;
const F = require("../books/five-day-plan/src/fiveday.cjs"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), OUT = path.join(ROOT, "dist/five-day-plan"), shots = process.argv[2] === "-" ? "" : process.argv[2], only = process.argv[3];
if (shots) fs.mkdirSync(shots, { recursive: true });
const TEXT = "The gate opened by itself, yet the man had to walk through it. Doors move at a word, but feet must still be lifted. The king was proud and the crowd was loud.";
const PAGES = { "ACT.12": seal({ s: [{ t: "A", h: "God Opens Gates", ref: "12:5–17", text: TEXT }, { t: "A", h: "God Opens Gates", ref: "12:5–17", text: TEXT.split("lifted. ")[1] }] }, "ACT.12", KEY) };
const T = { en: { note: "Peter was asleep in the prison. I need that peace.", heads: ["God opens the gate and Peter walks", "I sleep because God is awake"], say: "Wiersbe says God moves the door and leaves the walking to me.", mean: "", word: "The proud king", plus: "Wiersbe points at the king's pride." },
  ar: { note: "بطرس كان نايم في السجن. أنا محتاج السلام ده.", heads: ["ربنا بيفتح الباب وبطرس يمشي", "أنام عشان ربنا صاحي"], say: "ويرزبي بيقول إن ربنا هو اللي بيفتح الباب، والمشي عليا أنا.", mean: "الباب بيتفتح بكلمة، بس الرجل لازم تتحرك.", word: "الملك المتكبر", plus: "ويرزبي بيلفت النظر لكبرياء الملك." } };
let L = "en", made = 0, nothing = false; const db = new Map(), sets = new Map(), TK = "h." + Buffer.from('{"email":"kamel@example.com","given_name":"Kamel"}').toString("base64url") + ".s";
const fake = async (url, o = {}) => {
  if (url.includes("tokeninfo")) return { ok: true, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: "kamel", email: "kamel@example.com", email_verified: "true", exp: Date.now() / 1000 + 3600 }) };
  const b = JSON.parse(o.body); if (url.includes("ai-gateway")) { const c = b.messages[0].content, t = T[L]; let out = [];
    if (c.startsWith("You help a person see") && b.messages[1].content.includes("proud") && nothing) { made++; out = { points: [], plus: [] }; } else if (c.startsWith("You help a person see")) { made++; await new Promise(r => setTimeout(r, 900)); out = { points: [{ point: 1, from: 1, say: t.say, quote: "Doors move at a word, but feet must still be lifted", mean: t.mean, view: false }], plus: [{ near: 1, from: 2, marks: ["The king was proud and the"], word: t.word, say: t.plus, quote: "", mean: "", view: true }] }; }
    if (c.startsWith("A person thought")) out = [1, 2, 3].map(pair => ({ pair, belongs: true, quote: true }));
    if (c.startsWith("You are an Egyptian")) out = [...b.messages[1].content.matchAll(/^(\d+)\. (.*)$/gm)].map(m => ({ line: +m[1], text: m[2] + (m[2] === T.ar.plus ? " جدًا" : "") }));
    return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(out) } }] }) }; }
  const [c, k, ...v] = b, s = sets.get(k) || new Set();
  const result = c === "HGET" ? PAGES[v[0]] ?? null : c === "INCR" ? 1 : c === "EXPIRE" ? 1 : c === "SET" ? (db.set(k, v[0]), "OK") : c === "GET" ? db.get(k) ?? null : c === "MGET" ? [k, ...v].map(x => db.get(x) ?? null) : c === "SADD" ? (sets.set(k, s.add(v[0])), 1) : c === "SREM" ? v.filter(x => s.delete(x)).length : c === "SCARD" ? s.size : c === "SMEMBERS" ? [...s] : ([k, ...v].forEach(x => { db.delete(x); sets.delete(x); }), 1);
  return { ok: true, json: async () => ({ result }) };
};
const H = { "/api/five-day-plan-voice": (await api("five-day-plan-voice"))(fake, env), "/api/five-day-plan": (await api("five-day-plan"))(fake), "/api/five-day-plan-session": (await api("five-day-plan-session"))(fake, env), "/api/five-day-plan-photos": (await api("five-day-plan-photos"))(fake) };
const server = http.createServer((q, r) => { const p = q.url.split("?")[0]; if (H[p]) { q.headers["x-vercel-oidc-token"] = "t"; return H[p](q, r); } if (p.startsWith("/api/")) { r.statusCode = 503; return r.end("{}"); }
  r.setHeader("Content-Type", "text/html"); r.end(fs.readFileSync(path.join(OUT, "index.html"))); }).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`, expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); };
const start = F.iso(F.addDays(F.nextSunday(new Date()), -28)), browser = await chromium.launch(), errors = [];
try {
  for (const [name, look, lang, theme, opts] of [["phone", 3, "en", "dark", devices["iPhone 13"]], ["phone-ar", 3, "ar", "light", devices["iPhone 13"]], ["desktop", 0, "en", "light", { viewport: { width: 1200, height: 900 } }], ["desktop-ar", 1, "ar", "dark", { viewport: { width: 1200, height: 900 } }]].filter(x => !only || x[0] === only)) {
    L = lang; made = 0; nothing = false; db.clear(); sets.clear(); const t = T[lang], id = n => String(n).repeat(24), days = {}, V = { code: "ACT", ch: 12, from: 7, to: 7 };
    // Day 1: new notes. Day 2: older ones. Day 3: a chapter without pages. Day 4: older, and he doesn't speak of my points.
    [["ACT 12", 1], ["ACT 12", 0], ["ACT 13", 1], ["ACT 12", 0]].forEach(([ch, wq], i) => { const verse = i === 2 ? { ...V, ch: 13 } : V;
      const n = { src: F.wordsId(t.note), lang, title: t.heads[0], passage: "", chapters: [ch], saw: [t.heads[0]], me: [t.heads[1]], groups: [{ saw: [0], me: [0] }], verses: [null], checked: true, eg: true, lv: 1, tags: ["peace"], study: { lang, eg: true, lv: 1, title: t.heads[0], principle: t.heads[1], sections: t.heads.map(heading => ({ heading, verse, observation: t.note, points: [], apply: "" })), live: [{ word: t.heads[0], text: t.note }], question: "", connect: null, ...(wq ? { wq } : {}) } };
      db.set("five-day-plan-note:kamel:" + id(i + 1), JSON.stringify(n)); (sets.get("five-day-plan-notes:kamel") || sets.set("five-day-plan-notes:kamel", new Set()).get("five-day-plan-notes:kamel")).add(id(i + 1)); days[i] = { note: t.note, t: 1, sn: id(i + 1) }; });
    db.set("five-day-plan:kamel", JSON.stringify(F.cleanState({ start, nt: 1, on: true, st: 1, days })));
    const { defaultBrowserType, ...o } = opts, c = await browser.newContext({ deviceScaleFactor: 2, ...o });
    await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TK)}}),30)},renderButton(){},disableAutoSelect(){}}}};` }));
    if (!shots) await c.route("https://fonts.googleapis.com/**", r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(name + ": " + e.message));
    await p.addInitScript(x => { if (!localStorage.getItem("five-day-plan-lang")) for (const k in x) localStorage.setItem("five-day-plan-" + k, JSON.stringify(x[k])); }, { lang, theme, look, looks: true });
    await p.goto(base); await p.waitForFunction(() => /kamel/i.test(document.getElementById("acct").textContent)); await p.click("#tabbar [data-v=journal]"); await p.waitForSelector(".jc h3");
    const store = n => JSON.parse(db.get("five-day-plan-note:kamel:" + JSON.parse(db.get("five-day-plan:kamel")).days[n - 1].sn) || '{"study":{}}').study.ww, till = async (f, m) => { for (let i = 0; i < 300; i++) { if (f()) return; await p.waitForTimeout(50); } throw new Error("FAILED: " + name + ": " + m); };
    const R = "#reader", openCard = async i => { await p.evaluate(i => document.querySelector(`.jc[data-ck="${i}"] .jo`).click(), i); await p.waitForFunction(() => { const d = document.getElementById("reader"); return d.open && !d.classList.contains("moving"); }); await p.evaluate(() => document.querySelectorAll("#reader details").forEach(d => { if (!d.classList.contains("cmore")) d.open = true; })); }, shut = async () => { await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.getElementById("reader").open); };
    await till(() => store(1) && store(3), "new notes ask by themselves"); expect(!store(2) && made === 1 && store(3).none, name + ": older notes wait for the button, no pages costs nothing");
    await openCard(0); await p.waitForSelector(R + " .wwi blockquote"); const text = await p.textContent(R);
    expect(text.includes(t.say) && text.includes("Doors move at a word") && text.includes(t.plus) && (lang === "en" || text.includes(t.mean) && text.includes("الملك. جدًا")) && !text.includes("crowd was loud"), name + ": his thought, the quote, the plus part, nothing else of the page");
    expect(await p.locator(R + " .wwi").count() === 2, name + ": the point he doesn't speak of is left out"); expect(await p.evaluate(() => { const d = document.getElementById("reader"); return document.documentElement.scrollWidth <= innerWidth && d.scrollWidth <= d.clientWidth + 1; }), name + ": no sideways scroll");
    if (shots) { await p.waitForTimeout(700); await p.locator(R + " .wwi").first().evaluate(e => e.closest("details").scrollIntoView({ block: "start" })); await p.waitForTimeout(300); await p.screenshot({ path: path.join(shots, name + "-1.png") }); await p.locator(R + " .wwi").last().scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: path.join(shots, name + "-2.png") }); }
    await shut(); await openCard(1); await p.locator(R + " [data-ww]").scrollIntoViewIfNeeded(); if (shots) await p.screenshot({ path: path.join(shots, name + "-3-button.png") });
    await p.click(R + " [data-ww]"); await p.waitForSelector(R + " .wwb .vspin"); await till(() => store(2), "the button makes it"); await p.waitForSelector(R + " .wwi", { state: "attached" }); expect(made === 2, name + ": asked once");
    await shut(); await openCard(2); expect(await p.locator(R + " .wwi").count() === 0 && !(await p.$(R + " [data-ww]")), name + ": no pages: nothing there, no button");
    await shut(); await openCard(3); nothing = true; await p.click(R + " [data-ww]"); await p.waitForSelector(R + " p.wwb:not(.vmsg)"); await till(() => (store(4) || {}).none, "kept, so it isn't asked again"); if (shots) { await p.locator(R + " p.wwb").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(shots, name + "-4-nothing.png") }); }
    expect(await p.locator(R + " .wwi").count() === 0 && made === 3, name + ": he doesn't speak of it: told once, nothing added");
    await p.reload(); await p.waitForSelector("#tabbar"); await p.click("#tabbar [data-v=journal]"); await p.waitForSelector(".jc h3"); await p.waitForTimeout(1200); await openCard(3); expect(!/Wiersbe|ويرزبي/.test(await p.textContent(R)), name + ": and nothing about it later"); expect(made === 3, name + ": not made again after a reload"); await c.close(); console.log("✓", name);
  }
  expect(!errors.length, "page errors: " + errors.join(" | ")); console.log("WIERSBE E2E PASS");
} catch (e) { console.error(e.message, errors); process.exitCode = 1; } finally { await browser.close(); server.close(); }
