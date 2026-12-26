// The Miracles of Jesus: every reference exists, points at the right story, and the totals the page states are true.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chapter } from "../tools/avd.mjs";
const load = f => JSON.parse(fs.readFileSync(new URL(`../books/miracles/data/${f}.json`, import.meta.url)));
const miracles = load("miracles"), others = load("others"), VD = load("avd-verses");
const book = JSON.parse(fs.readFileSync(new URL("../books/miracles/book.json", import.meta.url)));
const parse = r => { const m = r.match(/^(MAT|MRK|LUK|JHN) (\d+):(\d+)(?:-(\d+))?$/); assert.ok(m, r); return [m[1], +m[2], +m[3], +(m[4] || m[3])]; };
const text = r => { const [b, c, a, z] = parse(r), v = chapter(b, c).slice(a - 1, z); assert.equal(v.length, z - a + 1, r); return v.join(" ").replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا"); };
// a word of the Van Dyke that every Gospel's telling of that miracle must contain
const WORD = { wine: "خمر", official: "خادم للملك", synagogue: "المجمع", "mother-in-law": "حما", catch: "الشبكة", leper: "ابرص|برص", paralysed: "مفلوج", bethesda: "البركة", hand: "يابسة", centurion: "قائد", nain: "نايين", "blind-mute": "اخرس", storm: "نائم|نام", legion: "الخنازير", bleeding: "دم", jairus: "نائمة", "two-blind": "اعميان", mute: "اخرس", "five-thousand": "خمسة", water: "ماشيا", canaanite: "الكلاب", deaf: "اصم", "four-thousand": "سبعة", bethsaida: "اعمى", boy: "ابني", coin: "استارا", "born-blind": "سلوام", "bent-woman": "منحنية", swelling: "مستسق", "ten-lepers": "عشرة", lazarus: "لعازر", bartimaeus: "اريحا", "fig-tree": "تين", ear: "اذنه", "second-catch": "الشبكة" };

test("35 miracles, as the page and the home page say", () => {
  assert.equal(miracles.length, 35);
  assert.equal(new Set(miracles.map(m => m.id)).size, 35);
  assert.match(book.summary, /\b35\b/); assert.match(book.summaryAr, /35/);
});
test("each Gospel is listed once per miracle, in order, and tells that miracle", () => {
  for (const m of miracles) {
    const g = m.r.map(r => ["MAT", "MRK", "LUK", "JHN"].indexOf(r.slice(0, 3)));
    assert.deepEqual(g, [...new Set(g)].sort(), m.id);
    for (const r of m.r) assert.match(text(r), new RegExp(WORD[m.id]), `${m.id} in ${r}`);
  }
});
test("no passage is used for two miracles, except the woman inside Jairus's story", () => {
  const seen = {};
  for (const m of miracles) for (const r of m.r) { const [b, c, a, z] = parse(r); for (let v = a; v <= z; v++) (seen[`${b} ${c}:${v}`] ??= []).push(m.id); }
  for (const [v, ids] of Object.entries(seen)) if (ids.length > 1) assert.deepEqual([...ids].sort(), ["bleeding", "jairus"], v);
});
test("totals per Gospel", () => {
  const n = g => miracles.filter(m => m.r.some(r => r.startsWith(g))).length;
  assert.deepEqual(["MAT", "MRK", "LUK", "JHN"].map(n), [20, 18, 20, 8]);
  assert.deepEqual(miracles.filter(m => m.r.length === 4).map(m => m.id), ["five-thousand"]);
});
test("both languages say the same number of things", () => {
  for (const m of miracles) { assert.ok(m.t && m.tAr && m.at && m.atAr, m.id); assert.equal(m.b.length, m.bAr.length, m.id); assert.equal(!!m.n, !!m.nAr, m.id); }
});
test("every reference has its Van Dyke verses for the popover", () => {
  const refs = [...miracles.flatMap(m => m.r), ...others.groups.flatMap(x => x.r), ...others.about.flatMap(x => x.r), ...others.more];
  for (const r of refs) { const [b, c, a, z] = parse(r), k = VD[b]?.[c]; text(r); assert.ok(k && a >= k.o && z < k.o + k.v.length, r); }
});
