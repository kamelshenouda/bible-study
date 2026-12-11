// Pure reading-plan logic. Works in the browser (window.Plan) and in Node (require).
(function (root) {
  // [English name, Arabic name, chapter count] in canonical order.
  const BOOKS = [
    ["Genesis", "التكوين", 50], ["Exodus", "الخروج", 40], ["Leviticus", "اللاويين", 27],
    ["Numbers", "العدد", 36], ["Deuteronomy", "التثنية", 34], ["Joshua", "يشوع", 24],
    ["Judges", "القضاة", 21], ["Ruth", "راعوث", 4], ["1 Samuel", "صموئيل الأول", 31],
    ["2 Samuel", "صموئيل الثاني", 24], ["1 Kings", "الملوك الأول", 22], ["2 Kings", "الملوك الثاني", 25],
    ["1 Chronicles", "أخبار الأيام الأول", 29], ["2 Chronicles", "أخبار الأيام الثاني", 36],
    ["Ezra", "عزرا", 10], ["Nehemiah", "نحميا", 13], ["Esther", "أستير", 10], ["Job", "أيوب", 42],
    ["Psalms", "المزامير", 150], ["Proverbs", "الأمثال", 31], ["Ecclesiastes", "الجامعة", 12],
    ["Song of Songs", "نشيد الأنشاد", 8], ["Isaiah", "إشعياء", 66], ["Jeremiah", "إرميا", 52],
    ["Lamentations", "مراثي إرميا", 5], ["Ezekiel", "حزقيال", 48], ["Daniel", "دانيال", 12],
    ["Hosea", "هوشع", 14], ["Joel", "يوئيل", 3], ["Amos", "عاموس", 9], ["Obadiah", "عوبديا", 1],
    ["Jonah", "يونان", 4], ["Micah", "ميخا", 7], ["Nahum", "ناحوم", 3], ["Habakkuk", "حبقوق", 3],
    ["Zephaniah", "صفنيا", 3], ["Haggai", "حجي", 2], ["Zechariah", "زكريا", 14], ["Malachi", "ملاخي", 4],
    ["Matthew", "متى", 28], ["Mark", "مرقس", 16], ["Luke", "لوقا", 24], ["John", "يوحنا", 21],
    ["Acts", "أعمال الرسل", 28], ["Romans", "رومية", 16], ["1 Corinthians", "كورنثوس الأولى", 16],
    ["2 Corinthians", "كورنثوس الثانية", 13], ["Galatians", "غلاطية", 6], ["Ephesians", "أفسس", 6],
    ["Philippians", "فيلبي", 4], ["Colossians", "كولوسي", 4], ["1 Thessalonians", "تسالونيكي الأولى", 5],
    ["2 Thessalonians", "تسالونيكي الثانية", 3], ["1 Timothy", "تيموثاوس الأولى", 6],
    ["2 Timothy", "تيموثاوس الثانية", 4], ["Titus", "تيطس", 3], ["Philemon", "فليمون", 1],
    ["Hebrews", "العبرانيين", 13], ["James", "يعقوب", 5], ["1 Peter", "بطرس الأولى", 5],
    ["2 Peter", "بطرس الثانية", 3], ["1 John", "يوحنا الأولى", 5], ["2 John", "يوحنا الثانية", 1],
    ["3 John", "يوحنا الثالثة", 1], ["Jude", "يهوذا", 1], ["Revelation", "الرؤيا", 22],
  ];

  // Flat list of every chapter: { book: index, ch: number }.
  const CHAPTERS = [];
  BOOKS.forEach((b, i) => { for (let c = 1; c <= b[2]; c++) CHAPTERS.push({ book: i, ch: c }); });

  const LENGTHS = [90, 180, 365];

  // Split all chapters into `days` contiguous, near-equal, non-empty slices.
  function buildPlan(days) {
    if (!Number.isInteger(days) || days < 1 || days > CHAPTERS.length) throw new RangeError("days out of range");
    const T = CHAPTERS.length, out = [];
    for (let d = 0; d < days; d++) out.push(CHAPTERS.slice(Math.floor(d * T / days), Math.floor((d + 1) * T / days)));
    return out;
  }

  // "Genesis 1–3 · Exodus 1" (or Arabic names when lang === "ar").
  function formatDay(chs, lang) {
    const groups = [];
    for (const c of chs) {
      const g = groups[groups.length - 1];
      if (g && g.book === c.book && g.to === c.ch - 1) g.to = c.ch;
      else groups.push({ book: c.book, from: c.ch, to: c.ch });
    }
    return groups.map(g => {
      const name = BOOKS[g.book][lang === "ar" ? 1 : 0];
      const nums = g.from === g.to ? `${g.from}` : `${g.from}–${g.to}`;
      // In RTL text "2–15" would display as "15–2"; isolate the range as LTR.
      return lang === "ar" ? `${name} \u2066${nums}\u2069` : `${name} ${nums}`;
    }).join(" · ");
  }

  // Whole days between two "YYYY-MM-DD" dates (b − a), immune to DST.
  function daysBetween(a, b) {
    const p = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
    return Math.round((p(b) - p(a)) / 86400000);
  }

  function isoDate(date) {
    const z = n => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${z(date.getMonth() + 1)}-${z(date.getDate())}`;
  }

  // Add n days to "YYYY-MM-DD".
  function addDays(s, n) {
    const [y, m, d] = s.split("-").map(Number);
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return t.toISOString().slice(0, 10);
  }

  // Validate stored state; returns a clean copy or null.
  function cleanState(s) {
    if (!s || typeof s !== "object") return null;
    if (!LENGTHS.includes(s.days) || !/^\d{4}-\d{2}-\d{2}$/.test(s.start || "")) return null;
    const done = [...new Set((Array.isArray(s.done) ? s.done : []).filter(i => Number.isInteger(i) && i >= 0 && i < s.days))].sort((a, b) => a - b);
    return { days: s.days, start: s.start, done };
  }

  // Combine two saved states (e.g. this device and the cloud). Same plan → union of days read;
  // different plans → `preferred` wins. Either may be null.
  function mergeState(preferred, other) {
    const a = cleanState(preferred), b = cleanState(other);
    if (!a || !b) return a || b;
    if (a.days !== b.days || a.start !== b.start) return a;
    return cleanState({ ...a, done: [...a.done, ...b.done] });
  }

  const api = { mergeState, BOOKS, CHAPTERS, LENGTHS, buildPlan, formatDay, daysBetween, isoDate, addDays, cleanState };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Plan = api;
})(this);
