// Prepares Kamel's own Wiersbe commentaries for the Study Notes (/five-day-plan/): each book → his pages for each Bible chapter.
// The books are copyrighted: their text never goes into git, and never onto a page. What leaves this tool is encrypted with
// WIERSBE_KEY, and only the site's server (api/_wiersbe.js) can read it again. See books/five-day-plan/NOTES.md.
//   node tools/wiersbe.mjs <folder with "NT Books" and "OT Books">            what is found for every chapter
//   node tools/wiersbe.mjs <folder> show ACT 12                               his pages for one chapter
//   WIERSBE_KEY=… node tools/wiersbe.mjs <folder> pack out.json               the encrypted chapters, { "ACT.12": "…" }
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { USFM } from "./avd.mjs";
import Five from "../books/five-day-plan/src/fiveday.cjs";
import { seal } from "../api/_wiersbe.js";

const BOOKS = [...Five.OT, ...Five.NT].map((b, i) => ({ code: USFM[i], en: b[0], n: b[2] })), byName = new Map(BOOKS.map(b => [b.en, b]));
byName.set("Psalm", byName.get("Psalms")); byName.set("Song of Songs", byName.get("Song of Solomon")); byName.set("Song of Solomon", byName.get("Song of Solomon") || BOOKS[21]);
const D = "[–—-]";
// Chapters named in a reference such as "4:25—6:8", "29—31", "20; 21:22–34", "8:15–19". `bare`: a number alone is a chapter.
export function chaptersIn(ref, max, bare) {
  const out = new Set(); let last = 0;
  for (const part of ref.split(/[;,]/)) {
    const m = new RegExp(`^\\s*(\\d+)(?::(\\d+)[a-f]*)?(?:\\s*${D}+\\s*(\\d+)(?::(\\d+)[a-f]*)?)?\\s*$`).exec(part); if (!m) { last = 0; continue; }
    const a = +m[1]; let b = a; if (!m[2] && (last || !bare)) continue; // "9:1, 7": 7 is a verse
    if (m[3] && (m[4] || !m[2])) b = +m[3];
    if (a >= 1 && b >= a && b <= max) for (let c = a; c <= b; c++) out.add(c);
    last = m[2] ? a : 0;
  }
  return out;
}
const names = [...byName.keys()].sort((a, b) => b.length - a.length).map(s => s.replace(/ /g, "\\s"));
const REF = new RegExp(`(${names.join("|")})\\s+(\\d[\\d:;,\\s–—-]*[a-f]?\\d*)`, "g");
// { code: Set(chapters) } from a title line
function titleRefs(s, main) {
  const out = {}, add = (b, l) => { if (l.size) { out[b.code] = out[b.code] || new Set(); l.forEach(c => out[b.code].add(c)); } };
  for (const m of s.matchAll(REF)) add(byName.get(m[1].replace(/\s/g, " ")), chaptersIn(m[2].replace(/[\s;,–—-]+$/, ""), byName.get(m[1].replace(/\s/g, " ")).n, true));
  for (const m of s.matchAll(/(\d+:\d+[\d:;,\s–—-]*)/g)) if (!Object.keys(out).length) add(main, chaptersIn(m[1].replace(/[\s;,–—-]+$/, ""), main.n, true));
  return out;
}
// The scan's own faults: words cut at a line's end, and doubled spaces.
const mend = s => s.replace(/\u00ad\s*/g, "").replace(/\s+/g, " ").trim();
const HEAD = /^(.{2,75}?)\s*\(((?:[1-3]?\s?[A-Z][a-z]+\.?\s)?\d+(?::\d+)?[a-f]?[\d:;,\s–—a-f-]*(?:;?\s(?:[Ss]ee\s)?[12]\s(?:Chron|Kings|Sam)[^()]{0,80})?)\)\s*(.*)$/s;

