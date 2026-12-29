// Which Van Dyke verses a page seems to quote, so a word that is hard to read can be compared with the printed one.
import { USFM, chapter } from "../tools/avd.mjs";
import Five from "../books/five-day-plan/src/fiveday.cjs";

const plain = w => w.replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
const wordsOf = s => [...new Set((String(s).match(/[\u0621-\u065f\u0670]+/g) || []).map(plain).filter(w => w.length > 1))];
let index = null;
function build() {
  const verses = [], at = new Map();
  USFM.forEach((code, b) => { for (let ch = 1; ; ch++) { let all; try { all = chapter(code, ch); } catch (e) { break; } if (!all || !all.length) break;
    all.forEach((text, v) => { const id = verses.push({ ref: `${[...Five.OT, ...Five.NT][b][1]} ${ch}:${v + 1}`, text }) - 1; for (const w of wordsOf(text)) { const l = at.get(w); if (l) l.push(id); else at.set(w, [id]); } }); } });
  return { verses, at };
}
// Two rare words count only when they stand together in the verse as they do on the page.
const sideBySide = (ws, text) => { const v = " " + wordsOf(text).join(" ") + " "; return ws.some((w, i) => i && v.includes(` ${ws[i - 1]} ${w} `)); };
// → [{ ref, text }], at most `most`. A line must share enough of its rarer words. The verse after each comes along, for a line too misread to be found by itself.
export function quoted(lines, most = 8) {
  const parts = lines.map(wordsOf).filter(w => w.length > 2); if (!parts.length) return [];
  index = index || build(); const { verses, at } = index, total = verses.length, found = new Map();
  for (const ws of parts) {
    const score = new Map(), n = new Map(); let all = 0;
    for (const w of ws) { const l = at.get(w), v = Math.log(total / ((l || []).length || 1)); all += v; for (const id of l || []) { score.set(id, (score.get(id) || 0) + v); n.set(id, (n.get(id) || 0) + 1); } }
    const best = [...score].sort((a, b) => b[1] - a[1]).slice(0, 2).filter(([id, s]) => s >= 14 && (n.get(id) >= 3 && s >= all * .35 || sideBySide(ws, verses[id].text) && s >= all * .25));
    for (const [id, s] of best) found.set(id, Math.max(found.get(id) || 0, s / all));
  }
  const ids = [...found].sort((a, b) => b[1] - a[1]).slice(0, most).map(([id]) => id);
  return [...new Set(ids.flatMap(id => [id, id + 1]))].filter(id => verses[id]).map(id => verses[id]);
}

// Edits (a letter added, dropped or changed) between two words; stops counting past 2.
function apart(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
// A word that is no word of the printed Bible, one or two letters away from the quoted verse's word, and standing beside the same
// word as in the verse, was misread: it becomes the verse's word. Real words are never touched, so a verse made personal stays so.
export function mendQuotes(lines, verses) {
  if (!verses.length) return lines; index = index || build();
  const printed = verses.map(v => v.text.match(/[\u0621-\u065f\u0670]+/g) || []), flat = printed.map(l => l.map(plain));
  return lines.map(line => {
    const bits = line.split(/([\u0621-\u065f\u0670\u06cc]+)/), at = bits.map((_, i) => i).filter(i => i % 2), real = w => index.at.has(w);
    const near = (w, x) => w === x || !real(w) && w.length > 2 && x.length > 2 && apart(w, x) <= (Math.min(w.length, x.length) > 4 ? 2 : 1), is = i => plain(bits[i].replace(/\u06cc/g, "ي"));
    const out = bits.slice();
    at.forEach((i, n) => { const w = is(i); if (real(w)) return;
      flat.some((v, q) => v.some((x, k) => { if (x === w || !near(w, x)) return false;
        const side = d => n + d >= 0 && n + d < at.length && v[k + d] !== undefined && v[k + d].length > 1 && near(is(at[n + d]), v[k + d]); if (!side(-1) && !side(1)) return false;
        const alone = n && bits[at[n - 1]] === "و"; out[i] = alone ? printed[q][k].replace(/^و/, "") : printed[q][k]; return true; })); });
    // Two words of the verse written close together are easily read as one: only when the verse's next two words follow.
    at.forEach((i, n) => { const w = is(i), n1 = n + 1 < at.length && is(at[n + 1]), n2 = n + 2 < at.length && is(at[n + 2]); if (!n1 || !n2 || w.length < 4) return;
      flat.some((v, q) => v.some((x, k) => { if (v[k + 2] !== n1 || v[k + 3] !== n2 || x === w || v[k + 1] === w) return false; const cut = /^[وف]/.test(x) && x[0] !== w[0] ? 1 : 0, a = x.slice(cut);
        if (!w.startsWith(a) || a.length < 3 || w.length <= a.length || apart(w, a + v[k + 1]) > 2) return false; out[i] = printed[q][k].slice(cut) + " " + printed[q][k + 1]; return true; })); });
    return out.join("");
  });
}
