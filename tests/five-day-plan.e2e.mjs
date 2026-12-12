// Browser test of /five-day-plan/ with sync: real page + real API handler, Google and Redis faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan
//      NODE_PATH=$(npm root -g) node tests/five-day-plan.e2e.mjs [screenshotDir]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
process.env.PUBLIC_GOOGLE_CLIENT_ID = "ours.apps.googleusercontent.com";
process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";
const { makeHandler } = await import("../api/five-day-plan.js");
const F = require("../books/five-day-plan/src/fiveday.cjs");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), shots = process.argv[2] || path.join(ROOT, "tests/out");
fs.mkdirSync(shots, { recursive: true });
const html = fs.readFileSync(path.join(ROOT, "dist/five-day-plan/index.html"), "utf8");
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
  if (req.url.startsWith("/api/five-day-plan")) return handler(req, res);
  res.setHeader("Content-Type", "text/html"); res.end(html);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`;

// Stand-in for Google's sign-in script: a button that signs in, and quiet sign-in when __auto is set.
const GSI = `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){if(window.__auto)setTimeout(()=>this.cb({credential:${JSON.stringify(TOKEN)}}),30)},
  renderButton(el){const b=document.createElement("button");b.id="gsi";b.textContent="Sign in with Google";b.onclick=()=>this.cb({credential:${JSON.stringify(TOKEN)}});el.appendChild(b)},
  disableAutoSelect(){window.__auto=false}}}};`;
const step = n => console.log("✓", n), expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); };
const saved = () => JSON.parse(db.get("five-day-plan:111") || "null");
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
  // Day 1 = the Sunday of this week, so today is a reading day (Sun–Thu) or a rest day (Fri/Sat).
  const now = new Date(), sun = F.iso(F.addDays(now, -now.getDay())), p = F.position(sun, now), cur = Math.min(p.idx, 259);
  const laptop = await device({ viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" });
  await laptop.fill("#start", F.iso(F.addDays(now, -now.getDay() + 1))); // a Monday
  expect(!(await laptop.isVisible("#gate")) && await laptop.inputValue("#start") === F.iso(F.addDays(now, -now.getDay() + 7)) && await laptop.isVisible("#snap"), "Monday start snaps to next Sunday, no sign-in");
  step("signed out: settings can be explored freely; a Monday start moves to the next Sunday, with a note");
  await laptop.fill("#start", sun);
  await laptop.click('#ntCtl button[data-n="2"]');
  expect((await txt(laptop, "h1")).includes("twice"), "NT twice title");
  expect((await laptop.locator("#today .pass .t").nth(1).innerText()) === F.passage(F.ntDay(cur, 2), F.NT, "en"), "today's NT for k=2");
  expect((await laptop.locator("#today .pass .t").nth(0).innerText()) === F.passage(F.otDay(cur), F.OT, "en"), "today's OT");
  step("today shows the right OT and NT chapters for day " + (cur + 1) + " (" + p.kind + ")");
  expect(saved() === null && !(await laptop.isVisible("#gate")), "settings changed without sign-in, nothing sent");
  await laptop.click("#d-0");
  expect(await laptop.isVisible("#gate") && !(await laptop.isChecked("#d-0")) && saved() === null, "tick opens sign-in box, nothing ticked");
  await laptop.click("#gateClose"); await laptop.click("#todayNote");
  expect(await laptop.isVisible("#gate"), "writing a reflection opens the sign-in box");
  step("signed out: ticking or writing a reflection asks to sign in first; nothing saved");
  await laptop.click("#gateBtn #gsi"); await waitText(laptop, "sync", "Synced with kamel@example.com");
  await laptop.waitForFunction(() => document.activeElement && document.activeElement.id === "todayNote", null, { timeout: 5000 });
  step("after signing in from the box, the reflection box is ready to type in");
  await laptop.click("#d-0"); await laptop.click('.nbtn[data-n="0"]'); await laptop.fill("#n-0", "Light in the beginning");
  await laptop.locator("#n-0").blur(); await laptop.waitForTimeout(400);
  let s = saved();
  expect(s.start === sun && s.nt === 2 && s.days[0].done && s.days[0].note === "Light in the beginning", "uploaded: " + JSON.stringify(s));
  expect((await txt(laptop, "journalH")) === "1 reflection", "journal shows note");
  step("tick and reflection saved to the account and shown in the journal");
  { // pace: reading days before today are due (today counts once it's a reading day that's over); 1 day read
    const due = p.kind === "read" ? p.idx : Math.min(p.idx, 260), want = 1 < due ? "▼ " + (due - 1) + " behind" : "On track";
    const st = await laptop.locator("#stats .v").allInnerTexts();
    expect(st[0] === "1" && st[1] === "259" && st[2] === want, "stats " + JSON.stringify(st) + " want " + want);
    step("Days read 1 · Days left 259 · Pace " + want);
  }
  await laptop.screenshot({ path: shots + "/fd-en-dark.png", fullPage: true });

  const phone = await device({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", isMobile: true }, true);
  await waitText(phone, "sync", "Synced");
  await phone.waitForFunction(() => document.getElementById("h1").textContent.includes("twice"));
  expect(await phone.locator("#d-0").isChecked() && (await txt(phone, "journal")).includes("Light in the beginning"), "phone got tick + note");
  step("phone: quiet sign-in loads the same settings, tick and reflection");
  await phone.click("#d-1"); await phone.click("#d-0"); await phone.waitForTimeout(400); // tick day 2, untick day 1
  s = saved();
  expect(s.days[1].done && !s.days[0].done && s.days[0].note === "Light in the beginning", "phone changes saved: " + JSON.stringify(s.days));
  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow <= 0, "phone horizontal overflow " + overflow);
  step("phone tick and untick saved (note kept); no sideways scroll at 390px");

  await laptop.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await laptop.waitForFunction(() => !document.getElementById("d-0").checked && document.getElementById("d-1").checked, null, { timeout: 5000 });
  step("laptop picks up the phone's untick and tick (the untick isn't undone by the laptop's older copy)");

  await phone.click("#lang"); await phone.click("#theme");
  const order = await phone.evaluate(() => { // Arabic range must read 1 then 3 left-to-right
    const el = document.querySelector("#today .pass .t"), tn = [...el.childNodes].find(n => n.nodeType === 3), s = tn.textContent;
    const at = ch => { const i = s.indexOf(ch), r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + 1); return r.getBoundingClientRect().x; };
    const m = /(\d+)–(\d+)/.exec(s); return m ? at(m[1][0]) < at("–") && at("–") < at(m[2][0]) : null;
  });
  expect(order !== false, "Arabic range displayed reversed");
  expect(await phone.evaluate(() => document.documentElement.dir) === "rtl", "rtl");
  step("Arabic: page is right-to-left and chapter ranges read in the right order" + (order === null ? " (today is a single chapter)" : ""));
  await phone.screenshot({ path: shots + "/fd-ar-light-phone.png", fullPage: true });

  await laptop.click("#signout"); await laptop.click("#d-3"); await laptop.waitForTimeout(300);
  expect(!saved().days[3] && await laptop.isVisible("#gate") && !(await laptop.isChecked("#d-3")), "tick after sign-out");
  await laptop.click("#gateClose");
  step("after sign out, a tick asks to sign in again and isn't made");
  await laptop.click("#signin #gsi"); await waitText(laptop, "sync", "Synced");
  await laptop.click("#reset"); await laptop.click("#reset"); await laptop.waitForTimeout(300);
  expect(saved() === null && (await txt(laptop, "journalH")) === "No reflections yet", "start over deletes cloud copy");
  step("start over (two taps) clears this device and deletes the synced copy");

  expect(!errors.length, "page errors: " + errors.join(" | "));
  step("no page errors"); console.log("FIVE-DAY-PLAN E2E PASS");
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { await browser.close(); server.close(); }
