// Browser test of the three looks: real page + real sync handler; Google and Redis are faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan
//      NODE_PATH=$(npm root -g) node tests/five-day-plan-looks.e2e.mjs
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright");
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t", REFLECTION_EMAILS: "owner@example.com" });
const { makeHandler } = await import("../api/five-day-plan.js"), F = require("../books/five-day-plan/src/fiveday.cjs");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), html = fs.readFileSync(path.join(ROOT, "dist/five-day-plan/index.html"), "utf8");
if (!html.includes('"ours.apps.googleusercontent.com"')) throw new Error("Build with PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com first");
const TOKENS = Object.fromEntries(["owner", "guest"].map(n => [n, "h." + Buffer.from(JSON.stringify({ email: n + "@example.com", given_name: n })).toString("base64url") + ".s"])), db = new Map();
const handler = makeHandler(async (url, o = {}) => {
  if (url.includes("tokeninfo")) { const tk = decodeURIComponent(url.split("id_token=")[1]), who = Object.keys(TOKENS).find(k => TOKENS[k] === tk); return { ok: !!who, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: who, email: who + "@example.com", email_verified: "true", exp: String(Math.floor(Date.now() / 1000) + 3600) }) }; }
  const [c, k, v] = JSON.parse(o.body), result = c === "GET" ? db.get(k) ?? null : c === "SET" ? (db.set(k, v), "OK") : (db.delete(k), 1);
  return { ok: true, json: async () => ({ result }) };
});
const server = http.createServer((q, r) => { if (q.url.split("?")[0] === "/api/five-day-plan") return handler(q, r); if (q.url.startsWith("/api/")) { r.statusCode = 503; return r.end("{}"); } r.setHeader("Content-Type", "text/html"); r.end(html); }).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`, expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); }, step = n => console.log("✓", n);
// Began four weeks ago; reflections on days 1, 2 and 3.
const start = F.iso(F.addDays(F.nextSunday(new Date()), -28)), plan = JSON.stringify(F.cleanState({ start, nt: 1, on: true, st: 1, days: { 0: { done: true, note: "God spoke into the dark", t: 1 }, 1: { note: "Noah obeyed", t: 1 }, 2: { note: "Third day words", t: 1 } } }));
const saved = who => JSON.parse(db.get("five-day-plan:" + who));
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }), errors = [];
async function open(who, opts) {
  const { defaultBrowserType, ...o } = opts, c = await browser.newContext({ ...o, reducedMotion: "reduce", permissions: ["microphone"] });
  await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TOKENS[who])}}),30)},renderButton(){},disableAutoSelect(){}}}};` }));
  await c.route("https://fonts.googleapis.com/**", r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(e.message)); await p.goto(base); return p;
}
const lookOf = p => p.evaluate(() => document.documentElement.dataset.look || "0"), fits = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const pick = async (p, n) => { await p.click("#lkBtn"); await p.click(`#lkSheet [data-look="${n}"]`); };
const order = p => p.evaluate(() => [...document.querySelectorAll("#v-plan [id]")].map(e => e.id).filter(id => !/^lk/.test(id)).join(" "));
try {
  db.set("five-day-plan:owner", plan); db.set("five-day-plan:guest", plan);
  const g = await open("guest", devices["iPhone 13"]); await g.waitForFunction(() => /guest/i.test(document.getElementById("acct").textContent)); await g.waitForSelector("#today h2");
  expect(await lookOf(g) === "0" && !(await g.isVisible("#lkBtn")) && !(await g.locator("#lkBack button").count()) && await g.isVisible("#setup") && await g.locator("#tabbar button").count() === 2, "others keep today's design and see no switch");
  await g.context().close(); step("another signed-in reader keeps the current design, with no switch");

  for (const [name, opts] of [["phone", devices["iPhone 13"]], ["desktop", { viewport: { width: 1200, height: 900 } }]]) {
    db.set("five-day-plan:owner", plan);
    const p = await open("owner", opts); await p.waitForSelector("#lkBtn:visible"); expect(await lookOf(p) === "1", "the owner starts on look 1");
    await pick(p, 0); expect(await lookOf(p) === "0" && await p.isVisible("#setup"), "back to the current design");
    expect(!(await p.locator(".lkf").count()) && await p.locator("#tabbar button").count() === 2, "the current design is put back whole");
    const before = await order(p);
    // The current design keeps a way back to the looks.
    await p.click("#acct"); await p.click('#lkBack [data-look="1"]'); expect(await lookOf(p) === "1", "back to a look from the account menu");
    for (const L of [1, 2, 3]) {
      await pick(p, L); expect(await lookOf(p) === String(L) && await p.locator("#tabbar button").count() === 3 && await fits(p), "look " + L + " opens with three tabs");
      const was = await p.locator('#today .ck.on[data-part="o"], #today [data-part="o"][aria-pressed="true"], #today [data-part="o"][aria-checked="true"]').count();
      await p.click('#today [data-part="o"]'); const now = await p.locator('#today .ck.on[data-part="o"], #today [data-part="o"][aria-pressed="true"], #today [data-part="o"][aria-checked="true"]').count();
      expect(was !== now, `look ${L}: ticking a reading`);
      await p.click("[data-kpen] >> nth=0"); expect(await p.isVisible("#today .rich"), `look ${L}: the invitation opens the writing box`);
      await p.click('#today [data-a="vDone"]'); expect(!(await p.locator("#today .rich").count()), `look ${L}: Done closes an empty box`);
      await p.click('#tabbar [data-v="journal"]'); if (L === 3) { await p.click('[data-jb][aria-pressed="true"]'); expect(!(await p.locator('[data-jb][aria-pressed="true"]').count()), "look 3: tapping the chosen book again shows every book"); }
      if (L === 2) for (let n = 0; n < 3 && !(await p.locator('.ke[data-rk="1"]').count()); n++) await p.click(".kcal .kstep >> nth=0");
      await p.click('#journal [data-rk="1"] >> nth=-1'); expect((await p.textContent("#reader")).includes("Noah obeyed"), `look ${L}: the reader opens that reflection`);
      await p.click("#rPrev"); expect((await p.textContent("#reader")).includes("God spoke into the dark"), `look ${L}: earlier reflection`); await p.click("#rX");
      await p.click("#kFind"); await p.fill("#jq", "noah"); await p.waitForFunction(() => document.querySelectorAll("#journal [data-rk]").length === 1); await p.click("#kFind");
      await p.click('#tabbar [data-v="plan"]'); for (const id of ["books", "life", "week", "year", "days"]) if (!(await p.locator(`[data-lk="${id}"][open]`).count())) await p.click(`[data-lk="${id}"]>summary`);
      expect(await p.isVisible("#weeks") && await fits(p), `look ${L}: every plan section opens`); await p.click('#tabbar [data-v="today"]');
    }
    await pick(p, 1); await p.click("[data-kmic] >> nth=0"); await p.waitForSelector("[data-a=vStop]"); step(name + ": three looks: tick, journal, search, reader, plan; the round microphone records");
    await p.reload(); expect(await lookOf(p) === "1", "the look is remembered at once"); await p.waitForSelector("#today h2");
    await pick(p, 0); expect(await order(p) === before, "after all looks, the current design is still whole");
    expect(["0", "1", "2"].every(d => saved("owner").days[d].note === JSON.parse(plan).days[d].note), "no reflection changed"); await p.context().close(); step(name + ": switching back restores the current design and changes no words");
  }
  expect(!errors.length, "no page errors: " + errors.join("; ")); console.log("ALL OK");
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await browser.close(); server.close(); }
