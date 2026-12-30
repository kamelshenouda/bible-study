// Turns a book's data/names.txt (every name of a family, written as an outline) into data/names.json for its page,
// and checks that each name is in the Smith & Van Dyke verse given for it.
// Usage: node tools/names.mjs adam-to-jesus [--left "1CH 1-9"]   (--left shows what is left of those chapters without the names)
//
// The outline: two spaces deeper = a child. "A > B" = B is A's child, "A, B" = brothers and sisters.
//   Name=الاسم   #id gives a name an id   @GEN 5:3 is the verse of the names before it (@5:4 keeps the book)
//   ~Name  the names in between are not given   ^Name  a people, not one person   >> id  what follows are that person's children
import fs from "node:fs";
import path from "node:path";
import { chapter } from "./avd.mjs";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const plain = s => s.replace(/[\u064B-\u0652\u200E\u200F]/g, "").replace(/[أإآ]/g, "ا");
export function parse(src) {
  const rows = [], ids = new Set(); let stack = [], base = null, book = "GEN", last = null, n = 0;
  for (const [i, raw] of src.split("\n").entries()) {
    const line = raw.replace(/\s+$/, ""); if (!line || line.startsWith("#")) continue;
    if (line.startsWith(">> ")) { base = line.slice(3).trim(); if (!ids.has(base)) throw Error(`line ${i + 1}: no #${base} yet`); stack = []; continue; }
    const depth = line.match(/^ */)[0].length / 2; stack.length = Math.min(stack.length, depth);
    if (depth && !stack[depth - 1]) throw Error(`line ${i + 1}: no parent`);
    let p = depth ? stack[depth - 1] : base, wait = [], me = null;
    for (const [sep, part] of [...(", " + line.trim()).matchAll(/(, | > )(.+?)(?=, | > |$)/g)].map(m => [m[1], m[2]])) {
      const m = part.match(/^([~^]*)([^=]+)=([^#@]+?)(?: #([\w-]+))?(?: @(?:(\w{3}) )?(\d+:[\d-]+))?$/); if (!m) throw Error(`line ${i + 1}: ${part}`);
      if (sep === " > ") p = me;
      me = m[4] || "n" + ++n; if (ids.has(me)) throw Error(`line ${i + 1}: #${me} twice`); ids.add(me);
      const row = { id: me, p, en: m[2], ar: m[3], v: last, k: (m[1].includes("~") ? 1 : 0) + (m[1].includes("^") ? 2 : 0), line: i + 1 };
      rows.push(row); wait.push(row);
      if (m[6]) { book = m[5] || book; last = `${book} ${m[6]}`; for (const r of wait) r.v = last; wait = []; }
    }
    stack[depth] = me;
  }
  return rows;
}
const verse = r => { const [, b, c, a, z] = r.match(/^(\w+) (\d+):(\d+)(?:-(\d+))?$/); return plain(chapter(b, +c).slice(a - 1, +(z || a)).join(" ")); };
const slug = process.argv[2];
if (slug && import.meta.url === "file://" + process.argv[1]) {
  const dir = path.join(ROOT, "books", slug, "data"), rows = parse(fs.readFileSync(path.join(dir, "names.txt"), "utf8"));
  let bad = 0;
  for (const r of rows) if (!verse(r.v).includes(plain(r.ar))) {
    const [, b, c] = r.v.match(/^(\w+) (\d+)/), at = chapter(b, +c).map((t, i) => plain(t).includes(plain(r.ar)) ? i + 1 : 0).filter(Boolean);
    bad++; console.log(`line ${r.line}: ${r.en}=${r.ar} is not in ${r.v}${at.length ? ` (it is in ${c}:${at})` : ""}`);
  }
  console.log(`${rows.length} names, ${bad} not in their verse`);
  const ch = process.argv[process.argv.indexOf("--left") + 1];
  if (process.argv.includes("--left")) {
    const [, b, a, z] = ch.match(/^(\w+) (\d+)(?:-(\d+))?$/);
    for (let c = +a; c <= +(z || a); c++) chapter(b, c).forEach((t, i) => {
      let s = plain(t); const here = rows.filter(r => { const m = r.v.match(/^(\w+) (\d+):(\d+)(?:-(\d+))?$/); return m[1] === b && +m[2] === c; }).map(r => plain(r.ar)).sort((x, y) => y.length - x.length);
      for (const w of here) s = s.replaceAll(w, "·"); console.log(`${c}:${i + 1} ${s}`); });
  }
  if (bad) process.exitCode = 1;
  else fs.writeFileSync(path.join(dir, "names.json"), "[\n" + rows.map(r => JSON.stringify([r.id, r.p || "", r.en, r.ar, r.v, ...(r.k ? [r.k] : [])])).join(",\n") + "\n]\n");
}
