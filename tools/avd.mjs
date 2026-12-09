// Look up Smith & Van Dyke (AVD) verses from shared/bible/ar_svd.json.
// Usage: node tools/avd.mjs DAN 6          (whole chapter)
//        node tools/avd.mjs DAN 6 10-13    (verse range)
//        node tools/avd.mjs ACT 9 1-9 --json
// Book codes are USFM (GEN, EXO, ..., MAT, MRK, LUK, JHN, ACT, ROM, ...), the same codes the pages use for Bible.com links.
import fs from "node:fs";
import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const USFM = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" ");
let BIBLE;
export function chapter(code, ch) {
  BIBLE ??= JSON.parse(fs.readFileSync(path.join(ROOT, "shared/bible/ar_svd.json"), "utf8"));
  const i = USFM.indexOf(code.toUpperCase());
  if (i < 0) throw new Error("Unknown book code " + code);
  const c = BIBLE[i].chapters[ch - 1];
  if (!c) throw new Error(`${code} has no chapter ${ch}`);
  return c;
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [code, ch, range] = process.argv.slice(2);
  if (!code || !ch) { console.log("Usage: node tools/avd.mjs DAN 6 [10-13] [--json]"); process.exit(1); }
  const vs = chapter(code, +ch);
  let [a, b] = (range && !range.startsWith("--") ? range : `1-${vs.length}`).split("-").map(Number);
  b ||= a;
  const out = vs.slice(a - 1, b).map((t, k) => ({ v: a + k, t }));
  if (process.argv.includes("--json")) console.log(JSON.stringify(out, null, 1));
  else out.forEach(x => console.log(`${x.v} ${x.t}`));
}
