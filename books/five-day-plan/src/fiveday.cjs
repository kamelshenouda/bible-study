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
  const DAYS = 260, WEEKS = 52, NT_OPTS = [1, 2, 4], OT_OPTS = [1, 2], NOTE_MAX = 12000, PHOTO_MAX = 6, REFL_MAX = 6;
  const expand = books => { const a = []; books.forEach((b, i) => { for (let c = 1; c <= b[2]; c++) a.push([i, c]); }); return a; };
  const OT_CH = expand(OT), NT_CH = expand(NT);
  // OT once (o = 1) or twice (o = 2) a year, spread evenly over each pass.
  const otDay = (i, o) => { const per = DAYS / (o || 1), j = i % per; return OT_CH.slice(Math.floor(OT_CH.length * j / per), Math.floor(OT_CH.length * (j + 1) / per)); };
  const ntDay = (i, k) => { const per = DAYS / k, s = (i % per) * k; return NT_CH.slice(s, s + k); };

  // One day's reading of one Testament, and which of its chapters are read: { c: { o: [0, 1] } } on a day holds the places
  // in the whole Testament's list of the chapters ticked so far. A reading with all of them ticked is simply ticked (o / n).
  const CH = { o: OT_CH, n: NT_CH }, dayCh = (i, l, s) => l === "o" ? otDay(i, s.ot) : ntDay(i, s.nt);
  const readCh = (d, l, chs) => !d ? [] : d.done || d[l] ? chs : d.c && d.c[l] ? chs.filter(x => d.c[l].includes(CH[l].indexOf(x))) : [];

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
  // Day 1 on any reading day: `start` stays the Sunday of that week, and `lag` counts the reading days of it before Day 1.
  // Friday and Saturday are off, so a plan begun then starts on Sunday.
  const startOn = d => { const w = d.getDay(); return w > 4 ? { start: iso(nextSunday(d)), lag: 0 } : { start: iso(addDays(d, -w)), lag: w }; };
  // lag = reading days between that Sunday and Day 1.
  const dateOf = (start, i, lag) => { const j = i + (lag || 0); return addDays(fromIso(start), Math.floor(j / 5) * 7 + (j % 5)); };
  // Where today falls: before the plan, a reading day, a rest day (Fri/Sat, pointing at the next reading), or done.
  function position(start, today, lag) {
    const diff = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - fromIso(start)) / 86400000);
    const dow = diff % 7, cal = Math.floor(diff / 7) * 5 + Math.min(dow, 5), idx = cal - (lag || 0), kind = dow <= 4 ? "read" : "rest";
    if (diff < 0 || idx < 0) return { kind: "before", idx: 0, w: -1 };
    if (idx >= DAYS) return { kind: "complete", idx: DAYS, w: -1 };
    return { kind, idx, w: Math.floor((Math.max(0, kind === "rest" ? idx - 1 : idx) + (lag || 0) % 5) / 5) };
  }

  // state = { start: Sunday ISO, nt: 1|2|4, on: plan begun, lag: reading days from that Sunday to Day 1, mode: ""|"today"|"spread",
  //           ack: missed readings already answered, st: settings time, days: { "i": { done, note, t } } }
  const MODES = ["", "today", "spread"];
  const int = (v, max) => Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0;
  // The topics a reflection can be tagged with. One fixed list in both languages, so the same lesson always gets the same
  // word and reflections really meet. A tag someone writes themselves is kept as "~their word".
  const TOPICS = {
    voice: ["God's voice", "صوت ربنا"], word: ["God's word", "كلمة ربنا"], presence: ["God's presence", "حضور ربنا"], love: ["God's love", "محبة ربنا"], power: ["God's power", "قوة ربنا"],
    promise: ["God's promises", "وعود ربنا"], plan: ["God's plan", "خطة ربنا"], timing: ["God's timing", "توقيت ربنا"], provision: ["God's provision", "تدبير ربنا"], creation: ["Creation", "الخليقة"],
    holiness: ["Holiness", "القداسة"], grace: ["Grace", "النعمة"], mercy: ["Mercy", "الرحمة"], justice: ["Justice", "العدل"], salvation: ["Salvation", "الخلاص"],
    kingdom: ["God's kingdom", "ملكوت ربنا"], jesus: ["Who Jesus is", "يسوع مين"], cross: ["The cross", "الصليب"], resurrection: ["Resurrection", "القيامة"], spirit: ["Holy Spirit", "الروح القدس"],
    covenant: ["Covenant", "العهد"], trust: ["Trust", "الثقة في ربنا"], obedience: ["Obedience", "الطاعة"], prayer: ["Prayer", "الصلاة"], worship: ["Worship", "العبادة"],
    thanks: ["Thankfulness", "الشكر"], repentance: ["Repentance", "التوبة"], sin: ["Sin and temptation", "الخطية والتجربة"], battle: ["Spiritual battle", "الحرب الروحية"], forgiveness: ["Forgiveness", "الغفران"],
    humility: ["Humility", "التواضع"], courage: ["Courage", "الشجاعة"], peace: ["Peace", "السلام"], patience: ["Patience", "الصبر"], hope: ["Hope", "الرجاء"],
    joy: ["Joy", "الفرح"], rest: ["Rest", "الراحة"], wisdom: ["Wisdom", "الحكمة"], choices: ["Choices", "القرارات"], discipline: ["Discipline", "الالتزام"],
    identity: ["Who I am", "أنا مين"], calling: ["Calling", "الدعوة"], serving: ["Serving", "الخدمة"], work: ["Work", "الشغل"], money: ["Money and giving", "الفلوس والعطاء"],
    speech: ["My words", "لساني وكلامي"], heart: ["The heart", "القلب"], suffering: ["Suffering", "الألم"], faithfulness: ["Faithfulness", "الأمانة"], leadership: ["Leadership", "القيادة"],
    marriage: ["Marriage", "الجواز"], family: ["Family", "العيلة"], friendship: ["Friendship", "الصحبة"], others: ["Loving others", "محبة الناس"], church: ["The church", "الكنيسة"],
    witness: ["Telling others", "الشهادة للناس"], freedom: ["Freedom", "الحرية"], healing: ["Healing", "الشفا"], blessing: ["Blessing", "البركة"], beginnings: ["New beginnings", "بداية جديدة"] };
  const MINE_KEY = /^[1-9]\d{12}$/, isMine = k => k >= 1e12; // a personal entry's key, told apart from a reading day (0 to 259)
  const TAG_MAX = 8, cleanTags = l => Array.isArray(l) ? [...new Set(l.filter(x => typeof x === "string" && (Object.hasOwn(TOPICS, x) || /^~\S.{0,29}$/u.test(x))))].slice(0, TAG_MAX) : null;
  const photoIds = x => Array.isArray(x) ? [...new Set(x.filter(p => typeof p === "string" && /^l?[a-f0-9]{24}$/.test(p)))].slice(0, PHOTO_MAX) : [];
  const pinOf = x => x.pin === true ? { pin: true } : {};
  function cleanState(s) {
    if (!s || typeof s !== "object") return null;
    const d = fromIso(s.start);
    if (!d || d.getDay() !== 0 || !NT_OPTS.includes(s.nt)) return null;
    const days = {};
    if (s.days && typeof s.days === "object") for (const k of Object.keys(s.days)) {
      const i = Number(k), v = s.days[k];
      if (!Number.isInteger(i) || i < 0 || i >= DAYS || String(i) !== k || !v || typeof v !== "object") continue;
      // o / n: only the Old or only the New Testament reading ticked so far; both together make the day done.
      const note = typeof v.note === "string" ? v.note.slice(0, NOTE_MAX) : "", c = {}, full = {};
      for (const l of ["o", "n"]) {
        const a = v.c && Array.isArray(v.c[l]) ? [...new Set(v.c[l].filter(x => Number.isInteger(x) && x >= 0 && x < CH[l].length))].sort((x, y) => x - y).slice(0, 20) : [];
        full[l] = v[l] === true || a.length > 0 && dayCh(i, l, s).every(x => a.includes(CH[l].indexOf(x))); if (a.length && !full[l]) c[l] = a;
      }
      const done = v.done === true || (full.o && full.n), hasCh = !done && Object.keys(c).length > 0;
      const t = Number.isFinite(v.t) && v.t >= 0 ? v.t : 0, o = !done && full.o, n = !done && full.n;
      // ph: ids of photos attached to the day's reflection (synced ids, or "l…" ids kept on this device only).
      const ph = photoIds(v.ph);
      // sn: id of the notes made from the day's reflection (tidied reflection + Study Notes), kept by /api/five-day-plan-voice.
      const sn = typeof v.sn === "string" && /^[a-f0-9]{24}$/.test(v.sn) ? v.sn : "";
      // more: the day's other reflections (say, one for each Testament's reading), { slot 1–5: { note, sn } }. The first stays in note / sn.
      // pin: kept on top of the Journal (TKS, 1 Jan 2027).
      // dt: the date I gave a reflection myself, in place of its reading day's (Kamel, 30 Dec 2026). The reading day stays as it is.
      const more = {}, own = x => ({ ...(fromIso(x.dt) ? { dt: x.dt } : {}), ...pinOf(x) });
      if (v.more && typeof v.more === "object") for (let k = 1; k < REFL_MAX; k++) {
        const m = v.more[k]; if (!m || typeof m !== "object") continue;
        const mn = typeof m.note === "string" ? m.note.slice(0, NOTE_MAX) : "", ms = typeof m.sn === "string" && /^[a-f0-9]{24}$/.test(m.sn) ? m.sn : "";
        if (mn || ms) more[k] = { note: mn, ...(ms ? { sn: ms } : {}), ...own(m) };
      }
      const hasMore = Object.keys(more).length > 0;
      if (done || note || t || o || n || ph.length || sn || hasMore || hasCh) days[i] = { done, note, t, ...(o ? { o } : {}), ...(n ? { n } : {}), ...(hasCh ? { c } : {}), ...(ph.length ? { ph } : {}), ...(sn ? { sn } : {}), ...(note || sn || ph.length ? own(v) : {}), ...(hasMore ? { more } : {}) };
    }
    // mine: the personal journal, { "<moment it was begun, in ms>": { d: its date, note, sn, ph, ax, t } }. ax: the photos that are only
    // kept with the entry; the others were read into its words. It belongs to no reading day. A removed
    // entry stays, empty, with its time stamp, so another device can't bring it back.
    const mine = {};
    if (s.mine && typeof s.mine === "object") for (const k of Object.keys(s.mine)) {
      const v = s.mine[k]; if (!MINE_KEY.test(k) || !v || typeof v !== "object") continue;
      const note = typeof v.note === "string" ? v.note.slice(0, NOTE_MAX) : "", sn = typeof v.sn === "string" && /^[a-f0-9]{24}$/.test(v.sn) ? v.sn : "", t = Number.isFinite(v.t) && v.t >= 0 ? v.t : 0, ph = photoIds(v.ph), ax = photoIds(v.ax).filter(p => ph.includes(p));
      if (note || sn || t || ph.length) mine[k] = { d: fromIso(v.d) ? v.d : iso(new Date(+k)), note, ...(sn ? { sn } : {}), ...(ph.length ? { ph } : {}), ...(ax.length ? { ax } : {}), ...(note || sn || ph.length ? pinOf(v) : {}), t };
    }
    const on = s.on === true || (s.on === undefined && Object.keys(days).length > 0);
    return { start: s.start, nt: s.nt, ot: OT_OPTS.includes(s.ot) ? s.ot : 1, on, lag: int(s.lag, 5000), mode: MODES.includes(s.mode) ? s.mode : "", ack: int(s.ack, DAYS),
      st: Number.isFinite(s.st) && s.st >= 0 ? s.st : 0, days,
      // by: birth year, or 0 once it was cleared (for "how many times until 80 or 90"); to: 80 (default) or 90.
      ...(Object.keys(mine).length ? { mine } : {}),
      ...(Number.isInteger(s.by) && (s.by === 0 || (s.by >= 1900 && s.by <= 2100)) ? { by: s.by } : {}), ...(s.to === 90 ? { to: 90 } : {}) };
  }
  // Two copies of one person's plan: newer settings win, but a plan that was begun is never replaced by one that wasn't
  // (a new phone where only a birth year was typed). The birth year is the newest one given. Each day keeps whichever side changed it last.
  // An untick or a deleted note keeps its time stamp (empty entry), so it isn't undone by the other device.
  function mergeState(a, b) {
    a = cleanState(a); b = cleanState(b);
    if (!a || !b) return a || b;
    const late = b.st > a.st ? b : a, first = late === a ? b : a, s = !late.on && first.on ? first : late, days = { ...a.days };
    for (const k of Object.keys(b.days)) if (!days[k] || b.days[k].t > days[k].t) days[k] = b.days[k];
    const mine = { ...a.mine };
    for (const k of Object.keys(b.mine || {})) if (!mine[k] || b.mine[k].t > mine[k].t) mine[k] = b.mine[k];
    return cleanState({ start: s.start, nt: s.nt, ot: s.ot, on: s.on, lag: s.lag, mode: s.mode, ack: s.ack, st: s.st, by: late.by !== undefined ? late.by : first.by, to: s.to, days, mine });
  }

  // A page opened before days could hold several reflections doesn't know `more` and would send the days back without it.
  // Such a page doesn't mark what it sends with v: 2, so the server puts back what it already has.
  function keepMore(old, sent, next) {
    const v = sent && sent.v; if (!old || v === 8) return next;
    // A page from before reflections could be pinned sends them without it.
    for (const k in old.days) { const o = old.days[k], d = next.days[k]; if (!d) continue; if (o.pin && (d.note || d.sn || d.ph)) d.pin = true; for (const q in o.more) if (o.more[q].pin && (d.more || {})[q]) d.more[q].pin = true; }
    for (const k in old.mine) { const e = (next.mine || {})[k]; if (old.mine[k].pin && e && (e.note || e.sn || e.ph)) e.pin = true; }
    if (v === 7) return next;
    // A page from before a reflection could have its own date sends them without it.
    for (const k in old.days) { const o = old.days[k], d = next.days[k]; if (!d) continue; if (o.dt && (d.note || d.sn || d.ph)) d.dt = o.dt; for (const q in o.more) if (o.more[q].dt && (d.more || {})[q]) d.more[q].dt = o.more[q].dt; }
    if (v === 6) return next;
    // A page from before photos could be kept without being read doesn't know which ones are.
    if (v === 5 || v === 4) for (const k in old.mine) { const e = (next.mine || {})[k], ph = e && (e.ph || v === 4 && (e.note || e.sn) && old.mine[k].ph) || [], ax = (old.mine[k].ax || []).filter(p => ph.includes(p)); if (ax.length) e.ax = ax; }
    if (v === 5) return next;
    // A page from before photos in the personal journal sends its entries without them.
    if (v === 4) { for (const k in old.mine) { const e = (next.mine || {})[k]; if (old.mine[k].ph && e && !e.ph && (e.note || e.sn)) e.ph = old.mine[k].ph; } return next; }
    if (old.mine) next.mine = old.mine; // a page from before the personal journal doesn't know it
    if (v === 3) return next;
    // Chapters ticked one by one: put back unless that page changed the day's ticks itself.
    for (const k of Object.keys(old.days)) { const c = old.days[k].c, d = next.days[k]; if (c && !d) next.days[k] = old.days[k]; else if (c && !d.done && !d.o && !d.n) d.c = c; }
    if (v === 2) return next;
    for (const k of Object.keys(old.days)) { const more = old.days[k].more; if (more) next.days[k] = next.days[k] ? { ...next.days[k], more } : old.days[k]; }
    return next;
  }

  // Reading days in a row that are ticked. Rest days never break it; today's reading doesn't until the day is over.
  function streak(days, p) {
    const done = i => !!(days[i] && days[i].done), end = p.kind === "before" ? -1 : Math.min(p.idx, DAYS) - 1;
    let cur = 0, i = p.kind === "read" && done(p.idx) ? p.idx : end;
    while (i >= 0 && done(i)) { cur++; i--; }
    let best = 0, run = 0;
    for (let j = 0; j < DAYS; j++) { run = done(j) ? run + 1 : 0; if (run > best) best = run; }
    return { cur, best };
  }

  // What the ticked days add up to: chapters read, distinct chapters seen in each book, and the
  // reading day on which each book was first read through (-1 = not yet). Ticks are taken in plan order.
  function journey(days, o, k) {
    const seen = { o: OT.map(() => new Set()), n: NT.map(() => new Set()) }, fin = { o: OT.map(() => -1), n: NT.map(() => -1) };
    let ch = 0;
    const ids = Object.keys(days).map(Number).filter(i => i >= 0 && i < DAYS && days[i]).sort((a, b) => a - b);
    for (const i of ids) {
      const add = (l, chs, books) => chs.forEach(([b, c]) => { seen[l][b].add(c); if (fin[l][b] < 0 && seen[l][b].size === books[b][2]) fin[l][b] = i; });
      const oc = readCh(days[i], "o", otDay(i, o)), nc = readCh(days[i], "n", ntDay(i, k)); ch += oc.length + nc.length;
      add("o", oc, OT); add("n", nc, NT);
    }
    return { ch, total: OT_CH.length * (o || 1) + NT_CH.length * k, read: { o: seen.o.map(s => s.size), n: seen.n.map(s => s.size) }, fin,
      books: fin.o.filter(x => x >= 0).length + fin.n.filter(x => x >= 0).length };
  }

  // Reflections keep a small Markdown subset: **bold**, *italic*, "- " bullets, "1. " numbers, "> " quotes, "---" for a line across.
  // A line in the other language reads its own way: English under Arabic starts on the left.
  const escH = x => String(x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inline = x => escH(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
  const way = s => { const n = r => (String(s).match(r) || []).length, a = n(/[\u0600-\u06ff]/g), e = n(/[a-z]/gi); return a || e ? (a * 2 >= e ? "rtl" : "ltr") : ""; };
  function mdToHtml(src) {
    const out = []; let list = null; const all = way(src), dir = l => { const w = way(l); return w && w !== all ? ` dir="${w}"` : ""; };
    let at = 0, said = ""; const open = l => { if (list !== l) { close(); at = out.length; said = ""; out.push(""); list = l; } }, close = () => { if (list) { out[at] = `<${list}${dir(said)}>`; out.push(`</${list}>`); list = null; } }; // a list turns as a whole
    for (const line of String(src || "").split("\n")) {
      let m;
      if ((m = /^\s*[-•]\s+(.*)$/.exec(line))) { open("ul"); said += m[1] + " "; out.push(`<li>${inline(m[1])}</li>`); continue; }
      if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) { open("ol"); said += m[1] + " "; out.push(`<li>${inline(m[1])}</li>`); continue; }
      close();
      if ((m = /^>\s?(.*)$/.exec(line))) out.push(`<blockquote${dir(line)}>${inline(m[1]) || "<br>"}</blockquote>`);
      else if (/^-{3,}$/.test(line)) out.push("<hr>");
      else out.push(`<div${dir(line)}>${inline(line) || "<br>"}</div>`);
    }
    close();
    return out.join("");
  }
  const mdPlain = src => String(src || "").split("\n").map(l => /^-{3,}$/.test(l) ? "" : l.replace(/^\s*([-•]|\d+[.)]|>)\s?/, "")).join("\n").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1");

  // Until 80 (or 90): years left from this year's age, and times through each Testament at ot / nt a year.
  // Past that age: the next 10 years.
  function lifetime(by, to, ot, nt, year) {
    if (!by || !Number.isInteger(by) || by > year) return null;
    const age = year - by, past = age >= to, years = past ? 10 : to - age;
    return { age, past, years, ot: years * ot, nt: years * nt };
  }
  // Words that only formal Arabic has: a note that shows one is put into simple Egyptian. Spelling counts: "أن", "أنت" and
  // "أنني" are formal where an Egyptian writes "إن", "إنت" and "إني". Then لـ before a verb ("لأثبت"), and "لا" before one.
  const FORMAL = new RegExp("(^|[^\\u0600-\\u06ff])([وف]?(?:" + ["ليس|ليست|لست|الذي|التي|الذين|هذا|هذه|ذلك|تلك|هؤلاء|عندما|حينما|لكي|كي|لأجل|سوف|يجب|ينبغي|كيف|ماذا|أين|الآن|أيضا|فقط|لن|لم|لقد|هل|إذا|ثم|إلى|حيث|أمام|تجاه|لديه|لدي|لديها|لديك|بينما|نحو|شيئا|نحن|أنت|أنتم",
    "أن|أنني|أنه|أنها|أنك|أنهم|أننا|لأنني|إنني|لأنك|إليك|إليه|إليها|إلي|إلينا|إليهم", "[أيتن]ريد|[أيتن]ريد(?:ني|ه|ها|ك|نا|هم)|أرغب|[أيتن]ستطيع|[أيتن]رى|[أيتن]راه|يراها|رأى|رأيت|أظل|يظل|تظل|يتغذى|مثله|مثلها|ليكون|لتكون|لنكون",
    "لأ(?!ن|ول|ي(?![\\u0600-\\u06ff])|هل|خ|حد|ب|م|د|ر)[\\u0621-\\u064a]{3,}", "سأ(?!ل)[\\u0621-\\u064a]{3,}", "لا [أيتن][\\u0621-\\u064a]{3,}"].join("|") + "))(?![\\u0600-\\u06ff])", "g");
  const formalWords = s => [...String(s).replace(/«[^»]*»/g, "").replace(/[\u064b-\u065f\u0670]/g, "").matchAll(FORMAL)].map(m => m[2]), formalAr = s => formalWords(s).length > 0;
  // Titles and headings never end with a full stop (Kamel, 1 Jan 2027: some did, some didn't). "?", "!", "…" and "B.C." stay.
  const noStop = s => { const t = String(s || "").trim(); return /(\.\.|…)["'”’»)]*$|\.\p{L}{1,2}\.$/u.test(t) ? t : t.replace(/\s*[.۔](?=["'”’»)]*$)/, ""); };
  // The language a note is in, by its words: Arabic with many English words in it ("slow down", "model") is still Arabic.
  const langOf = s => { const n = r => (String(s).match(r) || []).length, a = n(/[\u0600-\u06ff]+/g), e = n(/[a-z]+(?:['’-][a-z]+)*/gi); return a ? (a * 2 >= e ? "ar" : "en") : e ? "en" : "ar"; };
  // Tells whether words are still the ones a saved note was made from.
  const wordsId = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36) + "-" + s.length; };
  return { wordsId, noStop, isMine, way, TOPICS, TAG_MAX, cleanTags, formalAr, formalWords, langOf, lifetime, mdToHtml, mdPlain, journey, streak, OT, NT, DAYS, WEEKS, NT_OPTS, OT_OPTS, NOTE_MAX, PHOTO_MAX, REFL_MAX, keepMore, OT_CH, NT_CH, dayCh, readCh, otDay, ntDay, passage, iso, fromIso, addDays, nextSunday, startOn, dateOf, position, cleanState, mergeState };
});
