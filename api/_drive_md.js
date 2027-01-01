// The Drive backup's files: a reflection or a personal entry → a Markdown file someone can read and edit, and back again.
// Google Docs edits .md files too, and rewrites them in its own style: "*" for bullets, backslashes, single line breaks
// lost. So the file has only headings, bullets and paragraphs, and reading it back depends on nothing else.
import F from "../books/five-day-plan/src/fiveday.cjs";
import { USFM, chapter } from "../tools/avd.mjs";

const L = {
  en: { own: "My own words", refl: "My reflections", sawIn: "What I saw in", saw: "What I saw", me: "For me", study: "Study Notes", principle: "Kingdom Principle", apply: "In my life", connect: "Connected to Day", journal: "Connected to my personal journal", live: "I need God's help to live this out", question: "A question to think about", ww: "Warren Wiersbe on my points", wwPlus: "He also saw, and I didn't mention", mine: "My notes", day: "Day", none: "Reflection", entry: "Entry" },
  ar: { own: "كلامي زي ما هو", refl: "تأملاتي", sawIn: "اللي شفته في", saw: "اللي شفته", me: "ليا أنا", study: "Study Notes", principle: "مبدأ الملكوت (Kingdom Principle)", apply: "تطبيقه على حياتي", connect: "مرتبط بتأمل يوم", journal: "مرتبط بيومياتي الشخصية", live: "محتاج ربنا يساعدني أعيش الكلام ده", question: "سؤال أفكر فيه", ww: "وارن ويرزبي عن النقط بتاعتي", wwPlus: "حاجات تانية شافها وأنا ماقلتهاش", mine: "ملاحظاتي", day: "يوم", none: "تأمل", entry: "يومياتي" },
};
const BOOKS = [...F.OT, ...F.NT];
const plain = s => String(s || "").replace(/[\u2066-\u2069\u200e\u200f]/g, "").replace(/\s+/g, " ").trim();
const put = s => plain(s).replace(/[\\*_]/g, "\\$&").replace(/^(#|[-+>]\s|\d+[.)]\s)/, "\\$1");
const bold = s => put(s).replace(/\\\*\\\*(.+?)\\\*\\\*/g, "**$1**"); // words underlined on a photographed page
const get = s => plain(String(s).replace(/&nbsp;/g, " ").replace(/\\([\\`*_{}[\]()#+\-.!>~|<&])/g, "\u0001$1").replace(/(^|[^\u0001])\*{1,3}/g, "$1").replace(/\u0001/g, ""));
const head = s => put(F.noStop(plain(s))); // titles and headings end without a full stop, in the file as in the app
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const label = s => get(s).replace(/[:：]\s*$/, "").toLowerCase();
const is = (s, k) => label(s) === L.en[k].toLowerCase() || label(s) === L.ar[k].toLowerCase();
const after = (s, k) => { for (const l of ["en", "ar"]) { const p = L[l][k].toLowerCase(), t = get(s); if (t.toLowerCase().startsWith(p) && /^($|[\s:：])/.test(t.slice(p.length))) return t.slice(p.length).replace(/^\s*[:：]?\s*/, ""); } return null; };

// ---------- verse references: "(Genesis 1:3-5)" at the end of a line ----------
const refText = (v, l) => v ? ` (${l === "ar" ? v.ar : v.en} ${v.ch}${v.from ? ":" + v.from + (v.to > v.from ? "-" + v.to : "") : ""})` : "";
// A verse as someone writes it in the editor, "Gen 1:3-5" or "التكوين 1:3" → the verse with its real text, or null
export function verseOf(s) {
  const m = /^(.*?\S)\s*(\d+(?:\s*[:.]\s*\d+(?:\s*[-–—]\s*\d+)?)?)$/u.exec(plain(s).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660)); if (!m) return null;
  const q = m[1].toLowerCase(), hit = BOOKS.filter(b => b[0].toLowerCase() === q || b[1] === q || b[1] === "ال" + q), near = hit.length ? hit : q.length > 2 ? BOOKS.filter(b => [b[0].toLowerCase(), b[1], b[1].replace(/^ال/, "")].some(n => n.startsWith(q))) : [];
  return near.length === 1 ? takeRef(`x (${near[0][0]} ${m[2].replace(/\s*\.\s*/, ":").replace("—", "-")})`)[1] : null;
}
function takeRef(s) {
  const m = /^(.*\S)\s*\(([^()]*?\S)\s+(\d+)(?:\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\)$/u.exec(s); if (!m) return [s, null];
  const i = BOOKS.findIndex(b => b[0].toLowerCase() === m[2].toLowerCase() || b[1] === m[2]), ch = +m[3], from = +m[4] || 0, to = +m[5] || from;
  if (i < 0 || ch < 1 || ch > BOOKS[i][2]) return [s, null];
  const [en, ar] = BOOKS[i], code = USFM[i]; if (!from) return [m[1], { code, ch, en, ar }];
  const vs = chapter(code, ch); if (from > vs.length || to < from || to > vs.length) return [s, null];
  return [m[1], { code, ch, from, to, en, ar, text: vs.slice(from - 1, to).join(" ") }];
}

// ---------- my own words: the small Markdown the writing box makes ----------
const LIST = /^\s*([-*+•]|\d+\\?[.)])\s+/;
function ownMd(note) {
  const out = []; let was = "";
  for (const raw of String(note || "").split("\n")) {
    const l = raw.trim().replace(/^•\s/, "- ").replace(/^#/, "\\#"), kind = !l ? "" : /^>/.test(l) ? "q" : /^\d/.test(l) && LIST.test(l) ? "n" : LIST.test(l) ? "b" : "p";
    if (!l) continue;
    if (was && (kind === "p" || kind === "q" || kind !== was)) out.push("");
    out.push(l); was = kind;
  }
  return out;
}
function ownBack(lines, airy) {
  const blocks = []; let open = false;
  for (const raw of lines) {
    if (!raw.trim()) { open = false; continue; }
    if (/^\s*(?:(?:[-*_]\s*){3,}|(?:\\[-*_]\s*){3,})$/.test(raw)) { blocks.push({ s: "---", li: false }); open = false; continue; } // a line drawn across
    const li = LIST.exec(raw), item = li ? (/\d/.test(li[1]) ? li[1].replace(/\D+$/, ".") : "-") + " " + raw.slice(li[0].length) : raw.trim(), q = /^>/.test(item);
    if (li || !open || q) blocks.push({ s: item.trim(), li: !!li }); else blocks[blocks.length - 1].s += " " + item;
    open = true;
  }
  const clean = s => s.replace(/&nbsp;/g, " ").replace(/__(.+?)__/g, "**$1**").replace(/(^|[^\p{L}\p{N}\\])_([^_]+)_(?![\p{L}\p{N}])/gu, "$1*$2*").replace(/\\([\\`*_{}[\]()#+\-.!>~|<&])/g, "$1").replace(/\s+$/, "");
  return blocks.map((b, i) => (i ? (airy && !(b.li && blocks[i - 1].li) ? "\n\n" : "\n") : "") + clean(b.s)).join("").trim();
}

// ---------- writing ----------
// it: { kind: "bible" | "mine", note, n, date: "2026-12-24", day, reading: { en, ar } }
export const langOf = it => it.n ? (it.n.lang === "ar" ? "ar" : "en") : F.langOf(it.note || "");
export function titleOf(it) { const n = it.n; if (n && plain(n.title)) return F.noStop(plain(n.title)); if (n && plain(n.passage)) return plain(n.passage); const w = plain(F.mdPlain(it.note)).split(" "); return w.length > 7 ? w.slice(0, 7).join(" ") + "…" : F.noStop(w.join(" ")) || L[langOf(it)][it.kind === "mine" ? "entry" : "none"]; }
const longDate = (iso, l) => new Intl.DateTimeFormat(l === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));
export function nameOf(it) {
  const t = titleOf(it).replace(/[\\/:*?"<>|#\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80).trim();
  return `${it.date}${it.kind === "mine" ? "" : ` Day ${it.day}`} - ${t}.md`;
}
const groupsOf = n => n.groups || [...n.saw.map((_, k) => ({ saw: [k], me: [] })), ...n.me.map((_, k) => ({ saw: [], me: [k] }))];
const arr = x => Array.isArray(x) ? x : [];

export function render(it) {
  const n = it.n, l = langOf(it), x = L[l], out = [], p = (...a) => out.push(...a, "");
  p("# " + put(titleOf(it)));
  p(longDate(it.date, l) + (it.kind === "mine" ? "" : ` · ${x.day} ${it.day} · ${plain(it.reading[l])}`));
  // In the order of the app: the Study Notes (or the organized words) first, then the reflections, and my own words at the end.
  if (n && n.kind === "mine") {
    p("## " + x.mine);
    for (const o of arr(n.parts)) { if (plain(o.h)) p("### " + head(o.h)); let bul = false; for (const i of arr(o.items)) { if (i.k === "b") { out.push("- " + bold(i.s)); bul = true; } else { if (bul) out.push(""); bul = false; p(bold(i.s)); } } if (bul) out.push(""); }
  } else if (n) {
    const s = n.study; if (s) {
      const z = s.lang === "ar" ? "ar" : "en", y = L[z];
      p(`## ${y.study}${plain(s.title) ? ": " + head(s.title) : ""}`); p("### " + y.principle); p(put(s.principle));
      arr(s.sections).forEach((o, k) => { p(`### ${k + 1}. ${head(o.heading)}${refText(o.verse, z)}`); if (plain(o.observation)) p(put(o.observation)); if (arr(o.points).length) p(...o.points.map(v => "- " + put(v))); if (plain(o.apply)) p(`**${y.apply}:** ${put(o.apply)}`); });
      if (s.ww && !s.ww.none) for (const [k, l, h] of [["ww", arr(s.ww.points), "on"], ["wwPlus", arr(s.ww.plus), "word"]]) if (l.length) { p("### " + y[k]);
        for (const o of l) { out.push(`- **${head(o[h])}:** ${put(o.say)}`); if (o.quote) out.push(`    - “${put(o.quote)}”${z === "ar" && plain(o.mean) ? " " + put(o.mean) : ""}${o.src ? ` (${z === "ar" ? "ويرزبي" : "Wiersbe"}, ${z === "ar" ? o.src.ar : o.src.en} ${o.src.ref || o.src.ch})` : ""}`); } out.push(""); }
      if (s.connect) { p("### " + (s.connect.at ? y.journal : `${y.connect} ${s.connect.day}`)); p(put(s.connect.text)); }
      if (arr(s.live).length) { p("### " + y.live); p(...s.live.map(v => `- ${plain(v.word) ? `**${put(v.word)}:** ` : ""}${put(v.text)}`)); }
      if (plain(s.question)) { p("### " + y.question); p(put(s.question)); }
    }
    if (arr(n.saw).length + arr(n.me).length) {
      p("## " + x.refl); p("### " + (plain(n.passage) ? `${x.sawIn} ${put(n.passage)}` : x.saw));
      for (const g of groupsOf(n)) {
        const rows = [...g.saw.map(k => put(n.saw[k]) + refText(arr(n.verses)[k], l)), ...g.me.map(k => `**${x.me}:** ${put(n.me[k])}`)];
        rows.forEach((r, k) => out.push((k ? "    - " : "- ") + r));
      }
      out.push("");
    }
  }
  p("## " + x.own); if (String(it.note || "").trim()) p(...ownMd(it.note));
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

// ---------- reading ----------
// Paragraphs and bullets of a stretch of lines: { p: true, s } or { b: depth, s }
function blocksOf(lines) {
  const out = []; let open = null;
  for (const raw of lines) {
    if (!raw.trim() || /^\s*([-*_]\s*){3,}$/.test(raw)) { open = null; continue; }
    const m = /^(\s*)(?:[-*+•]|\d+[.)])\s+(.*)$/.exec(raw);
    if (m) out.push(open = { b: m[1].replace(/\t/g, "    ").length > 1 ? 1 : 0, s: m[2] });
    else if (open) open.s += " " + raw.trim(); else out.push(open = { p: true, s: raw.trim() });
  }
  return out;
}
// "**For me:** words" → words, or null
const led = (s, k) => { const m = /^\s*\*\*(.+?)\*\*\s*[:：]?\s*(.*)$/s.exec(s); if (m && is(m[1], k)) return get(m[2]); return after(s, k) !== null && /[:：]/.test(get(s)) ? after(s, k) : null; };

// → { title, note, refl, study, parts }; a part that is no longer in the file is null
export function parse(md) {
  const lines = String(md || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n"), out = { title: "", own: [], refl: null, study: null, parts: null };
  let at = "top", h3 = null; const refl = [], study = [], parts = [];
  for (const raw of lines) {
    const m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(raw), deep = m && m[1].length;
    if (m && deep === 1 && !out.title && at === "top") { out.title = F.noStop(get(m[2])); at = "date"; continue; }
    if (m && deep <= 2) {
      if (is(m[2], "own")) { at = "own"; continue; }
      if (is(m[2], "refl")) { at = "refl"; h3 = { h: "", l: [] }; refl.push(h3); continue; }
      if (is(m[2], "mine")) { at = "parts"; h3 = { h: "", l: [] }; parts.push(h3); continue; }
      const st = after(m[2], "study"); if (st !== null) { at = "study"; out.study = { title: F.noStop(st) }; h3 = { h: "", l: [] }; study.push(h3); continue; }
    }
    // The line with the date, day and reading is the app's own; anything else written up there is my own words.
    if (at === "top" || at === "date") { if (!raw.trim()) continue; if (at === "date" && !m && /\d{4}/.test(raw)) { at = "loose"; continue; } at = "loose"; }
    if (at === "own" || at === "loose") { out.own.push(m ? m[2] : raw); if (m) out.own.push(""); continue; }
    const list = at === "refl" ? refl : at === "study" ? study : parts;
    if (m) { h3 = { h: m[2], l: [] }; list.push(h3); } else h3.l.push(raw);
  }
  if (refl.length) {
    const r = out.refl = { passage: "", saw: [], me: [], groups: [], verses: [] };
    for (const q of refl) {
      const pas = q.h && after(q.h, "sawIn"); if (pas) r.passage = pas;
      for (const b of [...(q.h && pas === null && !is(q.h, "saw") ? [{ p: true, s: q.h }] : []), ...blocksOf(q.l)]) {
        const me = led(b.s, "me"), s = me !== null ? me : get(b.s); if (!s) continue;
        if (!b.b || !r.groups.length) r.groups.push({ saw: [], me: [] });
        const g = r.groups[r.groups.length - 1];
        if (me !== null) { g.me.push(r.me.length); r.me.push(s); } else { const [t, v] = takeRef(s); g.saw.push(r.saw.length); r.saw.push(t); r.verses.push(v); }
      }
    }
    // The app wants the places in reading order; they are, except when a point follows a "For me" line in one idea.
    if (!r.saw.length && !r.me.length) out.refl = null;
  }
  if (out.study) {
    const s = Object.assign(out.study, { principle: "", sections: [], connect: null, live: [], question: "" });
    const text = l => blocksOf(l).map(b => get(b.s)).filter(Boolean).join(" ");
    for (const q of study) {
      if (!q.h) { s.principle = text(q.l); continue; }
      if (is(q.h, "principle")) { s.principle = [s.principle, text(q.l)].filter(Boolean).join(" "); continue; }
      if (is(q.h, "question")) { s.question = text(q.l); continue; }
      const day = /^\d+$/.exec(after(q.h, "connect") || ""); if (day) { s.connect = { day: +day[0], text: text(q.l) }; continue; }
      if (is(q.h, "journal")) { s.connect = { mine: true, text: text(q.l) }; continue; }
      if (is(q.h, "ww") || is(q.h, "wwPlus")) { // each point is a bullet; his quote is the bullet under it, and only its being there counts
        const l = []; for (const b of blocksOf(q.l)) { if (b.b && l.length) { l[l.length - 1].quote = true; continue; } const m = /^\s*\*\*(.+?)\*\*\s*[:：]?\s*(.*)$/s.exec(b.s), say = get(m ? m[2] : b.s); l.push({ head: m ? get(m[1]).replace(/\s*[:：]$/, "") : "", say, quote: false }); }
        s.ww = { ...s.ww, [is(q.h, "ww") ? "points" : "plus"]: l }; continue; }
      if (is(q.h, "live")) { s.live = blocksOf(q.l).map(b => { const m = /^\s*\*\*(.+?)\*\*\s*[:：]?\s*(.*)$/s.exec(b.s); return m ? { word: get(m[1]).replace(/\s*[:：]$/, ""), text: get(m[2]) } : { word: "", text: get(b.s) }; }).filter(o => o.word || o.text); continue; }
      const [heading, verse] = takeRef(get(q.h).replace(/^\d+[.)]\s*/, "")), o = { heading: F.noStop(heading), verse, observation: "", points: [], apply: "" };
      let ap = false;
      for (const b of blocksOf(q.l)) { const a = led(b.s, "apply"), t = get(b.s); if (a !== null) { o.apply = a; ap = true; } else if (!t) continue; else if (b.p && ap) o.apply = (o.apply + " " + t).trim(); else if (b.p && !o.points.length) o.observation = (o.observation + " " + t).trim(); else o.points.push(t); }
      s.sections.push(o);
    }
    if (!s.principle && !s.sections.length && !s.live.length && !s.question) out.study = null;
  }
  if (parts.length) { out.parts = parts.map(q => ({ h: F.noStop(get(q.h)), items: blocksOf(q.l).map(b => ({ k: b.p ? "p" : "b", s: get(b.s) })).filter(i => i.s) })).map(o => o.items.length || !o.h ? o : { h: "", items: [{ k: "p", s: o.h }] }).filter(o => o.items.length); // the page shows no heading without words under it
    if (!out.parts.length) out.parts = null; }
  return out;
}

// The part from Wiersbe's commentary: what I changed or took out in the file goes into what the app has, which knows more (the source, the marks).
function wwBack(was, now, have) {
  if (same(was, now)) return have || null; if (!now) return null;
  const old = have && !have.none ? have : { points: [], plus: [] }, row = (k, h) => arr(now[k]).filter(o => o.head || o.say).map((o, i, l) => { const from = arr(old[k]), m = from.find(x => plain(x[h]) === o.head) || l.length === from.length && from[i] || {}; return { ...m, [h]: o.head || plain(m[h]) || o.say, say: o.say, quote: o.quote ? m.quote || "" : "", mean: o.quote ? m.mean || "" : "", view: m.view === true, src: m.src || null }; });
  return { ...old, points: row("points", "on"), plus: row("plus", "word") };
}

// What someone changed in the file, put into what the app has. Compared with the same item written and read back, so
// whatever the file doesn't show, and whatever Google Docs only wrote differently, stays exactly as it is.
// → { note, n, noteChanged, nChanged } or null when the file has nothing left to read (an emptied file never empties the app).
export function apply(it, md) {
  const was = parse(render(it)), now = parse(md), airy = /\n\s*\n/.test(it.note || ""), own = p => ownBack(p.own, airy);
  if (!own(now) && !now.refl && !now.study && !now.parts) return null;
  const out = { note: it.note || "", n: it.n || null, noteChanged: false, nChanged: false };
  if (own(was) !== own(now)) { out.note = own(now); out.noteChanged = true; }
  if (!it.n) return out;
  const n = JSON.parse(JSON.stringify(it.n)), low = { ...n }; let ch = false; const set = (o, k, v) => { o[k] = v; ch = true; };
  if (was.title !== now.title) set(n, "title", now.title);
  if (n.kind === "mine") { if (!same(was.parts, now.parts)) set(n, "parts", now.parts || []); }
  else {
    if (!same(was.refl, now.refl)) {
      const r = now.refl || { passage: n.passage, saw: [], me: [], groups: [], verses: [] };
      for (const k of ["saw", "me", "groups", "verses"]) set(n, k, r[k]);
      if ((was.refl || {}).passage !== r.passage) set(n, "passage", r.passage);
      const order = r.groups.flatMap(g => g.saw).concat(r.groups.flatMap(g => g.me)); if (!order.length) n.groups = null;
    }
    if (!same(was.study, now.study)) set(n, "study", now.study ? { ...low.study, ...now.study, lang: (low.study || n).lang, eg: true, lv: 1 } : null);
    if (n.study && n.study !== low.study) n.study.ww = wwBack((was.study || {}).ww, (now.study || {}).ww, (low.study || {}).ww);
    const c = n.study && n.study.connect, o = low.study && low.study.connect; // the file doesn't show which personal entry it is
    if (c && c.mine) n.study.connect = o && o.at ? { ...o, text: c.text } : null;
    if (ch && !n.study) n.stopped = true; // I took the Study Notes out, or there were none: the page must not write new ones over my changes
  }
  if (ch) { if (n.kind !== "mine" && !arr(n.saw).length && !arr(n.me).length && !n.study || n.kind === "mine" && !arr(n.parts).length) out.n = null; else { n.tr = null; n.eg = true; if (n.study) Object.assign(n.study, { eg: true, lv: 1 }); if (n.kind === "mine" && out.noteChanged) n.src = F.wordsId(F.mdPlain(out.note).trim()); /* I changed both myself, so they belong together */ out.n = n; } /* eg, lv: my words are final, so the page must not rework them */ out.nChanged = true; }
  return out;
}
