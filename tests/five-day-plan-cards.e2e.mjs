// Browser test of the Journal's cards, with motion on: a card becomes the page and goes back, an entry changes its kind,
// Start over and Export ask about the personal journal. Real page + real API handlers; Google, Redis and the AI are faked.
// Run: build as for the other five-day-plan tests, then
//      NODE_PATH=$(npm root -g) node tests/five-day-plan-cards.e2e.mjs [screenshotDir or -] [phone|phone-ar|desktop|look1-ar]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright");
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t", REFLECTION_EMAILS: "kamel@example.com" });
const env = { REFLECTION_EMAILS: "kamel@example.com" }, api = async n => (await import(`../api/${n}.js`)).makeHandler;
const F = require("../books/five-day-plan/src/fiveday.cjs"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), OUT = path.join(ROOT, "dist/five-day-plan"), shots = process.argv[2] === "-" ? "" : process.argv[2], only = process.argv[3];
if (shots) fs.mkdirSync(shots, { recursive: true });
const P = (h, ...s) => ({ h, items: s.map(x => x[0] === "-" ? { k: "b", s: x.slice(1) } : { k: "p", s: x }) });
const T = { en: { a: "God called the light good before anything else was ready. He starts with light, and He is not in a hurry.", b: ["Coffee with Sam", P("Sam", "I had coffee with Sam today, and we laughed about our school days. I didn't know how much I missed him.", "He asked me how I really am, and for once I told him the truth."), P("This week", "I want to:", "-Call my mother on Friday", "-Fix the bike", "-Sleep early", "-Finish the book I started"), P("Before I sleep", "Thank You, Lord, for a friend who asks.")], c: ["A slow morning", P("The balcony", "I sat on the balcony before anyone woke up.")], note: { title: "The light came first", saw: ["God called the light good."], me: ["I can begin with a little light."] } },
  ar: { a: "ربنا قال على النور إنه حلو قبل ما أي حاجة تكون جاهزة. هو بيبدأ بالنور، ومش مستعجل.", b: ["قهوة مع سامي", P("سامي", "شربت قهوة مع سامي النهارده، وضحكنا على أيام المدرسة. ماكنتش عارف إنه واحشني كده.", "سألني أنا عامل إيه بجد، ولأول مرة قلت له الحقيقة."), P("الأسبوع ده", "عايز:", "-أكلم أمي يوم الجمعة", "-أصلّح العجلة", "-أنام بدري", "-أخلّص الكتاب اللي بدأته"), P("قبل ما أنام", "شكرًا يا رب على صاحب بيسأل.")], c: ["صباح هادي", P("البلكونة", "قعدت في البلكونة قبل ما حد يصحى.")], note: { title: "النور جه الأول", saw: ["ربنا قال على النور إنه حلو."], me: ["أقدر أبدأ بنور قليل."] } } };
