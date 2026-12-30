// Adam to Jesus: names appear in the verses given for them, the main line is unbroken, and Matthew 1 is followed.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chapter } from "../tools/avd.mjs";
import { parse as outline } from "../tools/names.mjs";
const load = f => JSON.parse(fs.readFileSync(new URL(`../books/adam-to-jesus/data/${f}.json`, import.meta.url)));
const people = load("people"), chapters = load("chapters"), family = load("family"), names = load("names"), notes = load("notes"), VD = load("avd-verses");
const plain = s => s.replace(/[\u064B-\u0652\u200E\u200F]/g, "").replace(/[أإآ]/g, "ا");
const parse = r => { const m = r.match(/^(\w+) (\d+):(\d+)(?:-(\d+))?$/); assert.ok(m, r); return [m[1], +m[2], +m[3], +(m[4] || m[3])]; };
const text = r => { const [b, c, a, z] = parse(r); const v = chapter(b, c).slice(a - 1, z); assert.equal(v.length, z - a + 1, r); return plain(v.join(" ")); };
const all = Object.fromEntries(names.map(([id, p, en, ar, v, k = 0]) => [id, { id, p, en, ar, v, k }]));
const by = Object.fromEntries(people.map(p => [p.id, p])), main = people.filter(p => p.m);

test("every name is in a verse on its card", () => {
  const form = { terah: "تارح", john: "يوحنا", saul: "شاول", david: "داود", solomon: "سليمان", samuel: "صموئيل", paul: "انا ايضا اسرائيلي", joshua: "هوشع", bathsheba: "بثشبع" };
  for (const p of people) assert.ok([p.v, p.r, p.also].filter(Boolean).some(r => text(r).includes(form[p.id] || plain(p.ar))), p.id);
});
test("links between people hold, and the main line is one chain from Adam to Jesus", () => {
  assert.equal(Object.keys(by).length, people.length);
  for (const p of people) { for (const k of ["p", "of", "child"]) if (p[k]) assert.ok(by[p[k]], `${p.id} ${k}`); assert.equal(p.w.length, 2); }
  main.forEach((p, i) => assert.equal(p.p, i ? main[i - 1].id : undefined, p.id));
  assert.deepEqual([main[0].id, main.at(-1).id], ["adam", "jesus"]);
  for (const p of people) if (p.child) assert.ok(by[p.child].m && by[p.child].p === p.of, p.id);
});
test("main line plus the names in the gaps is Matthew 1 (with the kings Matthew passes over)", () => {
  const all = main.flatMap(p => [...(p.gap || []).map(g => g[1]), p.ar.replace(" الملك", "")]).map(plain);
  const from = all.indexOf(plain("إبراهيم")), line = all.slice(from);
  const notInMatthew = ["اخزيا", "يواش", "امصيا", "يهوياقيم"]; // 1 Chronicles 3:11-15
  const mt = text("MAT 1:2-16"), form = { "رام": "ارام", "يهوياكين": "يكنيا" };
  assert.equal(line.length, 41 + notInMatthew.length);
  let at = 0;
  for (const n of line) { if (notInMatthew.includes(n)) { assert.ok(text("1CH 3:10-16").includes(n), n); continue; } const i = mt.indexOf(form[n] || n, at); assert.ok(i >= 0, n); at = i; }
  const gen = text("GEN 5:1-32") + text("GEN 11:10-26") + text("GEN 9:18");
  for (const n of all.slice(0, from)) assert.ok(gen.includes(n), n);
});
test("every reference has its Van Dyke verses, and chapters start on the main line", () => {
  for (const r of [...people.flatMap(p => [p.v, p.r, p.also]), ...chapters.map(c => c.v), ...Object.values(family).flat().map(g => g[1]), ...names.map(n => n[4]), ...Object.values(notes).map(n => n[2])].filter(Boolean)) { const [b, c, a, z] = parse(r), k = VD[b]?.[c]; assert.ok(k && a >= k.o && z < k.o + k.v.length, r); }
  for (const c of chapters) assert.ok(by[c.from].m);
});
const strings = l => new Function(fs.readFileSync(new URL(`../books/adam-to-jesus/src/strings.${l}.js`, import.meta.url), "utf8") + `;return ${l.toUpperCase()}`)();
test("every one of the names is in its verse, and names.json is up to date with names.txt", () => {
  const src = fs.readFileSync(new URL("../books/adam-to-jesus/data/names.txt", import.meta.url), "utf8");
  assert.deepEqual(outline(src).map(r => [r.id, r.p || "", r.en, r.ar, r.v, r.k]), names.map(n => [...n.slice(0, 5), n[5] || 0]));
  assert.ok(names.length > 1500); assert.equal(Object.keys(all).length, names.length);
  for (const n of Object.values(all)) { assert.ok(n.id === "adam" || all[n.p], n.id); assert.ok(text(n.v).includes(plain(n.ar)), `${n.en} in ${n.v}`); }
});
test("the people with cards stand in the same family among all the names", () => {
  const up = id => { const l = []; for (let k = all[id].p; k; k = all[k].p) l.push(k); return l; };
  for (const p of people) { if (!p.of) assert.ok(all[p.id], p.id); if (p.p) assert.ok(up(p.id).includes(p.p), p.id); }
  // the names in between on the line are the same in both files
  for (const p of main.slice(1)) { const l = []; for (let k = all[p.id].p; k !== p.p; k = all[k].p) l.unshift(all[k].en); assert.deepEqual(l, (p.gap || []).map(g => g[0]), p.id); }
});
test("wives and mothers are in the verse given, notes belong to a name, and both languages have every word", () => {
  const en = strings("en"), ar = strings("ar");
  for (const [id, groups] of Object.entries(family)) { assert.ok(by[id] || all[id], id);
    for (const [rel, r, list] of groups) { assert.ok(en.kin[rel] && ar.kin[rel], rel); for (const [n, a] of list) assert.ok(text(r).includes(plain(a)), `${n} (${id}) in ${r}`); } }
  for (const [id, n] of Object.entries(notes)) { assert.ok(all[id] && !by[id], id); assert.equal(n.length, 3); }
  for (const r of [...names.map(n => n[4]), ...Object.values(notes).map(n => n[2])]) assert.ok(en.books[r.slice(0, 3)] && ar.books[r.slice(0, 3)], r);
});
test("the family of Genesis 11:26-32 and all of Jacob's sons are on the tree", () => {
  const kids = id => people.filter(p => p.p === id).map(p => p.id);
  assert.deepEqual(kids("terah"), ["nahor-b", "haran", "abraham"]);
  assert.deepEqual(kids("haran"), ["lot", "milcah", "iscah"]);
  assert.equal(kids("jacob").length, 13);
});
