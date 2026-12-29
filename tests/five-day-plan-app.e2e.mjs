// The Home Screen app in a browser: name and icon, opening moment, no internet, my settings carried over, the reminder.
// Same build as the other browser tests. Pictures: OUT=/some/folder node tests/five-day-plan-app.e2e.mjs
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright"), F = require("../books/five-day-plan/src/fiveday.cjs");
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t", REFLECTION_EMAILS: "" });
const { makeHandler: sync } = await import("../api/five-day-plan.js"), { makeHandler: push } = await import("../api/five-day-plan-push.js");
const DIST = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../dist"), OUT = process.env.OUT, expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); }, step = n => console.log("✓", n);
const TOKEN = "h." + Buffer.from(JSON.stringify({ email: "guest@example.com", given_name: "Guest" })).toString("base64url") + ".s", db = new Map(), hash = new Map(), pushed = [];
const f = async (url, o = {}) => {
  if (url.includes("tokeninfo")) return { ok: true, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: "guest", email: "guest@example.com", email_verified: "true", exp: Date.now() / 1000 + 99 }) };
  if (url !== "https://redis.test") { pushed.push(url); return { status: 201 }; }
  const [c, k, a, b] = JSON.parse(o.body); return { ok: true, json: async () => ({ result: c === "GET" ? db.get(k) ?? null : c === "SET" ? (db.set(k, a), "OK") : c === "HSET" ? (hash.set(a, JSON.parse(b)), 1) : c === "HDEL" ? Number(hash.delete(a)) : c === "HKEYS" ? [...hash.keys()] : 1 }) };
};
const types = { html: "text/html", js: "text/javascript", png: "image/png", webmanifest: "application/manifest+json" }, api = { "/api/five-day-plan": sync(f), "/api/five-day-plan-push": push(f) };
let asApp = false; // this browser can't play an installed app, so the page is told that it is one
const server = http.createServer((q, r) => {
  const u = q.url.split("?")[0]; if (api[u]) return api[u](q, r); const p = path.join(DIST, u.endsWith("/") ? u + "index.html" : u);
  if (u.startsWith("/api/") || !fs.existsSync(p)) { r.statusCode = 404; return r.end(); } r.setHeader("Content-Type", types[p.split(".").pop()] || "text/plain"); r.end(asApp && p.endsWith("plan/index.html") ? fs.readFileSync(p, "utf8").replace("(display-mode:standalone)", "all").replaceAll('matchMedia("(display-mode: standalone)").matches', "true") : fs.readFileSync(p));
}).listen(0);
const base = `http://localhost:${server.address().port}/five-day-plan/`, browser = await chromium.launch(), errors = [];
const start = F.iso(F.addDays(F.nextSunday(new Date()), -7)), v1 = { start, nt: 1, ot: 1, on: true, st: 1, days: { 0: { done: true, note: "", t: 1 } } };
async function open({ store = {}, app = true, ctx, calm = true, phone = devices["iPhone 13"], signIn = true } = {}) {
  const { defaultBrowserType, ...o } = phone, c = ctx || await browser.newContext({ ...o, reducedMotion: calm ? "reduce" : "no-preference" });
  if (!ctx) {
    await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){${signIn ? `setTimeout(()=>this.cb({credential:"${TOKEN}"}),30)` : ""}},renderButton(){},disableAutoSelect(){}}}}` }));
    if (!OUT) await c.route("https://fonts.googleapis.com/**", r => r.abort());
    // This browser has no push service: a phone's subscription is played.
    await c.addInitScript(() => {
      const enc = b => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, ""); let sub = null;
      Object.defineProperty(window, "Notification", { value: { permission: "default", requestPermission() { this.permission = "granted"; return Promise.resolve("granted"); } } });
      PushManager.prototype.getSubscription = async () => sub; PushManager.prototype.subscribe = async function (o) { window.askedKey = o.applicationServerKey.length; const k = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]), pub = enc(new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey)));
        const j = { endpoint: "https://web.push.apple.com/test", keys: { p256dh: pub, auth: enc(new Uint8Array(16)) } }; return sub = { ...j, toJSON: () => j, unsubscribe: async () => { sub = null; return true; } }; };
    });
    await c.addInitScript(s => { if (localStorage.length || document.cookie.includes("fdp-prefs")) return; for (const k in s) localStorage.setItem("five-day-plan-" + k, JSON.stringify(s[k])); }, store);
  }
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => { errors.push(e.message); console.log("page error:", e.name, e.message); });
  asApp = app;
  await p.goto(base, { waitUntil: calm ? "load" : "commit" }); return p;
}
const pic = async (p, n) => { if (OUT) { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, n + ".png") }); } };
try {
  { const p = await open({ store: { v1 }, app: false }), m = await p.evaluate(async () => { const l = document.querySelector("link[rel=manifest]").href, j = await (await fetch(l)).json(), all = [...j.icons.map(i => new URL(i.src, l).href), ...[...document.querySelectorAll("link[rel^=apple-touch],link[rel=icon]")].map(x => x.href)]; return { name: j.short_name, title: document.querySelector('[name="apple-mobile-web-app-title"]').content, bad: (await Promise.all(all.map(async u => [(await fetch(u)).status, u]))).filter(x => x[0] !== 200), n: all.length }; });
    expect(m.name === "Five-Day" && m.title === "Five-Day" && !m.bad.length && m.n > 14, "name and pictures: " + JSON.stringify(m)); expect(!(await p.isVisible(".openm")), "no opening moment in the browser"); await p.context().close(); step("named Five-Day, every icon and launch picture is there"); }

  { const p = await open({ store: { v1 }, calm: false }); await p.waitForSelector(".openm", { state: "visible" }); if (OUT) { await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, "opening.png") }); }
    await p.waitForFunction(() => getComputedStyle(document.querySelector(".openm")).visibility === "hidden", null, { timeout: 2500 }); await p.context().close(); step("the opening moment ends by itself"); }

  { const p = await open({ store: { v1 } }), c = p.context(); await p.waitForSelector("#today h2"); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => !!(await (await caches.open("five-day-plan-app-1")).match("/five-day-plan/")));
    await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller); await c.setOffline(true); await c.unroute("https://accounts.google.com/gsi/client"); await p.reload(); await p.waitForSelector("#today h2"); expect(/260/.test(await p.textContent("#today")), "today without internet"); expect(!(await p.isVisible(".openm")), "with reduced motion the opening moment never covers the page");
    const cached = await p.evaluate(async () => (await (await caches.open("five-day-plan-app-1")).keys()).map(r => r.url)); expect(!cached.some(u => u.includes("/api/")), "nothing personal is kept in the app's cache"); await c.close(); step("opens with no internet; the plan never enters the page cache"); }

  { const p = await open({ store: { v1, lang: "ar", theme: "light", size: 4 }, app: false }), c = p.context(); await p.waitForSelector("#today h2"); await p.evaluate(() => localStorage.clear()); await p.close(); // the new app: Safari's cookies, empty storage
    const q = await open({ ctx: c }); const s = await q.evaluate(() => [document.documentElement.lang, document.documentElement.dataset.theme, localStorage.getItem("five-day-plan-size"), document.querySelector('[name="theme-color"]').content, document.querySelector('[name="apple-mobile-web-app-title"]').content].join()); 
    expect(s === "ar,light,4,#fcfcfd,الخمس أيام", "settings carried over: " + s); expect((await c.cookies()).some(k => k.name === "fdp-prefs"), "kept in a cookie"); await c.close(); step("the new app keeps my language, colours and text size"); }

  for (const [lang, theme, look] of [["en", "dark", 3], ["ar", "light", 3], ["en", "dark", 0]]) {
    hash.clear(); pushed.length = 0; process.env.REFLECTION_EMAILS = look ? "guest@example.com" : ""; db.set("five-day-plan:guest", JSON.stringify(v1));
    const p = await open({ store: { v1, lang, theme, look, looks: !!look } }); await p.waitForSelector("#today h2"); await p.waitForFunction(() => document.querySelector("#rmd") && !document.querySelector("#rmd").hidden); await pic(p, `today-${lang}-${look}`);
    const menu = () => p.click(look ? "#lkBtn" : "#acct"), page = () => look && p.click('button[data-pg="rmd"]'), isOn = look ? "#rmd .lkh.on" : "#rmd .rmdn"; await menu(); await page(); await p.waitForSelector("#rmBtn:visible"); await p.fill("#rmAt", "06:30"); await p.click("#rmBtn"); await p.waitForSelector(isOn);
    const r = [...hash.values()][0]; expect(hash.size === 1 && r.at === "06:30" && r.lang === lang && r.tz && pushed.length === 1 && await p.evaluate(() => window.askedKey) === 65, "saved: " + JSON.stringify(r)); await p.locator("#rmd").scrollIntoViewIfNeeded(); await p.waitForTimeout(OUT ? 3500 : 0); await pic(p, `reminder-${lang}-${look}`);
    expect(await p.evaluate(() => { const b = document.querySelector("#rmd").getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && b.left >= 12 && innerWidth - b.right >= 12; }), "fits, with room at the sides");
    await p.fill("#rmAt", "21:15"); await p.waitForFunction(() => !document.querySelector("#rmAt").disabled && JSON.parse(localStorage.getItem("five-day-plan-remind")).at === "21:15"); expect([...hash.values()][0].at === "21:15" && pushed.length === 1, "a new time is saved quietly");
    if (look) { await p.click("#lkBk"); expect(/9:15/.test(await p.innerText("#lkDay")), "the menu shows its time"); await p.click(`[data-lkl="${lang === "en" ? "ar" : "en"}"]`); for (let n = 0; n < 40 && [...hash.values()][0].lang === lang; n++) await p.waitForTimeout(50); expect([...hash.values()][0].lang !== lang, "the reminder follows the language"); await page(); }
    await p.click("#rmBtn"); await p.waitForSelector("#rmBtn.go"); for (let n = 0; n < 40 && hash.size; n++) await p.waitForTimeout(50); expect(!hash.size, "off"); await p.click("#rmBtn"); await p.waitForSelector(isOn); expect(hash.size === 1, "on again");
    await p.evaluate(() => document.getElementById("signout").click()); for (let n = 0; n < 40 && hash.size; n++) await p.waitForTimeout(50); expect(!hash.size && await p.evaluate(() => document.getElementById("rmd").hidden), "signing out ends the reminder"); await p.context().close();
    step(`reminder on, changed, off, and gone after signing out (${lang}, ${theme}, look ${look})`);
  }
  expect(!errors.length, "page errors: " + errors.join(" | ")); console.log("All good");
} finally { await browser.close(); server.close(); }
