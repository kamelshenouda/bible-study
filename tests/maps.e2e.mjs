// Browser test for the Bible Maps page: opening, choosing a map, remembering it, Back, the old places kept, and a failed load.
// Usage: node tools/build.mjs maps && NODE_PATH=$(npm root -g) node tests/maps.e2e.mjs [part of a test's name]
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist"), OUT = path.join(ROOT, "tests", "out");
const TYPE = { ".js": "text/javascript", ".webp": "image/webp", ".html": "text/html" };
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  r.setHeader("content-type", TYPE[path.extname(f)] || "text/plain"); r.end(fs.readFileSync(f));
}).listen(0);
const base = `http://localhost:${srv.address().port}/maps/`;
fs.mkdirSync(OUT, { recursive: true });
const MAPS = JSON.parse(fs.readFileSync(path.join(ROOT, "books/maps/book.json"))).maps;
const names = Object.fromEntries(MAPS.map(m => { const c = JSON.parse(fs.readFileSync(path.join(ROOT, "books", m, "book.json"))); return [m, { en: c.title, ar: c.titleAr }]; }));
const b = await chromium.launch();

async function open(size, saved = {}, q = "") {
  const ctx = await b.newContext({ viewport: size, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await ctx.addInitScript(s => { if (!localStorage.getItem("seeded")) { localStorage.setItem("seeded", 1); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); } }, saved);
  ctx.setDefaultTimeout(6000);
  const p = await ctx.newPage(); p.errs = [];
  p.on("pageerror", e => p.errs.push(e.message));
  await p.goto(base + q); await p.waitForSelector("#mapbtn");
  return p;
}
const name = p => p.locator("#mapbtn").innerText();
const pick = async (p, m) => { await p.click("#mapbtn"); await p.click(`[data-map=${m}]`); await p.waitForFunction(m => document.querySelector(`[data-map=${m}]`)?.getAttribute("aria-checked") === "true", m); };
const flow = {
  async "choosing, remembering and Back"() {
    const p = await open({ width: 1280, height: 860 }, {}, "?map=jesus");
    assert.equal(await name(p), names.jesus.en);
    assert.ok(await p.locator("#gview").isVisible());
    await p.click("#next"); await p.click("#next");
    await pick(p, "paul");
    assert.equal(await name(p), names.paul.en);
    assert.match(p.url(), /map=paul/);
    assert.equal(await p.locator("#gview").isVisible(), false);
    assert.equal(await p.locator("#mapmenu").isVisible(), false);
    assert.match(await p.locator("#card").innerText(), /Jerusalem/);
    assert.match(await p.title(), /Paul/);
    await p.goBack(); await p.waitForFunction(n => document.querySelector("#mapbtn").innerText === n, names.jesus.en);
    assert.ok(await p.locator("#gview").isVisible());
    await pick(p, "paul"); await p.goto(base); await p.waitForSelector("#mapbtn");
    assert.equal(await name(p), names.paul.en, "opens on the last map used");
    assert.deepEqual(p.errs, []);
  },
  async "the place kept from the old pages"() {
    const p = await open({ width: 1280, height: 860 }, { "paul-part": "j3", "paul-lang": "ar", "paul-theme": "light", "jesus-view": "LUK" }, "?map=paul");
    assert.equal(await name(p), names.paul.ar);
    assert.equal(await p.locator('#parts [aria-selected="true"]').getAttribute("data-id"), "j3");
    assert.equal(await p.evaluate(() => document.documentElement.dataset.theme + document.documentElement.dir), "lightrtl");
    await pick(p, "jesus");
    assert.equal(await p.locator('#gview [aria-pressed="true"]').getAttribute("data-g"), "LUK");
    assert.deepEqual(p.errs, []);
  },
  async "other people's journeys, one by one"() {
    const every = (p) => p.evaluate(() => {
        const out = [];
        for (const one of PARTS) { selectPart(one.id);
          (part.stops || []).forEach((s, i) => { go(i, false); const l = s.also || [];
            const chips = document.querySelectorAll("#card [data-also]").length, names = document.querySelectorAll("#pins .xl.in").length;
            const want = l.reduce((n, x) => n + (x.k === "mark" ? 0 : x.k === "look" ? 4 : 1), 0);
            if (chips !== l.length || names !== want) out.push([s.id, chips, names]);
            for (const x of l) { if (!x.who || !x.whoAr || !(x.s < s.scenes.length)) out.push([s.id, "words"]); for (const id of alsoIds(x)) if (!PLACES[id]) out.push([s.id, id]); }
          }); }
        return out;
      });
    await Promise.all(["paul", "jesus"].flatMap(m => ["en", "ar"].map(async lang => {
      const p = await open({ width: 1280, height: 860 }, { "maps-lang": lang }, "?map=" + m);
      assert.deepEqual(await every(p), [], m + " " + lang); assert.deepEqual(p.errs, []);
    })));
    for (const g of ["MAT", "MRK", "LUK", "JHN"]) { // one Gospel: only what it tells, each under its own scene
      const p = await open({ width: 1280, height: 860 }, { "jesus-view": g }, "?map=jesus");
      assert.deepEqual(await every(p), [], g);
      const lost = await p.evaluate(g => PARTS.flatMap(o => { const w = viewPart(o); return (w.stops || []).flatMap(s => { const full = o.stops.find(x => x.id === s.id);
        const told = full.scenes.filter(sc => refsOf(sc).some(r => r.startsWith(g + " ")));
        const want = (full.also || []).filter(x => told.includes(full.scenes[x.s])).map(x => x.who + "|" + full.scenes[x.s].t), got = (s.also || []).map(x => x.who + "|" + told[x.s].t);
        return JSON.stringify(want) === JSON.stringify(got) ? [] : [s.id]; }); }), g);
      assert.deepEqual(lost, [], g);
    }
    for (const lang of ["en", "ar"]) {
      const p = await open({ width: 1280, height: 860 }, { "maps-lang": lang }, "?map=abram");
      assert.deepEqual(await every(p), []);
      await p.evaluate(() => { selectPart("egypt"); go(3, false); });
      assert.equal(await p.locator("#also .xa").count(), 5); // Lot's journey and the four directions
      await p.click('#card [data-also="3:1"]');
      assert.equal(await p.locator("#also .xa").count(), 1, "only Lot's journey");
      await p.click("#next");
      assert.equal(await p.locator("#also .xa").count(), 0);
      assert.deepEqual(p.errs, []);
    }
    const p = await open({ width: 1280, height: 860 }, {}, "?map=abram"); // with motion: each is drawn after Abram's own route
    await p.emulateMedia({ reducedMotion: "no-preference" }); await p.reload(); await p.waitForSelector("#mapbtn"); await p.waitForTimeout(900);
    await p.evaluate(() => { selectPart("egypt"); }); await p.waitForTimeout(900); await p.evaluate(() => { go(2, false); go(3, true); });
    assert.equal(await p.locator("#pins .xl.in").count(), 0);
    await p.waitForFunction(() => document.querySelectorAll("#pins .xl.in").length === 6 && ALSO.every(a => a.paths.every(q => q.done)));
    assert.deepEqual(p.errs, []);
  },
  async "the arrows go on to the next trip"() {
    for (const m of MAPS) {
      const p = await open({ width: 390, height: 844 }, {}, "?map=" + m);
      const now = () => p.evaluate(() => [base.id, cur, part.stops.length]);
      const ids = await p.evaluate(() => PARTS.filter(x => !x.soon).map(x => x.id));
      assert.ok(await p.locator("#prev").isDisabled(), "nothing before the first trip");
      for (let i = 0; i < ids.length; i++) {
        assert.deepEqual((await now()).slice(0, 2), [ids[i], 0]);
        await p.evaluate(() => go(part.stops.length - 1, false));
        assert.equal(await p.locator("#next").isDisabled(), i === ids.length - 1);
        if (i < ids.length - 1) await p.click("#next");
      }
      await p.evaluate(() => go(0, false)); await p.click("#prev");
      const [id, c, n] = await now(); assert.deepEqual([id, c], [ids[ids.length - 2], n - 1], "back to the end of the trip before");
      assert.deepEqual(p.errs, []);
    }
    const p = await open({ width: 390, height: 844 }, { "jesus-view": "MRK" }, "?map=jesus"); // a Gospel that skips some parts never lands on an empty one
    for (let k = 0; k < 20 && await p.locator("#next").count(); k++) { await p.evaluate(() => go(part.stops.length - 1, false)); if (await p.locator("#next").isDisabled()) break; await p.click("#next"); assert.ok(await p.evaluate(() => !!part.stops)); }
    assert.deepEqual(p.errs, []);
  },
  async "a map that does not load"() {
    const p = await open({ width: 1280, height: 860 }, {}, "?map=jesus");
    await p.route("**/paul/data.js*", r => r.abort()); // only in this test's own page
    await p.click("#mapbtn"); await p.click("[data-map=paul]"); await p.waitForSelector("#again");
    assert.equal(await name(p), names.jesus.en);
    await p.unroute("**/paul/data.js*"); await p.click("#again");
    await p.waitForFunction(n => document.querySelector("#mapbtn").innerText === n, names.paul.en);
    assert.deepEqual(p.errs, []);
  },
  async "keyboard, and an unknown map in the address"() {
    const p = await open({ width: 1280, height: 860 }, {}, "?map=nobody");
    assert.equal(await name(p), names[MAPS[0]].en);
    await p.focus("#mapbtn"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter");
    await p.waitForFunction(n => document.querySelector("#mapbtn").innerText === n, names[MAPS[1]].en);
    assert.equal(await p.evaluate(() => document.activeElement.id), "mapbtn");
    await p.keyboard.press("ArrowDown"); await p.keyboard.press("Escape");
    assert.equal(await p.locator("#mapmenu").isVisible(), false);
  },
};
// every stop of every part of every map, in both languages
for (const l of ["en", "ar"]) for (const m of MAPS) flow[`walk: ${m} ${l}`] = async () => {
  const p = await open({ width: 1280, height: 860 }, { "maps-lang": l }, `?map=${m}`);
  assert.equal(await name(p), names[m][l]);
  for (const id of await p.locator("#parts button").evaluateAll(x => x.map(e => e.dataset.id))) {
    await p.click(`#parts [data-id=${id}]`);
    assert.ok(await p.locator(".st").count(), id);
    assert.ok(!/undefined|NaN/.test(await p.locator("main").innerText()), id);
    for (let i = 0; i < 40 && await p.evaluate(() => cur < part.stops.length - 1); i++) {
      await p.click("#next");
      assert.ok(!/undefined|NaN/.test(await p.locator("#card").innerText()), `${id} stop ${i + 2}`);
    }
  }
  assert.deepEqual(p.errs, []);
};
for (const [n, size, l, t] of [["phone", { width: 390, height: 844 }, "en", "dark"], ["phone-ar", { width: 390, height: 844 }, "ar", "light"], ["narrow", { width: 320, height: 640 }, "en", "dark"], ["desktop", { width: 1280, height: 800 }, "en", "light"], ["desktop-ar", { width: 1280, height: 800 }, "ar", "dark"], ["tablet", { width: 768, height: 1000 }, "ar", "dark"]])
  flow[`look: ${n}`] = async () => {
    const p = await open(size, { "maps-lang": l, "maps-theme": t }, "?map=paul");
    await p.waitForLoadState("networkidle"); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, "nothing wider than the screen");
    await p.screenshot({ path: path.join(OUT, `maps-${n}.png`) });
    for (const id of await p.locator("#parts button").evaluateAll(x => x.map(e => e.dataset.id))) { // the trips: above the map, one row, the chosen one in sight
      await p.evaluate(id => selectPart(id), id);
      const t = await p.locator(`#parts [data-id=${id}]`).boundingBox(), m = await p.locator("#mapbox").boundingBox();
      assert.ok(t.x >= 0 && t.x + t.width <= size.width && t.y + t.height <= m.y, `${id} in sight above the map`);
    }
    await p.evaluate(() => scrollTo(0, 1500)); await p.locator("#parts button").last().click(); await p.locator("#parts button").first().click();
    assert.equal(await p.evaluate(() => scrollY), 0, "a trip chosen while reading below opens at its map");
    await p.click("#mapbtn"); await p.waitForTimeout(100);
    const m = await p.locator("#mapmenu").boundingBox(); assert.ok(m.x >= 0 && m.x + m.width <= size.width, "menu inside the screen");
    await p.screenshot({ path: path.join(OUT, `maps-${n}-menu.png`) });
    if (size.width < 600) { await p.keyboard.press("Escape"); await p.mouse.click(size.width / 2, size.height * .45); await p.click("[data-z=look]"); assert.equal(await p.evaluate(() => document.documentElement.dataset.map), "clean"); }
    assert.deepEqual(p.errs, []);
  };
let bad = 0;
await Promise.all(Object.entries(flow).filter(([n]) => n.includes(process.argv[2] || "")).map(async ([n, f]) => { try { await f(); console.log("ok   " + n); } catch (e) { bad++; console.log("FAIL " + n + "\n     " + e.message); } }));
await b.close(); srv.close();
process.exit(bad ? 1 : 0);
