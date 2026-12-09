// Checks that every commentary heading and quote used on a page appears word for word in the commentary text.
// The commentary texts are copyrighted books, so they stay out of git: keep them in commentary/ (see CLAUDE.md).
// Usage: node tools/check-quotes.mjs [book]
import fs from "node:fs";
import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const only = process.argv[2];
let failed = 0, checked = 0;
for (const d of fs.readdirSync(path.join(ROOT, "books"))) {
  if (only && only !== d) continue;
  const cfgPath = path.join(ROOT, "books", d, "book.json");
  if (!fs.existsSync(cfgPath)) continue;
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  for (const c of cfg.commentary || []) {
    const src = path.join(ROOT, c.source);
    if (!fs.existsSync(src)) { console.log(`skip ${d}: ${c.source} not found (put your copy there to check quotes)`); continue; }
    const text = fs.readFileSync(src, "utf8").replace(/\s+/g, " ").toLowerCase();
    const W = JSON.parse(fs.readFileSync(path.join(ROOT, "books", d, c.data), "utf8"));
    const test = (label, s) => {
      for (let part of s.split("…")) {
        part = part.trim().replace(/^[“"]|[”"]$/g, "").trim();
        if (!part) continue;
        checked++;
        if (!text.includes(part.toLowerCase())) { failed++; console.log(`MISSING  ${d} ${label}: ${part}`); }
      }
    };
    for (const [id, ws] of Object.entries(W.m || {})) for (const w of [ws].flat()) {
      test(id + " quote", w.q);
      // headings: split "A (1:1) · B: sub" into its heading phrases, dropping verse refs
      w.sec.split("·").forEach(h => h.replace(/\(.*?\)/g, "").split(":").map(x => x.trim()).filter(Boolean).forEach(x => test(id + " heading", x)));
    }
    for (const [k, ch] of Object.entries(W.ch || {})) test("chapter " + k, ch.en.replace(/[“”]/g, ""));
    if (W.review) { test("review title", W.review.t); test("review quote", W.review.q); W.review.traits.forEach(t => test("trait", t.t)); }
  }
}
console.log(`${checked} phrases checked, ${failed} missing`);
process.exit(failed ? 1 : 0);