let L = "en"; const db = new Map(), sets = new Map(), TK = "h." + Buffer.from('{"email":"kamel@example.com","given_name":"Kamel"}').toString("base64url") + ".s";
const fake = async (url, o = {}) => {
  if (url.includes("tokeninfo")) return { ok: true, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: "kamel", email: "kamel@example.com", email_verified: "true", exp: Date.now() / 1000 + 3600 }) };
  const b = JSON.parse(o.body); if (url.includes("ai-gateway")) { const c = b.messages[0].content, t = T[L]; const out = c.startsWith("You put") ? { title: t.b[0], parts: [{ heading: t.b[1].h, blocks: [{ p: t.b[1].items[0].s }] }] } : c.startsWith("You turn") ? { ...t.note, passage: "", chapters: ["GEN 1"] } : [];
    return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(out) } }] }) }; }
  const [c, k, ...v] = b, s = sets.get(k) || new Set();
  const result = c === "HGET" ? null : c === "INCR" ? 1 : c === "EXPIRE" ? 1 : c === "SET" ? (db.set(k, v[0]), "OK") : c === "GET" ? db.get(k) ?? null : c === "MGET" ? [k, ...v].map(x => db.get(x) ?? null) : c === "SADD" ? (sets.set(k, s.add(v[0])), 1) : c === "SREM" ? v.filter(x => s.delete(x)).length : c === "SCARD" ? s.size : c === "SMEMBERS" ? [...s] : ([k, ...v].forEach(x => { db.delete(x); sets.delete(x); }), 1);
  return { ok: true, json: async () => ({ result }) };
};
const H = { "/api/five-day-plan-voice": (await api("five-day-plan-voice"))(fake, env), "/api/five-day-plan": (await api("five-day-plan"))(fake), "/api/five-day-plan-session": (await api("five-day-plan-session"))(fake, env), "/api/five-day-plan-photos": (await api("five-day-plan-photos"))(fake) };
const server = http.createServer((q, r) => { const p = q.url.split("?")[0]; if (H[p]) { q.headers["x-vercel-oidc-token"] = "t"; return H[p](q, r); } if (p.startsWith("/api/")) { r.statusCode = 503; return r.end("{}"); }
  r.setHeader("Content-Type", "text/html"); r.end(fs.readFileSync(path.join(OUT, "index.html"))); }).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`, expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); }, soon = async (f, m) => { for (let i = 0; i < 120; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 50)); } throw new Error("FAILED: " + m); };
const start = F.iso(F.addDays(F.nextSunday(new Date()), -28)), saved = () => JSON.parse(db.get("five-day-plan:kamel")), live = () => Object.entries(saved().mine || {}).filter(([, e]) => e.note);
const browser = await chromium.launch(), errors = [];
try {
  for (const [name, look, lang, theme, opts] of [["phone", 3, "en", "dark", devices["iPhone 13"]], ["phone-ar", 3, "ar", "light", devices["iPhone 13"]], ["desktop", 0, "en", "light", { viewport: { width: 1200, height: 900 } }], ["look1-ar", 1, "ar", "dark", devices["iPhone 13"]]].filter(x => !only || x[0] === only)) {
    L = lang; db.clear(); sets.clear(); const t = T[lang], now = Date.now(), DAY = 864e5, k1 = now - 3600000, k2 = now - 3 * DAY, id = n => String(n).repeat(24);
    const own = ([title, ...parts]) => ({ src: F.wordsId(parts[0].items[0].s), kind: "mine", lang, title, parts, checked: true, eg: true }), put = (n, o) => { db.set("five-day-plan-note:kamel:" + id(n), JSON.stringify(o)); (sets.get("five-day-plan-notes:kamel") || sets.set("five-day-plan-notes:kamel", new Set()).get("five-day-plan-notes:kamel")).add(id(n)); };
    put(1, own(t.b)); put(2, own(t.c)); const days = {}; for (let i = 0; i < 9; i++) days[i] = { note: t.a, t: 1 };
    db.set("five-day-plan:kamel", JSON.stringify(F.cleanState({ start, nt: 1, on: true, st: 1, days, mine: { [k1]: { note: t.b[1].items[0].s, sn: id(1), t: k1 }, [k2]: { note: t.c[1].items[0].s, sn: id(2), t: k2 } } })));
    const { defaultBrowserType, ...o } = opts, c = await browser.newContext({ deviceScaleFactor: 2, ...o });
    await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TK)}}),30)},renderButton(){},disableAutoSelect(){}}}};` }));
    if (!shots) await c.route("https://fonts.googleapis.com/**", r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(name + ": " + e.message));
    await p.addInitScript(x => { if (!localStorage.getItem("five-day-plan-lang")) for (const k in x) localStorage.setItem("five-day-plan-" + k, JSON.stringify(x[k])); }, { lang, theme, look, looks: true });
    const shot = async (n, now) => { if (shots) { if (!now) await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, `${name}-${n}.png`) }); } }, open = () => p.evaluate(() => document.getElementById("reader").open), still = () => p.waitForFunction(() => { const d = document.getElementById("reader"); return d.open && !d.classList.contains("moving"); }), shut = m => soon(async () => !await open(), name + ": " + m), title = "#reader .rbody";
    await p.goto(base); await p.waitForFunction(() => /kamel/i.test(document.getElementById("acct").textContent)); await p.click("#tabbar [data-v=journal]"); await p.waitForSelector(`.jc[data-ck="${k1}"] h3`);
    // One list, newest first, "Personal" on those, a maximum height, three lines at most (a wide screen holds this one whole).
    const cards = await p.$$eval(".jc", l => l.map(e => ({ k: +e.dataset.ck, h: e.getBoundingClientRect().height, my: !!e.querySelector(".jw i"), cut: (s => s.scrollHeight > s.clientHeight + 2)(e.querySelector(".jsum")) })));
    expect(cards.length === 11 && cards[0].k === k1 && cards[0].my && (cards[0].cut || name === "desktop") && cards.every(x => x.h < 330 && x.my === (x.k > 1e12)), name + ": the cards " + JSON.stringify(cards)); expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ": fits"); await shot("1-cards");
    await p.click(`.jc[data-ck="${k1}"] .cmore summary`); expect(await p.locator(`.jc[data-ck="${k1}"] .popm button`).count() >= 4, name + ": the three dots"); await p.waitForTimeout(300); expect(await p.evaluate(() => document.querySelector(".cmore[open] .popm").getBoundingClientRect().top >= 0), name + ": the whole menu shows"); await shot("2-menu"); await p.mouse.click(5, 300); if (await p.locator(".jc .cmore[open]").count()) await p.click(`.jc[data-ck="${k1}"] .cmore summary`);
    // A tap: it grows from its card to the whole page, a little more in every frame.
    const grow = () => p.evaluate(() => new Promise(ok => { const d = document.getElementById("reader"), out = []; let n = 0; const f = () => { const m = /inset\(([\d.-]+)px/.exec(d.style.clipPath); if (m) out.push(+m[1]); if (n++ < 90 && (d.open && d.classList.contains("moving") || n < 10)) requestAnimationFrame(f); else ok(out); }; f(); }));
    const card = `.jc[data-ck="${k1}"] .jo`, tap = () => p.evaluate(s => document.querySelector(s).click(), card);
    await tap(); let y = await grow(); expect(y.length > 6 && y[0] > 60 && y.at(-1) < 5 && y.every((v, i) => !i || v <= y[i - 1] + .5), name + ": opens smoothly " + y.slice(0, 5) + " … " + y.at(-1)); await still(); expect((await p.textContent(title)).includes(t.b[0]) && !(await p.locator(".jghost,.jdim").count()), name + ": the entry, full screen"); await shot("3-open");
    // Escape and the arrow go back into the card.
    await p.keyboard.press("Escape"); await p.waitForTimeout(110); await shot("4-closing", true); await shut("Escape closes"); expect(await p.evaluate(s => getComputedStyle(document.querySelector(s).parentNode).visibility, card) === "visible" && !(await p.locator(".jdim").count()), name + ": the card is back");
    await tap(); await still(); await p.click("#rX"); await shut("the arrow closes");
    if (o.hasTouch) { // the finger: down from the top, or on past the end; a short pull springs back
      const cdp = await c.newCDPSession(p), touch = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 180, y }] }), drag = async (from, to, end = true) => { await touch("touchStart", from); for (let i = 1; i <= 10; i++) { await touch("touchMove", from + (to - from) * i / 10); await p.waitForTimeout(16); } if (end) await touch("touchEnd"); };
      await tap(); await still(); await drag(250, 300, false); await p.waitForTimeout(300); expect(await p.evaluate(() => document.getElementById("reader").classList.contains("moving")), name + ": follows the finger"); await touch("touchEnd"); await still(); expect(await open(), name + ": a short pull springs back");
      await drag(250, 400, false); await shot("5-pulled", true); await touch("touchEnd"); await shut("pulled down, it is a card again");
      await tap(); await still(); await p.evaluate(() => { const d = document.getElementById("reader"); d.scrollTop = d.scrollHeight; }); await drag(600, 420); await shut("on past the end, a card again");
    } else { await tap(); await still(); await p.mouse.move(600, 450); await p.mouse.wheel(0, -400); await shut("the wheel past the top closes"); }
    // Another entry reached from inside: it goes back into its own card, also far down the list.
    await tap(); await still(); for (let i = 0; i < 6; i++) await p.click("#rPrev"); await p.click("#rX"); await shut("closes from another entry"); expect(await p.evaluate(() => scrollY > 200), name + ": the list is where that card is");
    // Personal → Bible, with the day it is about; then back.
    await p.click(`.jc[data-ck="${k2}"] .cmore summary`); await p.click(`.jc[data-ck="${k2}"] [data-kind]`); await p.waitForSelector("#kDay"); await shot("6-kind"); await p.selectOption("#kDay", "10"); await p.click("[data-kgo]"); await soon(() => live().length === 1 && (saved().days[10] || {}).note === t.c[1].items[0].s && saved().days[10].sn, name + ": it's a Bible reflection now, and its notes are made");
    await p.waitForSelector('.jc[data-ck="10"] h3'); expect(!db.has("five-day-plan-note:kamel:" + id(2)), name + ": what was made from it before is gone"); await p.waitForTimeout(800);
    await p.click('.jc[data-ck="3"] .cmore summary'); await p.click('.jc[data-ck="3"] [data-kind]'); await soon(() => live().length === 2 && !(saved().days[3] || {}).note, name + ": a reflection is personal now"); expect(live().some(([, e]) => e.d === F.iso(F.dateOf(start, 3, 0))), name + ": under its own date");
    // From the writing box.
    await p.click(".jplus"); await p.keyboard.insertText("A new thought"); await shot("7-box"); await p.click("#jNew .wkind"); await p.click("[data-kgo]"); await p.waitForSelector("#todayNote"); expect((await p.textContent("#todayNote")).includes("A new thought") && live().length === 2, name + ": goes on as a Bible reflection");
    // Export and Start over ask.
    if (await p.isVisible("[data-a=vShut]")) await p.click("[data-a=vShut]");
    await p.click("#tabbar [data-v=journal]"); await p.evaluate(() => document.getElementById("expBtn").click()); expect(await p.isDisabled("#exGo"), name + ": Export asks first"); await shot("8-export"); await p.keyboard.press("Escape");
    const over = async a => { await p.evaluate(() => { const b = document.getElementById("reset"); b.click(); b.click(); }); await p.waitForSelector("#askSheet[open] [data-so]"); await shot("9-over"); await p.click(`[data-so=${a}]`); };
    await over("keep"); await soon(() => db.get("five-day-plan:kamel") && live().length === 2 && !Object.values(saved().days).some(d => d.note), name + ": started over, the personal journal kept"); await p.waitForTimeout(500);
    await over("del"); await soon(() => db.get("five-day-plan:kamel") && !live().length, name + ": or deleted too"); await c.close(); console.log("✓", name);
  }
  expect(!errors.length, "page errors: " + errors.join(" | ")); console.log("all passed");
} catch (e) { const q = browser.contexts()[0]; if (shots && q) await q.pages()[0].screenshot({ path: path.join(shots, "failed.png") }).catch(() => {}); console.error(e.message, errors); process.exitCode = 1; } finally { await browser.close(); server.close(); }
