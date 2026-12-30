// The Nations of Genesis 10: the data matches the Van Dyke text of Genesis 4, 5, 10 and 11:1-9 and hangs together.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chapter } from "../tools/avd.mjs";
const load = f => JSON.parse(fs.readFileSync(new URL(`../books/nations/data/${f}.json`, import.meta.url)));
const people = load("people"), scenes = load("scenes"), VD = load("avd-verses");
const plain = s => s.replace(/[\u064B-\u0652\u200E\u200F]/g, "").replace(/[أإآ]/g, "ا").replace(/ما جوج/g, "ماجوج");
const parse = r => { const m = r.match(/^(\w+) (\d+):(\d+)(?:-(\d+))?$/); assert.ok(m, r); return [m[1], +m[2], +m[3], +(m[4] || m[3])]; };
const text = r => { const [b, c, a, z] = parse(r); const v = chapter(b, c).slice(a - 1, z); assert.equal(v.length, z - a + 1, r); return plain(v.join(" ")); };
const byId = Object.fromEntries(people.map(p => [p.id, p]));

test("every name has a parent and appears in its verse", () => {
  assert.equal(Object.keys(byId).length, people.length);
  for (const p of people) {
    if (p.id !== "adam") assert.ok(byId[p.p], p.id);
    assert.ok(text(p.v).includes(plain(p.ar)), `${p.en} in ${p.v}`);
  }
});
test("14 names from Japheth, 31 from Ham, 26 from Shem", () => {
  const count = id => people.filter(p => p.p === id).reduce((n, p) => n + 1 + count(p.id), 0);
  assert.deepEqual(["japheth", "ham", "shem"].map(count), [14, 31, 26]);
});
test("Adam to Noah is ten generations, and the ages add up as Genesis 5 gives them", () => {
  const line = []; for (let k = "noah"; k; k = byId[k].p) line.unshift(k);
  assert.deepEqual(line, ["adam", "seth", "enosh", "kenan", "mahalalel", "jared", "enoch", "methuselah", "lamech", "noah"]);
  // years after the son's birth, Genesis 5:4-30
  const after = { adam: 800, seth: 807, enosh: 815, kenan: 840, mahalalel: 830, jared: 800, methuselah: 782, lamech: 595 };
  for (const [id, n] of Object.entries(after)) {
    const m = byId[id].notes.map(x => x[0].match(/^Lived (\d+) years and was (\d+)/)).find(Boolean);
    assert.equal(+m[1], +m[2] + n, id);
  }
});
test("'the name again' verses contain the name", () => {
  // names the Van Dyke writes in another form elsewhere
  const other = { madai: "مادي", mizraim: "مصر", caphtorites: "الكفتوري", pathrusites: "فتروس", philistines: "الفلسطيني", arvadites: "ارواد", hamathites: "حماة", jebusites: "اليبوسي" };
  const queen = { "1KI 10:1": "سبا" }; // the Van Dyke writes the queen of Sheba with this spelling; the card says so
  const seth = { "LUK 3:38": "شيت" }; // and Luke spells Seth with a different last letter
  for (const p of people) for (const r of p.again || []) assert.ok(text(r).includes(queen[r] || (p.id === "seth" && seth[r]) || other[p.id] || plain(p.ar)), `${p.en} in ${r}`);
});
test("the scenes cover Genesis 4, 5, 10 and 11:1-9 in order and name everyone", () => {
  let ch = 4, v = 1; const seen = new Set(), last = { 4: 26, 5: 32, 10: 32, 11: 9 }, next = { 4: 5, 5: 10, 10: 11 };
  for (const s of scenes) {
    const [b, c, a, z] = parse(s.r); assert.deepEqual([b, c, a], ["GEN", ch, v]); v = z + 1;
    if (v > last[ch] && next[ch]) { ch = next[ch]; v = 1; }
    if (s.also) text(s.also);
    assert.equal(s.b.length, s.bAr.length);
    for (const n of s.names) { assert.ok(byId[n], n); seen.add(n); }
  }
  assert.deepEqual([ch, v], [11, 10]); assert.equal(seen.size, people.length);
});
test("every reference has its Van Dyke verses for the popover", () => {
  const refs = [...people.flatMap(p => [p.v, ...(p.again || []), ...(p.notes || []).map(n => n[2])]), ...scenes.flatMap(s => [s.r, s.also].filter(Boolean))];
  for (const r of refs) { const [b, c, a, z] = parse(r), k = VD[b]?.[c]; assert.ok(k && a >= k.o && z < k.o + k.v.length, r); }
});
