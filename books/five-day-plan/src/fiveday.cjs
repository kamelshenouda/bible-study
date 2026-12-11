// Five-Day Bible Plan logic (browser: window.Five; Node: require). No DOM here.
// 260 reading days = 52 weeks × Sunday–Thursday. The Old Testament (929 chapters) once,
// spread evenly; the New Testament (260 chapters) 1, 2 or 4 times, k chapters a day.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Five = factory();
})(typeof self !== "undefined" ? self : this, function () {
  // [English, Arabic, chapters, section]
  const OT = [["Genesis","التكوين",50,0],["Exodus","الخروج",40,0],["Leviticus","اللاويين",27,0],["Numbers","العدد",36,0],["Deuteronomy","التثنية",34,0],
    ["Joshua","يشوع",24,1],["Judges","القضاة",21,1],["Ruth","راعوث",4,1],["1 Samuel","صموئيل الأول",31,1],["2 Samuel","صموئيل الثاني",24,1],["1 Kings","الملوك الأول",22,1],["2 Kings","الملوك الثاني",25,1],["1 Chronicles","أخبار الأيام الأول",29,1],["2 Chronicles","أخبار الأيام الثاني",36,1],["Ezra","عزرا",10,1],["Nehemiah","نحميا",13,1],["Esther","أستير",10,1],
    ["Job","أيوب",42,2],["Psalms","المزامير",150,2],["Proverbs","الأمثال",31,2],["Ecclesiastes","الجامعة",12,2],["Song of Songs","نشيد الأنشاد",8,2],
    ["Isaiah","إشعياء",66,3],["Jeremiah","إرميا",52,3],["Lamentations","مراثي إرميا",5,3],["Ezekiel","حزقيال",48,3],["Daniel","دانيال",12,3],
    ["Hosea","هوشع",14,4],["Joel","يوئيل",3,4],["Amos","عاموس",9,4],["Obadiah","عوبديا",1,4],["Jonah","يونان",4,4],["Micah","ميخا",7,4],["Nahum","ناحوم",3,4],["Habakkuk","حبقوق",3,4],["Zephaniah","صفنيا",3,4],["Haggai","حجي",2,4],["Zechariah","زكريا",14,4],["Malachi","ملاخي",4,4]];
  const NT = [["Matthew","متى",28,0],["Mark","مرقس",16,0],["Luke","لوقا",24,0],["John","يوحنا",21,0],["Acts","أعمال الرسل",28,1],
    ["Romans","رومية",16,2],["1 Corinthians","كورنثوس الأولى",16,2],["2 Corinthians","كورنثوس الثانية",13,2],["Galatians","غلاطية",6,2],["Ephesians","أفسس",6,2],["Philippians","فيلبي",4,2],["Colossians","كولوسي",4,2],["1 Thessalonians","تسالونيكي الأولى",5,2],["2 Thessalonians","تسالونيكي الثانية",3,2],["1 Timothy","تيموثاوس الأولى",6,2],["2 Timothy","تيموثاوس الثانية",4,2],["Titus","تيطس",3,2],["Philemon","فليمون",1,2],
    ["Hebrews","العبرانيين",13,3],["James","يعقوب",5,3],["1 Peter","بطرس الأولى",5,3],["2 Peter","بطرس الثانية",3,3],["1 John","يوحنا الأولى",5,3],["2 John","يوحنا الثانية",1,3],["3 John","يوحنا الثالثة",1,3],["Jude","يهوذا",1,3],
    ["Revelation","الرؤيا",22,4]];
  const DAYS = 260, WEEKS = 52, NT_OPTS = [1, 2, 4], NOTE_MAX = 4000;
  const expand = books => { const a = []; books.forEach((b, i) => { for (let c = 1; c <= b[2]; c++) a.push([i, c]); }); return a; };
  const OT_CH = expand(OT), NT_CH = expand(NT);
  const otDay = i => OT_CH.slice(Math.floor(OT_CH.length * i / DAYS), Math.floor(OT_CH.length * (i + 1) / DAYS));
  const ntDay = (i, k) => { const per = DAYS / k, s = (i % per) * k; return NT_CH.slice(s, s + k); };

  // "Genesis 1–4" / "التكوين \u20661–4\u2069". Arabic numbers sit in LRI…PDI isolates so a range never displays reversed.
  function passage(chs, books, lang) {
    const L = lang === "ar" ? 1 : 0, groups = [];
    chs.forEach(([b, c]) => { const g = groups[groups.length - 1]; if (g && g.b === b && g.e === c - 1) g.e = c; else groups.push({ b, s: c, e: c }); });
    return groups.map(g => {
      const n = g.s === g.e ? String(g.s) : g.s + "–" + g.e;
      return books[g.b][L] + " " + (L ? "\u2066" + n + "\u2069" : n);
    }).join(L ? "؛ " : "; ");
  }

  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const fromIso = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3]); return iso(d) === s ? d : null; };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const nextSunday = d => addDays(d, (7 - d.getDay()) % 7);
  const dateOf = (start, i) => addDays(fromIso(start), Math.floor(i / 5) * 7 + (i % 5));
  // Where today falls: before the plan, a reading day, a rest day (Fri/Sat, pointing at the next reading), or done.
  function position(start, today) {
    const diff = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - fromIso(start)) / 86400000);
    if (diff < 0) return { kind: "before", idx: 0, w: -1 };
    const w = Math.floor(diff / 7), dow = diff % 7;
    if (w >= WEEKS) return { kind: "complete", idx: DAYS, w: -1 };
    if (dow <= 4) return { kind: "read", idx: w * 5 + dow, w };
    return { kind: "rest", idx: (w + 1) * 5, w };
  }

  // state = { start: Sunday ISO, nt: 1|2|4, st: settings time, days: { "i": { done, note, t } } }
  function cleanState(s) {
    if (!s || typeof s !== "object") return null;
    const d = fromIso(s.start);
    if (!d || d.getDay() !== 0 || !NT_OPTS.includes(s.nt)) return null;
    const days = {};
    if (s.days && typeof s.days === "object") for (const k of Object.keys(s.days)) {
      const i = Number(k), v = s.days[k];
      if (!Number.isInteger(i) || i < 0 || i >= DAYS || String(i) !== k || !v || typeof v !== "object") continue;
      const note = typeof v.note === "string" ? v.note.slice(0, NOTE_MAX) : "", done = v.done === true;
      const t = Number.isFinite(v.t) && v.t >= 0 ? v.t : 0;
      if (done || note || t) days[i] = { done, note, t };
    }
    return { start: s.start, nt: s.nt, st: Number.isFinite(s.st) && s.st >= 0 ? s.st : 0, days };
  }
  // Two copies of one person's plan: newer settings win; each day keeps whichever side changed it last.
  // An untick or a deleted note keeps its time stamp (empty entry), so it isn't undone by the other device.
  function mergeState(a, b) {
    a = cleanState(a); b = cleanState(b);
    if (!a || !b) return a || b;
    const s = b.st > a.st ? b : a, days = { ...a.days };
    for (const k of Object.keys(b.days)) if (!days[k] || b.days[k].t > days[k].t) days[k] = b.days[k];
    return cleanState({ start: s.start, nt: s.nt, st: s.st, days });
  }

  return { OT, NT, DAYS, WEEKS, NT_OPTS, NOTE_MAX, OT_CH, NT_CH, otDay, ntDay, passage, iso, fromIso, addDays, nextSunday, dateOf, position, cleanState, mergeState };
});
