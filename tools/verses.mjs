// Collects every verse reference a book's data uses and writes just those Smith & Van Dyke verses
// for the tooltips, so the page does not carry the whole Bible.
// Usage: node tools/verses.mjs paul   (reads books/paul/data/*.json, writes books/paul/data/avd-verses.json)
import fs from "node:fs";
import path from "node:path";
import { chapter } from "./avd.mjs";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const slug = process.argv[2];
if (!slug) { console.log("Usage: node tools/verses.mjs <book>"); process.exit(1); }
const dir = path.join(ROOT, "books", slug, "data");
const RX = /\b((?:[1-3])?[A-Z]{2,3}) (\d+)(?::(\d+)(?:-(\d+)(?::(\d+))?)?)?\b/g;
const need = {};
const add = (bk, ch, a, b) => { const k = (need[bk] ??= {}); const r = (k[ch] ??= [a, b]); r[0] = Math.min(r[0], a); r[1] = Math.max(r[1], b); };
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".json") || f === "avd-verses.json" || f === "basemap.json") continue;
  const text = fs.readFileSync(path.join(dir, f), "utf8");
  for (const m of text.matchAll(RX)) {
    const [, bk, c, v1, v2, v3] = m;
    let vs; try { vs = chapter(bk, +c); } catch { continue; }
    if (!v1) { add(bk, +c, 1, vs.length); continue; }
    if (v3) { add(bk, +c, +v1, vs.length); add(bk, +v2, 1, +v3); }
    else add(bk, +c, +v1, v2 ? +v2 : +v1);
  }
}
const out = {};
for (const [bk, chs] of Object.entries(need)) for (const [c, [a, b]] of Object.entries(chs)) {
  const vs = chapter(bk, +c);
  (out[bk] ??= {})[c] = { o: a, v: vs.slice(a - 1, b).map(t => t.replace(/[‎‏]/g, "").trim()) };
}
fs.writeFileSync(path.join(dir, "avd-verses.json"), JSON.stringify(out));
console.log(Object.entries(out).map(([b, c]) => `${b} ${Object.keys(c).length}`).join(", "));