// What the titles alone don't say: units whose title line was lost or scrambled in the scan ("book: words in the title" → chapters).
const FIX = [
  ["LEV", /THE SACRIFICES AND THE SAVIOR/, { LEV: [1, 7] }], ["LEV", /A KINGDOM OF PRIESTS/, { LEV: [8, 10] }], ["LEV", /CLEANLINESS AND GODLINESS/, { LEV: [11, 12] }], ["LEV", /THE GREAT PHYSICIAN/, { LEV: [13, 15] }], ["LEV", /HOLINESS IS A PRACTICAL/, { LEV: [17, 20] }],
  ["JOS", /WE HAVE MET THE ENEMY/, { JOS: [9, 12] }], ["1SA", /THE KING IS DEAD/, { "1SA": [28, 28, 31], "1CH": [10] }], ["EST", /GOD KEEPS HIS PROMISES/, { EST: [9, 10] }], ["1CO", /^Chapter 5$/, { "1CO": [5, 6] }],
  ["1KI", /^Chapter 4$/, { "1KI": [8, 9], "2CH": [5, 7] }], ["1KI", /AHAB, THE SLAVE OF SIN/, { "1KI": [20, 22], "2CH": [17, 20] }], ["2SA", /DAVID’S LEGACY/, { "1CH": [22, 29] }], ["MAT", /^Chapter 1$/, {}], ["ACT", /^Jerusalem the center/, { ACT: [1, 1] }],
];
// A psalm he sends the reader elsewhere for ("For commentary, see those psalms") or treats with the one before.
const SAME = { "PSA.43": ["PSA.42"], "PSA.53": ["PSA.14"], "PSA.70": ["PSA.40"], "PSA.108": ["PSA.57", "PSA.60"] };
export function units(md, main) {
  const out = []; let u = null, s = null;
  for (const raw of md.split(/\n\s*\n/)) {
    const line = mend(raw); if (!line) continue;
    if (/^#\s/.test(line)) { u = { title: "", refs: {}, list: [] }; out.push(u); s = null; continue; }
    if (/^###\s*Notes/i.test(line)) { s = { drop: true }; continue; }
    if (/^##\s/.test(line)) { const t = line.replace(/^#+\s*/, ""); u = { title: t, refs: titleRefs(t.replace(/^Chapter \d+$/, ""), main), list: [] }; out.push(u); s = null; continue; }
    if (!u) { u = { title: "", refs: {}, list: [] }; out.push(u); }
    if (/^INTERLUDE: Genesis 38/.test(line)) { s = { h: "Judah and Tamar", ref: "38", ch: new Set([38]), text: "" }; u.list.push(s); continue; }
    if (/^Notes 1 /.test(line)) { s = { drop: true }; continue; }
    // Page headers and outline scraps that fell between the paragraphs. One may be the lost reference of this unit.
    if (line.length < 70 && !/[.!?”"’]$/.test(line)) { const r = titleRefs(line, main); if (!Object.keys(u.refs).length && u.list.length < 3) u.refs = r; if (/^Chapter \d+$/.test(u.title) && /[A-Z]{4}/.test(line) && !/[a-z]/.test(line)) u.title = line; continue; }
    const m = HEAD.exec(line), own = m && m[3] && !/[.!?]["”]?\s/.test(m[1]) && !/\b(see|cf|vv?)\b\.?/i.test(m[1]) && /^[“"‘’A-Z0-9]/.test(m[1]);
    const ch = own ? chaptersIn(m[2].replace(/^[^\d]+(?=\d)/, "").replace(/;?\s(?:[Ss]ee\s)?[12]\s[A-Z].*$/, ""), main.n, true) : new Set();
    if (own && ch.size && !/^[1-3]?\s?[A-Z][a-z]+\.?\s\d/.test(m[2])) { s = { h: m[1], ref: m[2].replace(/([:;,–—])\s+(?=\d)/g, "$1").trim(), ch, text: m[3] }; u.list.push(s); continue; }
    if (s && s.drop) { if (line.length < 400) continue; s = null; }
    if (s) s.text += " " + line; else { s = { h: "", ref: "", ch: new Set(), text: line }; u.list.push(s); }
  }
  for (const x of out) for (const [code, re, refs] of FIX) if (code === main.code && re.test(x.title)) x.refs = Object.fromEntries(Object.entries(refs).map(([k, [a, b = a, ...more]]) => [k, new Set([...Array.from({ length: b - a + 1 }, (_, i) => a + i), ...more])]));
  return out.filter(x => x.list.length);
}
// → Map("ACT.12" → [{ t: his chapter's title, h: section heading, ref, text }])
export function read(dir) {
  const all = new Map(), put = (code, c, x) => { const k = `${code}.${c}`; if (!all.has(k)) all.set(k, []); all.get(k).push(x); };
  for (const sub of ["OT Books", "NT Books"]) for (const f of fs.readdirSync(path.join(dir, sub)).filter(f => /\.md$/.test(f)).sort()) {
    const main = byName.get(/ - (.*?)(?: and .*)?\.md$/.exec(f)[1]); if (!main) throw new Error("unknown book " + f);
    for (const u of units(fs.readFileSync(path.join(dir, sub, f), "utf8"), main)) {
      const own = u.refs[main.code] || new Set(), t = (u.title.split(" — ").filter(x => /[A-Z]{3}/.test(x) && !/[a-z]/.test(x)).pop() || "").replace(/^\((.*)\)$/, "$1").replace(/\s*\(\d+\)$/, "");
      const whole = main.n === 1 || /^(SNG|LAM)$/.test(main.code); if (whole) for (let c = 1; c <= main.n; c++) own.add(c);
      const named = new Set([...own, ...u.list.flatMap(s => [...s.ch])]);
      for (const c of named) {
        const near = u.list.filter(s => s.ch.has(c) || whole), wide = own.has(c) && !u.list.some(s => s.ch.has(c)); // nothing marked for this chapter: the whole unit
        const intro = u.list.filter((s, i) => !s.h && i === 0 && !near.includes(s));
        for (const s of wide ? u.list : [...(own.has(c) ? intro : []), ...near]) put(main.code, c, { t, h: s.h, ref: s.ref, text: s.text });
      }
      // Chronicles is told beside Samuel and Kings: the unit belongs to its chapters too.
      for (const [code, set] of Object.entries(u.refs)) if (code !== main.code && /^[12]CH$/.test(code)) for (const c of set) for (const s of u.list) put(code, c, { t, h: s.h, ref: s.ref && `${main.en} ${s.ref}`, text: s.text });
      if (main.code === "PRO") for (const s of u.list) { // told by subject: a chapter gets the paragraphs that use its verses
        const by = new Map(); for (const m of s.text.matchAll(/(?<![A-Za-z]\.?\s)\b(\d+):\d+/g)) if (+m[1] <= 31 && !named.has(+m[1])) by.set(+m[1], [...(by.get(+m[1]) || []), m.index]);
        for (const [c, at] of by) { const cuts = []; for (const i of at) { const x = s.text.lastIndexOf(". ", Math.max(0, i - 350)) + 1, e = s.text.indexOf(". ", i + 250), y = e < 0 ? s.text.length : e + 1, l = cuts.at(-1); if (l && x <= l[1]) l[1] = Math.max(l[1], y); else cuts.push([x, y]); }
          put("PRO", c, { t, h: s.h, ref: "", text: cuts.map(([x, y]) => s.text.slice(x, y).trim()).join(" … ") }); }
      }
    }
  }
  for (const [k, from] of Object.entries(SAME)) all.set(k, [...(all.get(k) || []), ...from.flatMap(f => all.get(f) || [])]);
  return all;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir, what, a, b] = process.argv.slice(2), all = read(dir), size = k => all.get(k).reduce((n, s) => n + s.text.length, 0);
  if (what === "show") for (const s of all.get(`${a}.${b}`) || []) console.log(`\n[${s.t}] ${s.h} (${s.ref}) ${s.text.length}\n${s.text.slice(0, 160)} … ${s.text.slice(-80)}`);
  else if (what === "pack") {
    const key = process.env.WIERSBE_KEY || "", out = {}; for (const [k, v] of all) out[k] = seal({ s: v }, k, key);
    fs.writeFileSync(a, JSON.stringify(out)); console.log(all.size, "chapters,", (fs.statSync(a).size / 1e6).toFixed(1), "MB encrypted");
  } else {
    let miss = 0; for (const x of BOOKS) { const none = [], big = []; for (let c = 1; c <= x.n; c++) { const k = `${x.code}.${c}`; if (!all.has(k)) none.push(c); else if (size(k) < 1500) big.push(c + "!"); else if (size(k) > 90000) big.push(c + ":" + Math.round(size(k) / 1000) + "k"); } miss += none.length; if (none.length || big.length) console.log(x.en, "none:", none.join(" "), "| odd:", big.join(" ")); }
    const l = [...all.keys()].map(size).sort((p, q) => p - q); console.log(all.size, "chapters found,", miss, "missing; letters a chapter: middle", l[l.length >> 1], "largest", l.at(-1));
  }
}
