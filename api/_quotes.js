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
    const best = [...score].sort((a, b) => b[1] - a[1]).slice(0, 2).filter(([id, s]) => (n.get(id) >= 3 || n.get(id) === 2 && sideBySide(ws, verses[id].text)) && s >= 14 && s >= all * .35);
    for (const [id, s] of best) found.set(id, Math.max(found.get(id) || 0, s / all));
  }
  const ids = [...found].sort((a, b) => b[1] - a[1]).slice(0, most).map(([id]) => id);
  return [...new Set(ids.flatMap(id => [id, id + 1]))].filter(id => verses[id]).map(id => verses[id]);
}
