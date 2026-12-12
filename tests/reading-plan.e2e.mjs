// Browser test of /reading-plan/ with sync: real page + real API handler, Google and Redis faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs reading-plan
//      NODE_PATH=$(npm root -g) node tests/reading-plan.e2e.mjs [screenshotDir]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
process.env.PUBLIC_GOOGLE_CLIENT_ID = "ours.apps.googleusercontent.com";
process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";
const { makeHandler } = await import("../api/reading-plan.js");
const Plan = require("../books/reading-plan/src/plan.cjs");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), shots = process.argv[2] || path.join(ROOT, "tests/out");
fs.mkdirSync(shots, { recursive: true });
const html = fs.readFileSync(path.join(ROOT, "dist/reading-plan/index.html"), "utf8");
if (!html.includes('"ours.apps.googleusercontent.com"')) throw new Error("Build with PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com first");

const jwt = email => "h." + Buffer.from(JSON.stringify({ email })).toString("base64url") + ".s";
const TOKEN = jwt("kamel@example.com");
const later = String(Math.floor(Date.now() / 1000) + 3600);
const db = new Map();
const handler = makeHandler(async (url, opts = {}) => {
  if (url.startsWith("https://oauth2.googleapis.com/tokeninfo")) {
    const ok = decodeURIComponent(url.split("id_token=")[1]) === TOKEN;
    return { ok, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: "111", exp: later }) };
  }
  const [cmd, key, val] = JSON.parse(opts.body);
  const result = cmd === "GET" ? (db.get(key) ?? null) : cmd === "SET" ? (db.set(key, val), "OK") : (db.delete(key), 1);
  return { ok: true, json: async () => ({ result }) };
});
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/api/reading-plan")) return handler(req, res);
  res.setHeader("Content-Type", "text/html"); res.end(html);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/reading-plan/`;

// Stand-in for Google's sign-in script: a button that signs in, and quiet sign-in when __auto is set.
const GSI = `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){if(window.__auto)setTimeout(()=>this.cb({credential:${JSON.stringify(TOKEN)}}),30)},
  renderButton(el){const b=document.createElement("button");b.id="gsi";b.textContent="Sign in with Google";b.onclick=()=>this.cb({credential:${JSON.stringify(TOKEN)}});el.appendChild(b)},
  disableAutoSelect(){window.__auto=false}}}};`;
const step = n => console.log("✓", n), expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); };
const saved = () => JSON.parse(db.get("reading-plan:111") || "null");
const browser = await chromium.launch(), errors = [];
async function device(opts, auto) {
  const ctx = await browser.newContext(opts);
  await ctx.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: GSI }));
  await ctx.route("https://fonts.googleapis.com/**", r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(e.message));
  if (auto) await p.addInitScript(() => { window.__auto = true; });
  await p.goto(base);
  return p;
}
const txt = (p, id) => p.locator("#" + id).innerText();
const waitText = (p, id, s) => p.waitForFunction(([id, s]) => document.getElementById(id).textContent.includes(s), [id, s], { timeout: 5000 });

try {
  const today = Plan.isoDate(new Date()), start = Plan.addDays(today, -2);
  // Laptop: start a plan before signing in, tick day 1.
  const laptop = await device({ viewport: { width: 1100, height: 900 }, reducedMotion: "reduce" });
  await laptop.selectOption("#len", "180"); await laptop.fill("#startDate", start); await laptop.click("#begin");
  expect(!(await laptop.isVisible("#gate")) && await laptop.isVisible("#app") && saved() === null, "plan starts without sign-in");
  step("signed out: choosing and starting a plan works without signing in");
  await laptop.click('.check[data-i="0"]');
  expect(await laptop.isVisible("#gate") && saved() === null, "tick asks to sign in");
  step("…but ticking a day asks to sign in first");
  await laptop.click("#gateBtn #gsi"); await waitText(laptop, "sync", "Synced with kamel@example.com");
  await laptop.waitForTimeout(400); expect(!(await laptop.isVisible("#gate")), "box closes after sign-in");
  expect(JSON.stringify(saved()) === JSON.stringify({ days: 180, start, done: [0] }), "saved: " + JSON.stringify(saved()));
  step("sign in from the box → the plan and the tick are saved to the account");
  await laptop.screenshot({ path: shots + "/rp-en-dark.png", fullPage: true });

  // Phone: signs in quietly, gets the plan, ticks day 2.
  const phone = await device({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", isMobile: true }, true);
  await waitText(phone, "sync", "Synced");
  expect(await txt(phone, "sDone") === "1" && await txt(phone, "todayReading") === Plan.formatDay(Plan.buildPlan(180)[2], "en"), "phone loaded plan");
  step("phone: quiet sign-in loads the same plan (Day 3, 1 day read)");
  await phone.click('.check[data-i="1"]'); await phone.waitForTimeout(300);
  expect(JSON.stringify(saved().done) === "[0,1]", "phone tick saved: " + JSON.stringify(saved()));
  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow <= 0, "phone horizontal overflow " + overflow);
  step("phone tick saved to the cloud; no sideways scroll at 390px");
  await phone.click("#lang"); await phone.click("#theme");
  await phone.screenshot({ path: shots + "/rp-ar-light-phone.png", fullPage: true });

  // Back on the laptop: returning to the tab pulls the phone's change.
  await laptop.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await waitText(laptop, "sDone", "2");
  step("laptop picks up the phone's tick when the tab is shown again → 2 read");

  // Offline-style divergence: same plan ticked on both → union, not overwrite.
  await laptop.evaluate(() => { const s = JSON.parse(localStorage.getItem("reading-plan-v1")); s.done.push(5); localStorage.setItem("reading-plan-v1", JSON.stringify(s)); });
  db.set("reading-plan:111", JSON.stringify({ days: 180, start, done: [0, 1, 7] }));
  await laptop.reload(); await laptop.click("#signin #gsi"); await waitText(laptop, "sync", "Synced");
  await laptop.waitForTimeout(300);
  expect(JSON.stringify(saved().done) === "[0,1,5,7]" && await txt(laptop, "sDone") === "4", "union: " + JSON.stringify(saved()));
  step("days ticked separately on two devices are combined, not lost (0,1,5,7)");

  // Sign out → no more writes.
  await laptop.click("#signout");
  await laptop.click('.check[data-i="2"]'); await laptop.waitForTimeout(200);
  expect(await laptop.isVisible("#gate") && JSON.stringify(saved().done) === "[0,1,5,7]" && await laptop.getAttribute('.check[data-i="2"]', "aria-pressed") === "false", "tick after sign-out");
  await laptop.click("#gateClose");
  step("after sign out, a tick asks to sign in again and isn't made");

  // Start over while signed in deletes the cloud copy.
  await laptop.click("#signin #gsi"); await waitText(laptop, "sync", "Synced");
  await laptop.click("#reset"); await laptop.click("#reset"); await laptop.waitForTimeout(300);
  expect(saved() === null && await laptop.isVisible("#setup"), "start over deletes cloud copy");
  step("start over (two taps) deletes the synced copy too");

  expect(!errors.length, "page errors: " + errors.join(" | "));
  step("no page errors"); console.log("READING-PLAN E2E PASS");
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { await browser.close(); server.close(); }
