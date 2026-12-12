// Five-Day Bible Plan page. Plan logic is window.Five (src/fiveday.cjs).
// Sync: when the site is built with PUBLIC_GOOGLE_CLIENT_ID, people can sign in with Google and
// their settings, ticks and reflections are kept by /api/five-day-plan. Otherwise this device only.
(function () {
  const F = window.Five, DAYS = F.DAYS;
  const GOOGLE_CLIENT_ID = "%ENV:PUBLIC_GOOGLE_CLIENT_ID%";
  const KEY = "five-day-plan-v1";
  const arCh = k => k === 1 ? "أصحاح واحد" : k === 2 ? "أصحاحين" : k + " أصحاحات";
  // Chapters a day and minutes, from OT passes (o) and NT passes (k) a year.
  const perDay = (o, k) => 929 * o / 260 + k, chRange = (o, k) => Math.floor(perDay(o, k)) + "–" + Math.ceil(perDay(o, k));
  const otRange = o => o === 1 ? "3–4" : "7–8", mins = (o, k) => Math.round(perDay(o, k) * 3.8);
  const enX = { 1: "once", 2: "twice", 4: "four times" }, arX = { 1: "مرة", 2: "مرتين", 4: "4 مرات" };
  const T = {
    en: { back: "← All studies", eyebrow: "Bible studies · Sunday to Thursday",
      h1: (o, k) => o === 1 && k === 1 ? 'The whole Bible <span class="grad">in a year</span>.' : o >= k ? `The Old Testament <span class="grad">${enX[o]}</span>, the New Testament ${enX[k]}.` : `The Old Testament ${enX[o]}, the New Testament <span class="grad">${enX[k]}</span>.`,
      lede: (o, k) => `One year, five days a week. Each reading day has ${otRange(o)} Old Testament chapters and ${k} New Testament chapter${k > 1 ? "s" : ""}. Friday and Saturday stay free for rest or catching up.`,
      startL: "Day 1 (always a Sunday)", ntL: "New Testament per year", ntOpt: { 1: "Once", 2: "Twice", 4: "4 times" }, otL: "Old Testament per year", otOpt: { 1: "Once", 2: "Twice" },
      kf: (o, k) => [["Reading days", "260", "52 weeks × 5 days"], ["Chapters a day", chRange(o, k), `${otRange(o)} OT + ${k} NT`], ["New Testament", `${52 / k} weeks`, k === 1 ? "for one full reading" : `per full reading, ${k} a year`], ["Time a day", `~${mins(o, k)} min`, "at about 4 min a chapter"]],
      todayL: "Today", weekL: "Your week", yearL: "The year at a glance", planL: "Day-by-day plan", planH: "52 weeks, 260 readings",
      lgOT: o => `Old Testament: ${otRange(o)} chapters`, lgNT: k => `New Testament: ${k} chapter${k > 1 ? "s" : ""}`,
      days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], read: "Read", rest: "Rest or catch up",
      dayOf: n => `Day ${n} of 260`, weekN: w => `Week ${w}`, readOf: n => `of ${n} read`, ot: "Old Testament", nt: "New Testament", ntRound: (r, k) => `NT reading ${r} of ${k}`, otRound: (r, k) => `OT reading ${r} of ${k}`,
      mark: "Mark as read", unmark: "Read ✓ · Undo", restH: "Rest day", restP: "No new reading today. Use it to catch up on anything you missed this week.",
      nextUp: d => `Next reading · ${d}`, before: d => `Your plan starts ${d}. This is Day 1:`,
      complete: (o, k) => `Plan complete. You read the Old Testament ${enX[o]} and the New Testament ${enX[k]}.`,
      otRow: "Old Testament", otRowS: o => o === 1 ? "once through the year" : "twice, every 26 weeks", ntRow: "New Testament", ntRowS: k => ({ 1: "once through the year", 2: "twice, every 26 weeks", 4: "4 times, once a quarter" }[k]),
      q: n => `Q${n}`, qSub: (a, b) => `Weeks ${a}–${b}`, otLg: "Old Testament sections", ntLg: k => k === 1 ? "New Testament sections" : `New Testament sections (repeat every ${52 / k} weeks)`,
      og: ["Law", "History", "Poetry & Wisdom", "Major Prophets", "Minor Prophets"], ogShort: ["Law", "History", "Poetry", "Major", "Minor"], ng: ["Gospels", "Acts", "Paul's letters", "Hebrews & general letters", "Revelation"],
      ngMid: ["Gospels", "Acts", "Paul", "Heb–Jude", "Rev"], ngShort: ["Gospels", "Acts", "Paul", "Letters", "Rev"], otTag: "OT", ntTag: "NT",
      snap: d => `Day 1 has to be a Sunday, so the start moved to ${d}.`,
      calPrev: "Previous month", calNext: "Next month", calNote: "Day 1 is always a Sunday.",
      reflection: n => `Reflection · Day ${n}`, placeholder: "What stood out to you today?", addNote: "Add a reflection", editNote: "Edit reflection",
      journalL: "My reflections", journalH: n => n === 0 ? "No reflections yet" : n === 1 ? "1 reflection" : `${n} reflections`,
      journalEmpty: "Write one under today's reading, or tap the pencil next to any day in the plan.", open: "Open in plan →",
      foot: (o, k) => `Old Testament chapters are spread evenly: 929 chapters ${o === 1 ? "over 260 days" : "every 130 days, twice a year"}. The New Testament has 260 chapters, so at ${k} a day you finish it every ${52 / k} weeks.`,
      reset: "Start over", confirm: "Tap again to delete ticks and reflections",
      syncH: "Sync", syncOff: "Saved on this device.", syncIn: e => `Synced with ${e}. Your ticks, reflections and settings follow you to any device.`, syncOut: "Sign in with Google to keep your ticks and reflections on all your devices. Only you can see them.",
      syncBusy: "Syncing…", syncErr: "Couldn’t sync just now. Saved on this device.", syncAgain: "Please sign in again to keep syncing.", signout: "Sign out",
      vToday: "Today", vPlan: "Plan", vJournal: "Journal", begin: "Begin my plan",
      setupNew: "Set up your plan", setupNewP: "Pick when to start and how often to read each Testament. You can change all of it any time.",
      setupOn: "Your plan", setupOnP: "Change it any time. Your ticks and reflections stay with their days.",
      sDone: "Days read", sCh: "Chapters read", sWeek: "This week", sFinish: "Finish line", of5: n => `${n} of 5`,
      catchN: n => n === 1 ? "1 reading to catch up" : `${n} readings to catch up`, catchP: "No rush. Friday and Saturday are made for this.",
      catchRest: "Good day to catch up. Start with these:", catchSpread: "Today's extra, to catch up gently:",
      laterN: n => n === 1 ? "1 reading saved for later" : `${n} readings saved for later`, laterGo: "See them in Plan →",
      laterH: "Read later", laterP: "Pick them up whenever you can. There’s no deadline.",
      welH: "Welcome back.", welP: n => `Life happens. ${n} readings are waiting, and that's fine. How would you like to carry on?`,
      welKeep: "Keep going", welKeepP: "Pick up where you stopped. Your plan moves later to fit.",
      welToday: "Join today", welTodayP: "Read with today's plan. Missed readings wait in a list for later.",
      welSpread: "Spread it out", welSpreadP: "Keep the dates, and add a little catching up to rest days.",
      fresh: "A fresh start. Today's reading is below.",
      cheer: ["Well done.", "Beautiful.", "Another day in the Word.", "Keep going, you're doing great.", "Faithful in little things."],
      cheerDay: n => `Day ${n} read.`, streakN: n => `<span class="num" id="streakNum">${n}</span>-day streak`, streak0: "Start a streak today", streakBest: n => `Best ${n}`,
      streakMile: n => `${n} in a row!`, cheerWeek: "A full week. Five for five!", cheerAll: "You finished the whole plan!",
      gateH: "Sign in to save", gateP: "Sign in with Google so your ticks and reflections are saved and follow you to all your devices.", gateClose: "Not now", lang: "عربي", light: "Light", dark: "Dark", locale: "en-GB" },
    ar: { back: "كل الدراسات →", eyebrow: "دراسات في الكتاب المقدس · من الحد للخميس",
      h1: (o, k) => o === 1 && k === 1 ? 'الكتاب المقدس كله <span class="grad">في سنة</span>.' : o >= k ? `العهد القديم <span class="grad">${arX[o]}</span>، والعهد الجديد ${arX[k]}.` : `العهد القديم ${arX[o]}، والعهد الجديد <span class="grad">${arX[k]}</span>.`,
      lede: (o, k) => `سنة كاملة، خمس أيام في الأسبوع. كل يوم قراءة فيه ${otRange(o)} أصحاحات من العهد القديم و${arCh(k)} من العهد الجديد. الجمعة والسبت للراحة أو تعوّض اللي فاتك.`,
      startL: "أول يوم (لازم يكون حد)", ntL: "العهد الجديد في السنة", ntOpt: { 1: "مرة", 2: "مرتين", 4: "4 مرات" }, otL: "العهد القديم في السنة", otOpt: { 1: "مرة", 2: "مرتين" },
      kf: (o, k) => [["أيام القراءة", "260", "52 أسبوع × 5 أيام"], ["أصحاحات في اليوم", chRange(o, k), `${otRange(o)} قديم + ${k} جديد`], ["العهد الجديد", `${52 / k} أسبوع`, k === 1 ? "علشان تقراه مرة كاملة" : `للمرة الواحدة، ${k === 2 ? "مرتين" : "4 مرات"} في السنة`], ["الوقت في اليوم", `~${mins(o, k)} دقيقة`, "حوالي 4 دقايق للأصحاح"]],
      todayL: "النهارده", weekL: "أسبوعك", yearL: "السنة كلها في نظرة", planL: "الخطة يوم بيوم", planH: "52 أسبوع، 260 قراءة",
      lgOT: o => `العهد القديم: ${otRange(o)} أصحاحات`, lgNT: k => `العهد الجديد: ${arCh(k)}`,
      days: ["الحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"], read: "قراءة", rest: "راحة أو تعويض",
      dayOf: n => `يوم ${n} من 260`, weekN: w => `أسبوع ${w}`, readOf: n => `من ${n}`, ot: "العهد القديم", nt: "العهد الجديد", ntRound: (r, k) => `قراءة العهد الجديد ${r} من ${k}`, otRound: (r, k) => `قراءة العهد القديم ${r} من ${k}`,
      mark: "علّم إني قريته", unmark: "قريته ✓ · رجوع", restH: "يوم راحة", restP: "مفيش قراءة جديدة النهارده. استغله تعوّض أي حاجة فاتتك الأسبوع ده.",
      nextUp: d => `القراءة الجاية · ${d}`, before: d => `خطتك هتبدأ ${d}. ده أول يوم:`,
      complete: (o, k) => `خلّصت الخطة! قريت العهد القديم ${arX[o]} والعهد الجديد ${arX[k]}.`,
      otRow: "العهد القديم", otRowS: o => o === 1 ? "مرة واحدة في السنة" : "مرتين، كل 26 أسبوع", ntRow: "العهد الجديد", ntRowS: k => ({ 1: "مرة واحدة في السنة", 2: "مرتين، كل 26 أسبوع", 4: "4 مرات، مرة كل ربع سنة" }[k]),
      q: n => `الربع ${n}`, qSub: (a, b) => `أسابيع ${a}–${b}`, otLg: "أقسام العهد القديم", ntLg: k => k === 1 ? "أقسام العهد الجديد" : `أقسام العهد الجديد (بتتكرر كل ${52 / k} أسبوع)`,
      og: ["أسفار موسى", "الأسفار التاريخية", "الشعر والحكمة", "الأنبياء الكبار", "الأنبياء الصغار"], ogShort: ["موسى", "التاريخ", "الشعر", "الكبار", "الصغار"], ng: ["الأناجيل", "أعمال الرسل", "رسايل بولس", "العبرانيين والرسايل العامة", "الرؤيا"],
      ngMid: ["الأناجيل", "الأعمال", "بولس", "العبرانيين–يهوذا", "الرؤيا"], ngShort: ["الأناجيل", "أع", "بولس", "الرسايل", "رؤ"], otTag: "ق", ntTag: "ج",
      snap: d => `أول يوم لازم يكون حد، فالبداية اتنقلت لـ ${d}.`,
      calPrev: "الشهر اللي فات", calNext: "الشهر الجاي", calNote: "أول يوم لازم يكون حد.",
      reflection: n => `تأمل · يوم ${n}`, placeholder: "إيه اللي لمسك النهارده؟", addNote: "اكتب تأمل", editNote: "عدّل التأمل",
      journalL: "تأملاتي", journalH: n => n === 0 ? "لسه مفيش تأملات" : n === 1 ? "تأمل واحد" : n === 2 ? "تأملين" : `${n} تأملات`,
      journalEmpty: "اكتب تأمل تحت قراءة النهارده، أو دوس على القلم جنب أي يوم في الخطة.", open: "افتحه في الخطة ←",
      foot: (o, k) => `أصحاحات العهد القديم متوزعة بالتساوي: 929 أصحاح ${o === 1 ? "على 260 يوم" : "كل 130 يوم، مرتين في السنة"}. العهد الجديد 260 أصحاح، فلو قريت ${arCh(k)} في اليوم هتخلّصه كل ${52 / k} أسبوع.`,
      reset: "ابدأ من الأول", confirm: "دوس تاني علشان تمسح العلامات والتأملات",
      syncH: "المزامنة", syncOff: "محفوظ على الجهاز ده.", syncIn: e => `متزامن مع ${e}. علاماتك وتأملاتك وإعداداتك معاك على أي جهاز.`, syncOut: "ادخل بجوجل علشان علاماتك وتأملاتك تبقى على كل أجهزتك. محدش غيرك يقدر يشوفها.",
      syncBusy: "بيتزامن…", syncErr: "مقدرناش نزامن دلوقتي. محفوظ على الجهاز ده.", syncAgain: "ادخل تاني علشان المزامنة تكمّل.", signout: "اخرج",
      vToday: "النهارده", vPlan: "الخطة", vJournal: "التأملات", begin: "ابدأ خطتي",
      setupNew: "جهّز خطتك", setupNewP: "اختار هتبدأ إمتى وهتقرا كل عهد كام مرة. تقدر تغيّر كل ده في أي وقت.",
      setupOn: "خطتك", setupOnP: "غيّرها في أي وقت. علاماتك وتأملاتك بتفضل مع أيامها.",
      sDone: "أيام قريتها", sCh: "أصحاحات قريتها", sWeek: "الأسبوع ده", sFinish: "خط النهاية", of5: n => `${n} من 5`,
      catchN: n => n === 1 ? "قراءة واحدة تعوّضها" : n === 2 ? "قرايتين تعوّضهم" : `${n} قراءات تعوّضها`, catchP: "على راحتك. الجمعة والسبت معمولين لكده.",
      catchRest: "يوم حلو تعوّض فيه. ابدأ بدول:", catchSpread: "زيادة صغيرة النهارده علشان تعوّض بهدوء:",
      laterN: n => n === 1 ? "قراءة واحدة محفوظة لبعدين" : `${n} قراءات محفوظة لبعدين`, laterGo: "شوفهم في الخطة ←",
      laterH: "اقراها بعدين", laterP: "اقراها وقت ما تقدر. مفيش ميعاد.",
      welH: "نورت تاني.", welP: n => `بتحصل. فيه ${n} قراءات مستنياك، وده عادي. تحب تكمّل إزاي؟`,
      welKeep: "كمّل من مكانك", welKeepP: "ابدأ من آخر حتة وقفت عندها، والخطة تتأخر علشان تناسبك.",
      welToday: "انضم للنهارده", welTodayP: "اقرا مع خطة النهارده، واللي فاتك يستناك في لستة لبعدين.",
      welSpread: "وزّعها", welSpreadP: "خلي التواريخ زي ما هي، وزوّد شوية تعويض في أيام الراحة.",
      fresh: "بداية جديدة. قراءة النهارده تحت.",
      cheer: ["برافو عليك.", "جميل جدًا.", "يوم كمان مع الكلمة.", "كمّل، إنت ماشي حلو.", "أمين في القليل."],
      cheerDay: n => `قريت يوم ${n}.`, streakN: n => n === 1 ? `يوم <span class="num" id="streakNum">1</span>، كمّل!` : `<span class="num" id="streakNum">${n}</span> ${n === 2 ? "يومين" : n <= 10 ? "أيام" : "يوم"} ورا بعض`, streak0: "ابدأ سلسلة النهارده", streakBest: n => `أحسن ${n}`,
      streakMile: n => `${n} ${n <= 10 ? "أيام" : "يوم"} ورا بعض!`, cheerWeek: "أسبوع كامل. خمسة من خمسة!", cheerAll: "خلّصت الخطة كلها!",
      gateH: "ادخل علشان تحفظ", gateP: "ادخل بجوجل علشان علاماتك وتأملاتك تتحفظ وتبقى معاك على كل أجهزتك.", gateClose: "مش دلوقتي", lang: "English", light: "فاتح", dark: "غامق", locale: "ar-EG-u-nu-latn" },
  };
  const GC = ["var(--g1)", "var(--g2)", "var(--g3)", "var(--g4)", "var(--g5)"];
  const FLAME = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2c1 3.5-1.5 5.5-1.5 8a2.5 2.5 0 0 0 5 0c0-1-.3-1.8-.8-2.6C17.6 9 19 11.5 19 14a7 7 0 0 1-14 0c0-4.5 4-6.5 7-12z"/></svg>';
  const MILES = [3, 5, 10, 15, 20, 30, 40, 50, 75, 100, 150, 200, 260];
  const CAL_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  const PENCIL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fresh = () => F.cleanState({ start: F.iso(F.nextSunday(new Date())), nt: 4, on: false, st: 0, days: {} });
  let state = F.cleanState(store.get(KEY)) || fresh();
  let lang = store.get("five-day-plan-lang") === "ar" ? "ar" : "en";
  let theme = store.get("five-day-plan-theme") === "light" ? "light" : "dark";
  let tab = null, view = /^#(plan|journal)$/.test(location.hash) ? location.hash.slice(1) : "today", flash = "";
  const drafts = {}, openNotes = new Set();
  const t = () => T[lang];
  const fmt = (d, o) => new Intl.DateTimeFormat(t().locale, o).format(d);
  const fmtLong = d => fmt(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  // "Sun, 3 Jan, 2027" / "الحد، 3 يناير 2027"
  const fmtStart = d => lang === "ar" ? `${t().days[d.getDay()]}، ${fmt(d, { day: "numeric", month: "long" })} ${d.getFullYear()}`
    : `${fmt(d, { weekday: "short" })}, ${fmt(d, { day: "numeric", month: "short" })}, ${d.getFullYear()}`;
  const fmtShort = d => fmt(d, { day: "numeric", month: "short" });
  const dateOf = i => F.dateOf(state.start, i, state.lag);
  const pos = () => F.position(state.start, new Date(), state.lag);
  const dayName = i => t().days[dateOf(i).getDay()];
  // Readings before today that aren't ticked, oldest first. Today's reading is never "missed".
  const missed = () => { const p = pos(), due = p.kind === "before" ? 0 : Math.min(p.idx, DAYS), m = []; for (let i = 0; i < due; i++) if (!isDone(i)) m.push(i); return m; };
  const isDone = i => !!(state.days[i] && state.days[i].done);
  const noteOf = i => (i in drafts) ? drafts[i] : ((state.days[i] && state.days[i].note) || "");
  const doneCount = () => Object.keys(state.days).filter(i => state.days[i].done).length;
  const otP = i => F.passage(F.otDay(i, state.ot), F.OT, lang), ntP = i => F.passage(F.ntDay(i, state.nt), F.NT, lang);

  // ---------- sync (Google sign-in + /api/five-day-plan) ----------
  let token = null, who = "", syncMsg = GOOGLE_CLIENT_ID ? "syncOut" : "syncOff", queue = Promise.resolve(), pushTimer = null;
  const api = (method, body) => fetch("/api/five-day-plan", {
    method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).then(r => {
    if (r.status === 401) { token = null; syncMsg = "syncAgain"; throw new Error("signed out"); }
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.status === 204 ? null : r.json();
  });
  function push(wipe) {
    if (!token) return;
    const body = wipe ? null : state;
    queue = queue.then(() => body ? api("PUT", body) : api("DELETE"))
      .then(() => { syncMsg = "syncIn"; }, () => { if (syncMsg !== "syncAgain") syncMsg = "syncErr"; })
      .then(renderSync);
  }
  async function pull() {
    if (!token) return;
    syncMsg = "syncBusy"; renderSync();
    try {
      const { state: cloud } = await api("GET");
      const merged = F.mergeState(cloud, state);
      const changed = JSON.stringify(merged) !== JSON.stringify(state);
      if (changed && JSON.stringify(merged.start + merged.nt + merged.ot) !== JSON.stringify(state.start + state.nt + state.ot)) tab = null;
      state = merged; store.set(KEY, state);
      if (JSON.stringify(merged) !== JSON.stringify(F.cleanState(cloud))) push();
      syncMsg = "syncIn";
      setTimeout(afterSignIn);
      changed ? scheduleRender() : renderSync();
    } catch (e) { if (syncMsg !== "syncAgain") syncMsg = "syncErr"; renderSync(); }
  }
  function onCredential(resp) {
    token = resp.credential;
    if (!pending) { view = "today"; history.replaceState(null, "", location.pathname); } // signing in lands on Today
    try { who = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email || ""; } catch (e) { who = ""; }
    pull();
  }
  function startGoogle() {
    if (!GOOGLE_CLIENT_ID) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => {
      google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onCredential, auto_select: true, use_fedcm_for_prompt: true });
      google.accounts.id.prompt();
      renderSync();
    };
    document.head.appendChild(s);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pull(); });
  }
  function renderSync() {
    const m = t()[syncMsg];
    $("sync").textContent = typeof m === "function" ? m(who || "Google") : m;
    $("signout").hidden = !token;
    const box = $("signin");
    box.hidden = !GOOGLE_CLIENT_ID || !!token;
    if (!box.hidden && window.google && google.accounts && box.dataset.lang !== lang + theme) {
      box.dataset.lang = lang + theme; box.innerHTML = "";
      google.accounts.id.renderButton(box, { theme: theme === "dark" ? "filled_black" : "outline", shape: "pill", text: "signin_with", locale: lang });
    }
  }


  // ---------- sign in before saving ----------
  // With sign-in available, ticks and reflections are saved to the account, so they wait for sign-in.
  // Plan settings (start date, NT per year) stay free to explore without signing in.
  let pending = null;
  function needSignIn(then) {
    if (!GOOGLE_CLIENT_ID || token) return false;
    pending = then;
    const d = $("gate"), box = $("gateBtn");
    if (window.google && google.accounts) {
      box.innerHTML = "";
      google.accounts.id.renderButton(box, { theme: theme === "dark" ? "filled_black" : "outline", shape: "pill", text: "signin_with", locale: lang });
    }
    if (!d.open) d.showModal();
    return true;
  }
  function afterSignIn() {
    const f = pending; pending = null;
    const d = $("gate"); if (d.open) d.close();
    if (f) f();
  }
  $("gateClose").onclick = () => { pending = null; $("gate").close(); };
  $("gate").addEventListener("close", () => { pending = null; });

  // ---------- saving ----------
  function save(soon) {
    store.set(KEY, state);
    clearTimeout(pushTimer);
    if (soon) pushTimer = setTimeout(() => push(), 900); else push();
  }
  function setDay(i, done, note, soon) {
    state.days[i] = { done, note, t: Date.now() };
    state = F.cleanState(state);
    save(soon);
  }
  function setSettings(patch) { state = F.cleanState({ ...state, ...patch, st: Date.now() }); save(); }

  // ---------- render ----------
  function scheduleRender() {
    const a = document.activeElement;
    if (a && a.tagName === "TEXTAREA") return; // redraw after typing (focusout)
    render();
  }
  function renderStatic() {
    const tx = t(), k = state.nt, o = state.ot, root = document.documentElement;
    root.lang = lang; root.dir = lang === "ar" ? "rtl" : "ltr"; root.dataset.theme = theme;
    document.querySelectorAll("[data-t]").forEach(el => { el.textContent = tx[el.dataset.t]; });
    $("back").textContent = tx.back; $("lang").textContent = tx.lang; $("theme").textContent = theme === "dark" ? tx.light : tx.dark;
    $("h1").innerHTML = tx.h1(o, k); $("lede").textContent = tx.lede(o, k);
    $("otCtl").innerHTML = F.OT_OPTS.map(n => `<button type="button" data-o="${n}" aria-pressed="${n === o}">${tx.otOpt[n]}</button>`).join("");
    $("ntCtl").innerHTML = F.NT_OPTS.map(n => `<button type="button" data-n="${n}" aria-pressed="${n === k}">${tx.ntOpt[n]}</button>`).join("");
    $("kf").innerHTML = tx.kf(o, k).map(([l, v, s]) => `<div class="panel"><span class="small">${l}</span><span class="num v">${v}</span><span class="small">${s}</span></div>`).join("");
    $("week").innerHTML = tx.days.map((d, i) => i < 5
      ? `<div class="wd read"><span class="d">${d}</span><span class="bar" style="width:${o * 31}%;background:var(--g2)"></span><span class="bar" style="width:${k * 17.5}%;background:var(--g3)"></span><span class="s">${tx.read}</span></div>`
      : `<div class="wd"><span class="d">${d}</span><span class="bar" style="width:40%;background:var(--line)"></span><span class="s">${tx.rest}</span></div>`).join("");
    $("lgOT").textContent = tx.lgOT(o); $("lgNT").textContent = tx.lgNT(k);
    $("foot").textContent = tx.foot(o, k);
    $("start").innerHTML = `<span>${fmtStart(F.fromIso(state.start))}</span>${CAL_ICON}`; $("start").dataset.value = state.start;
    if (!$("cal").hidden) renderCal();
    $("setupL").textContent = state.on ? tx.setupOn : tx.setupNew; $("setupP").textContent = state.on ? tx.setupOnP : tx.setupNewP;
    $("begin").hidden = state.on;
  }
  // Plan holds the intro, setup and every day: it is all there is before you begin, then one of Plan · Today · Journal.
  function renderViews() {
    const on = state.on, v = on ? view : "plan";
    $("tabbar").hidden = !on; $("tabbar").style.setProperty("--i", ["plan", "today", "journal"].indexOf(v));
    ["today", "plan", "journal"].forEach(n => { $("v-" + n).hidden = n !== v; });
    $("reset").hidden = !on;
    document.querySelectorAll("#tabbar button").forEach(b => b.setAttribute("aria-current", b.dataset.v === v ? "page" : "false"));
  }
  const editor = (i, id) => `<textarea id="${id}" data-i="${i}" dir="auto" rows="3" placeholder="${esc(t().placeholder)}">${esc(noteOf(i))}</textarea>`;
  function renderToday() {
    const tx = t(), p = pos(), el = $("today"), count = doneCount(), C = 2 * Math.PI * 52, shown = calm ? count : lastShown;
    const ring = `<div class="ring"><svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7AF5E6"/><stop offset=".5" stop-color="#2EA8F5"/><stop offset="1" stop-color="#3D6CF2"/></linearGradient></defs>
      <circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="9"/>
      <circle cx="60" cy="60" r="52" fill="none" stroke="url(#rg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - shown / DAYS)}" id="ringArc"/></svg>
      <div class="c"><span class="num" id="ringNum">${shown}</span><span class="small">${tx.readOf('<span class="num">260</span>')}</span></div></div>`;
    if (p.kind === "complete") { el.innerHTML = ring + `<div class="tbody"><h2>${tx.complete(state.ot, state.nt)}</h2></div>`; return; }
    const i = Math.min(p.idx, DAYS - 1), w = Math.floor(i / 5), round = Math.floor(i / (DAYS / state.nt)) + 1, oround = Math.floor(i / (DAYS / state.ot)) + 1, dn = isDone(i);
    const head = p.kind === "read" ? `<h2>${fmtLong(new Date())}</h2>`
      : p.kind === "rest" ? `<div><h2>${tx.restH}</h2><p class="sub">${tx.restP}</p><span class="label">${tx.nextUp(fmtLong(dateOf(i)))}</span></div>`
      : `<h2>${tx.before(fmtLong(dateOf(0)))}</h2>`;
    el.innerHTML = ring + `<div class="tbody">${head}
      ${flash ? `<p class="note ok" role="status">${tx[flash]}</p>` : ""}
      ${(() => { const sk = F.streak(state.days, p); return `<div class="streak${sk.cur ? " lit" : ""}" id="streak">${FLAME}<b>${sk.cur ? tx.streakN(sk.cur) : tx.streak0}</b>${sk.best > sk.cur ? `<span class="best">${tx.streakBest(`<span class="num">${sk.best}</span>`)}</span>` : ""}</div>`; })()}
      <div class="dots" aria-label="${esc(tx.sWeek)}">${[0, 1, 2, 3, 4].map(d => { const j = (p.kind === "rest" ? Math.max(0, p.w) : w) * 5 + d; return `<span data-j="${j}" class="dd${isDone(j) ? " on" : ""}${j === i ? " me" : ""}" title="${esc(dayName(j))}"></span>`; }).join("")}</div>
      <div class="pills"><span class="pill">${tx.dayOf(i + 1)}</span><span class="pill">${tx.weekN(w + 1)}</span>${state.ot > 1 ? `<span class="pill">${tx.otRound(oround, state.ot)}</span>` : ""}${state.nt > 1 ? `<span class="pill">${tx.ntRound(round, state.nt)}</span>` : ""}</div>
      <div class="passages"><div class="pass"><span class="label ot-l">${tx.ot}</span><span class="t">${esc(otP(i))}</span></div>
      <div class="pass"><span class="label nt-l">${tx.nt}</span><span class="t">${esc(ntP(i))}</span></div></div>
      ${p.kind === "before" ? "" : `<div><button type="button" class="solid${dn ? " done" : ""}" id="markToday" data-i="${i}" aria-pressed="${dn}">${dn ? tx.unmark : tx.mark}</button></div>`}
      <div><label class="label" for="todayNote">${tx.reflection(i + 1)}</label>${editor(i, "todayNote")}</div></div>`;
  }
  // Only what you've done and where you'll land: no red numbers, no "behind".
  function renderStats() {
    const tx = t(), p = pos(), count = doneCount(), num = n => `<span class="num">${n}</span>`;
    let ch = 0; Object.keys(state.days).forEach(i => { if (state.days[i].done) ch += F.otDay(+i, state.ot).length + state.nt; });
    const w = p.kind === "complete" ? 51 : Math.max(0, p.w);
    let wk = 0; for (let d = 0; d < 5; d++) if (isDone(w * 5 + d)) wk++;
    const finish = fmtShort(dateOf(DAYS - 1 + missed().length));
    $("stats").innerHTML = `<div class="panel"><span class="label">${tx.sDone}</span><span class="v num">${count}</span></div>
      <div class="panel"><span class="label">${tx.sCh}</span><span class="v num">${ch}</span></div>
      <div class="panel"><span class="label">${tx.sWeek}</span><span class="v">${tx.of5(num(wk))}</span></div>
      <div class="panel"><span class="label">${tx.sFinish}</span><span class="v up" id="finish">${finish}</span></div>`;
  }
  const tickRow = i => `<label class="crow"><input type="checkbox" class="chk" data-i="${i}"><span><b>${esc(dayName(i))} ${fmtShort(dateOf(i))}</b> · ${esc(otP(i))} · ${esc(ntP(i))}</span></label>`;
  // After a long break: three kind ways back (shown again only if another 10 pile up).
  const isWelcome = () => { const n = missed().length; return state.on && n >= 10 && n >= state.ack + 10; };
  function renderWelcome() {
    const tx = t(), n = missed().length;
    $("welcome").innerHTML = !isWelcome() ? "" : `<section class="panel welcome" id="wel"><h2>${tx.welH}</h2><p class="sub">${tx.welP(`<span class="num">${n}</span>`)}</p>
      <div class="choices">${[["keep", tx.welKeep, tx.welKeepP], ["today", tx.welToday, tx.welTodayP], ["spread", tx.welSpread, tx.welSpreadP]]
        .map(([k, h, d]) => `<button type="button" class="choice" data-c="${k}"><b>${h}</b><span>${d}</span></button>`).join("")}</div></section>`;
  }
  function renderCatch() {
    const tx = t(), p = pos(), m = missed();
    if (!m.length || isWelcome() || p.kind === "complete") { $("catch").innerHTML = ""; return; }
    if (state.mode === "today") { $("catch").innerHTML = `<div class="panel catch soft"><span>${tx.laterN(m.length)}</span><button type="button" class="link" data-view="plan">${tx.laterGo}</button></div>`; return; }
    const show = p.kind === "rest" ? m.slice(0, 2) : state.mode === "spread" ? m.slice(0, 1) : [];
    $("catch").innerHTML = `<div class="panel catch"><h3>${tx.catchN(m.length)}</h3><p class="sub">${show.length ? (p.kind === "rest" ? tx.catchRest : tx.catchSpread) : tx.catchP}</p>${show.map(tickRow).join("")}</div>`;
  }
  function renderLater() {
    const tx = t(), m = missed();
    $("later").innerHTML = !m.length ? "" : `<section class="block"><span class="label">${tx.laterH}</span><div class="panel catch"><h3>${tx.laterN(m.length)}</h3><p class="sub">${tx.laterP}</p>${m.map(tickRow).join("")}</div></section>`;
  }
  function renderChart() {
    const tx = t(), p = pos(), k = state.nt, og = [0, 0, 0, 0, 0], ng = [0, 0, 0, 0, 0];
    F.OT.forEach(b => og[b[3]] += b[2]); F.NT.forEach(b => ng[b[3]] += b[2]);
    const seg = (arr, tot, names) => arr.map((n, g) => `<div class="seg-b${g === 2 ? " g3b" : ""}" style="flex:${n / tot} 1 0;background:${GC[g]}" title="${esc(names[g])}">${esc(names[g])}</div>`).join("");
    const ntNames = k === 4 ? tx.ngShort : tx.ngMid;
    const ntTrack = Array.from({ length: k }, () => `<div style="flex:1 1 0;display:flex;gap:2px;min-width:0">${seg(ng, 260, ntNames)}</div>`).join("");
    const here = p.kind === "before" ? "" : `<div class="here" style="inset-inline-start:${Math.min(p.idx, DAYS) / DAYS * 100}%"></div>`;
    const axis = [0, 1, 2, 3].map(q => `<span class="q" style="inset-inline-start:${q * 25 + 12.5}%">${tx.q(q + 1)} · ${tx.qSub(q * 13 + 1, q * 13 + 13)}</span>`).join("");
    $("chart").innerHTML =
      `<div class="rl">${tx.otRow}<span>${tx.otRowS(state.ot)}</span></div><div class="plot">${here}<div class="track">${Array.from({ length: state.ot }, () => `<div style="flex:1 1 0;display:flex;gap:2px;min-width:0">${seg(og, 929, state.ot > 1 ? tx.ogShort : tx.og)}</div>`).join("")}</div></div>` +
      `<div class="rl">${tx.ntRow}<span>${tx.ntRowS(k)}</span></div><div class="plot">${here}<div class="track">${ntTrack}</div></div>` +
      `<div></div><div class="axis">${axis}</div>`;
    const lg = (names, counts) => names.map((n, g) => `<span class="lg"><span class="sw" style="background:${GC[g]}"></span>${esc(n)} <span class="num">${counts[g]}</span></span>`).join("");
    $("legends").innerHTML = `<div><span class="small">${tx.otLg}</span><div class="items">${lg(tx.og, og)}</div></div><div><span class="small">${tx.ntLg(k)}</span><div class="items">${lg(tx.ng, ng)}</div></div>`;
  }
  function renderTabs() {
    const tx = t(), p = pos();
    if (tab === null) tab = p.kind === "before" || p.kind === "complete" ? 0 : Math.min(3, Math.floor(Math.min(p.idx, DAYS - 1) / 65));
    $("tabs").innerHTML = [0, 1, 2, 3].map(q => `<button type="button" class="tab" role="tab" aria-selected="${q === tab}" data-q="${q}">${tx.q(q + 1)}<span class="sub2">${tx.qSub(q * 13 + 1, q * 13 + 13)}</span></button>`).join("");
  }
  function renderWeeks() {
    const tx = t(), p = pos(), todayIdx = p.kind === "read" ? p.idx : -1;
    let h = "";
    for (let w = tab * 13; w < tab * 13 + 13; w++) {
      let n = 0; for (let d = 0; d < 5; d++) if (isDone(w * 5 + d)) n++;
      const g = F.OT[F.otDay(w * 5, state.ot)[0][0]][3];
      h += `<div class="panel wk${w === p.w ? " cur" : ""}"><div class="wk-h"><h3><span class="dot" style="background:${GC[g]}"></span> ${tx.weekN(w + 1)}</h3><span class="small">${fmtShort(dateOf(w * 5))} – ${fmtShort(dateOf(w * 5 + 4))} · <span class="num">${n}/5</span></span></div>`;
      for (let d = 0; d < 5; d++) {
        const i = w * 5 + d, dn = isDone(i), note = noteOf(i), open = openNotes.has(i), lbl = dayName(i) + " " + fmtShort(dateOf(i));
        h += `<div class="day${dn ? " done" : ""}${i === todayIdx ? " now" : ""}" id="row-${i}"><input type="checkbox" class="chk" id="d-${i}" data-i="${i}"${dn ? " checked" : ""} aria-label="${esc(lbl)}">
          <label class="dt" for="d-${i}"><b>${dayName(i)}</b>${fmtShort(dateOf(i))}</label>
          <div class="ps"><span class="pt"><span class="tag">${tx.otTag}</span>${esc(otP(i))}</span><span class="pt"><span class="tag">${tx.ntTag}</span>${esc(ntP(i))}</span>${note && !open ? `<span class="prev" dir="auto">${esc(note)}</span>` : ""}</div>
          <button type="button" class="nbtn${note ? " has" : ""}" data-n="${i}" aria-expanded="${open}" aria-label="${esc(note ? tx.editNote : tx.addNote)}" title="${esc(note ? tx.editNote : tx.addNote)}">${PENCIL}</button>
          ${open ? `<div class="ed">${editor(i, "n-" + i)}</div>` : ""}</div>`;
      }
      h += `</div>`;
    }
    $("weeks").innerHTML = h;
  }
  function renderJournal() {
    const tx = t(), ids = Object.keys(state.days).map(Number).filter(i => noteOf(i).trim()).sort((a, b) => b - a);
    $("journalH").textContent = tx.journalH(ids.length);
    $("journal").innerHTML = !ids.length ? `<div class="panel empty">${esc(tx.journalEmpty)}</div>` : ids.map(i => `<article class="panel jr"><div class="jh"><span class="label">${tx.dayOf(i + 1)}</span><span class="small">${fmtShort(dateOf(i))}</span></div>
      <span class="small">${esc(otP(i))} · ${esc(ntP(i))}</span><p class="jt" dir="auto">${esc(noteOf(i))}</p>
      <button type="button" class="link" data-go="${i}">${tx.open}</button></article>`).join("");
  }
  // ---------- motion (off when the device asks for reduced motion) ----------
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastShown = 0, entering = true;
  function countUp(el, from, to, ms) {
    if (!el || calm || from === to) { if (el) el.textContent = to; return; }
    const t0 = performance.now(), ease = x => 1 - Math.pow(1 - x, 3);
    const step = now => { const k = Math.min(1, (now - t0) / ms); el.textContent = Math.round(from + (to - from) * ease(k)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function animateRing() {
    const count = doneCount(), arc = $("ringArc"), C = 2 * Math.PI * 52;
    if (arc && !calm) requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.strokeDashoffset = C * (1 - count / DAYS); }));
    countUp($("ringNum"), lastShown, count, 900);
    document.querySelectorAll("#stats .v.num").forEach(el => { const to = +el.textContent; if (entering) countUp(el, 0, to, 900); });
    lastShown = count;
  }
  const BURST = ["#7AF5E6", "#2EA8F5", "#3D6CF2", "#C4F951", "#A47FFF", "#FFB27A"];
  function burst(r, big) {
    if (calm || !r || !r.width) return;
    const x = r.left + r.width / 2, y = r.top + r.height / 2, n = big ? 46 : 18;
    for (let i = 0; i < n; i++) {
      const d = document.createElement("span"), a = Math.PI * 2 * i / n + Math.random() * .5, dist = (big ? 120 : 60) + Math.random() * (big ? 120 : 50);
      d.className = "spark"; d.style.cssText = `left:${x}px;top:${y}px;background:${BURST[i % BURST.length]}`;
      document.body.appendChild(d);
      d.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist + 30}px)) scale(.3)`, opacity: 0 }],
        { duration: 700 + Math.random() * 500, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => d.remove();
    }
  }
  let toastTimer = null;
  function toast(msg) {
    const el = $("toast"); el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function celebrate(i, from) {
    const tx = t(), w = Math.floor(i / 5); let wk = 0; for (let d = 0; d < 5; d++) if (isDone(w * 5 + d)) wk++;
    const all = doneCount() === DAYS, full = wk === 5;
    const sk = F.streak(state.days, pos()).cur, mile = MILES.includes(sk);
    toast(all ? tx.cheerAll : full ? tx.cheerWeek : mile ? tx.cheerDay(i + 1) + " " + tx.streakMile(sk) : tx.cheerDay(i + 1) + " " + tx.cheer[doneCount() % tx.cheer.length]);
    const st = $("streak"); if (st && sk && !calm) { st.classList.remove("bump"); void st.offsetWidth; st.classList.add("bump"); }
    burst(from, full || all);
    const ring = document.querySelector("#v-today:not([hidden]) .ring");
    if ((full || all) && ring) setTimeout(() => burst(ring.getBoundingClientRect(), true), 220);
  }
  function render() { renderStatic(); renderViews(); renderWelcome(); renderToday(); renderCatch(); renderStats(); renderChart(); renderTabs(); renderWeeks(); renderLater(); renderJournal(); renderSync(); animateRing(); if (entering) { const v = document.querySelector(".view:not([hidden])"); if (v && !calm) { v.classList.remove("enter"); void v.offsetWidth; v.classList.add("enter"); } entering = false; } }

  // ---------- events ----------
  const toggle = (i, from) => {
    if (needSignIn(() => toggle(i, from))) { render(); return; }
    const rect = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    const now = !isDone(i); setDay(i, now, noteOf(i)); render();
    if (now) { document.querySelectorAll(`.chk[data-i="${i}"], .dd[data-j="${i}"]`).forEach(e => e.classList.add("new")); celebrate(i, rect); }
  };
  function noteCommit(i) { if (!(i in drafts)) return; const v = drafts[i]; delete drafts[i]; setDay(i, isDone(i), v); }
  // Day-1 picker: weeks start on Sunday and only Sundays can be picked.
  let calMonth = null;
  function renderCal() {
    const tx = t(), m = calMonth, first = new Date(m.getFullYear(), m.getMonth(), 1), today = F.iso(new Date());
    const cells = []; for (let i = 0; i < first.getDay(); i++) cells.push("<span></span>");
    for (let d = 1; d <= new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(); d++) {
      const dt = new Date(m.getFullYear(), m.getMonth(), d), v = F.iso(dt), sun = dt.getDay() === 0;
      cells.push(sun ? `<button type="button" class="cd${v === state.start ? " sel" : ""}${v === today ? " today" : ""}" data-d="${v}" aria-label="${esc(fmtLong(dt))}" aria-pressed="${v === state.start}">${d}</button>`
        : `<span class="cd off${v === today ? " today" : ""}" aria-hidden="true">${d}</span>`);
    }
    const prev = lang === "ar" ? "›" : "‹", next = lang === "ar" ? "‹" : "›";
    $("cal").innerHTML = `<div class="cal-h"><button type="button" class="cnav" data-m="-1" aria-label="${esc(tx.calPrev)}">${prev}</button><b>${fmt(first, { month: "long", year: "numeric" })}</b><button type="button" class="cnav" data-m="1" aria-label="${esc(tx.calNext)}">${next}</button></div>
      <div class="cal-g">${[0, 1, 2, 3, 4, 5, 6].map(i => `<span class="cw${i === 0 ? " sun" : ""}">${fmt(new Date(2023, 0, 1 + i), { weekday: "narrow" })}</span>`).join("")}${cells.join("")}</div>
      <p class="cal-n">${esc(tx.calNote)}</p>`;
  }
  function openCal(on) {
    const c = $("cal"); c.hidden = !on; $("start").setAttribute("aria-expanded", on);
    if (on) { const d = F.fromIso(state.start); calMonth = new Date(d.getFullYear(), d.getMonth(), 1); renderCal(); const b = c.querySelector(".sel") || c.querySelector(".cd:not(.off)"); if (b) b.focus(); }
  }
  $("start").addEventListener("click", () => openCal($("cal").hidden));
  $("cal").addEventListener("click", e => {
    const n = e.target.closest(".cnav"); if (n) { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + +n.dataset.m, 1); renderCal(); return; }
    const b = e.target.closest("[data-d]"); if (!b) return;
    openCal(false); $("start").focus();
    if (b.dataset.d !== state.start) { tab = null; setSettings({ start: b.dataset.d, lag: 0, mode: "", ack: 0 }); render(); }
  });
  document.addEventListener("click", e => { if (!$("cal").hidden && !e.target.closest(".datepick")) openCal(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("cal").hidden) { openCal(false); $("start").focus(); } });
  $("otCtl").addEventListener("click", e => { const b = e.target.closest("button[data-o]"); if (!b || +b.dataset.o === state.ot) return; setSettings({ ot: +b.dataset.o }); render(); });
  $("ntCtl").addEventListener("click", e => { const b = e.target.closest("button[data-n]"); if (!b || +b.dataset.n === state.nt) return; setSettings({ nt: +b.dataset.n }); render(); });
  $("tabs").addEventListener("click", e => { const b = e.target.closest(".tab"); if (!b) return; tab = +b.dataset.q; renderTabs(); renderWeeks(); });
  $("weeks").addEventListener("change", e => { if (e.target.matches(".chk")) toggle(+e.target.dataset.i, e.target); });
  $("weeks").addEventListener("click", e => {
    const b = e.target.closest(".nbtn"); if (!b) return;
    const i = +b.dataset.n;
    if (openNotes.has(i)) { openNotes.delete(i); noteCommit(i); render(); return; }
    openNotes.add(i); renderWeeks(); const ta = $("n-" + i); if (ta) ta.focus();
  });
  const go = v => { entering = true; view = v; history.replaceState(null, "", v === "today" ? location.pathname : "#" + v); flash = ""; render(); window.scrollTo(0, 0); };
  $("tabbar").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (b) go(b.dataset.v); });
  document.addEventListener("click", e => { const b = e.target.closest("[data-view]"); if (b) go(b.dataset.view); });
  $("begin").onclick = () => { setSettings({ on: true }); go("today"); };
  $("welcome").addEventListener("click", e => {
    const b = e.target.closest(".choice"); if (!b) return;
    const m = missed(), p = pos();
    if (b.dataset.c === "keep") setSettings({ lag: state.lag + (Math.min(p.idx, DAYS) - m[0]), mode: "", ack: 0 });
    else setSettings({ mode: b.dataset.c, ack: m.length });
    flash = "fresh"; render();
  });
  ["catch", "later"].forEach(id => $(id).addEventListener("change", e => { if (e.target.matches(".chk")) toggle(+e.target.dataset.i); }));
  $("today").addEventListener("click", e => { const b = e.target.closest("#markToday"); if (b) toggle(+b.dataset.i, b); });
  $("journal").addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    const i = +b.dataset.go; tab = Math.floor(i / 65); openNotes.add(i); view = "plan"; history.replaceState(null, "", "#plan"); render();
    const row = $("row-" + i); if (row) { row.scrollIntoView({ block: "center" }); const ta = $("n-" + i); if (ta) ta.focus({ preventScroll: true }); }
  });
  // Writing a reflection waits for sign-in too; afterwards the same box is focused again.
  document.addEventListener("focusin", e => {
    if (e.target.tagName !== "TEXTAREA" || !GOOGLE_CLIENT_ID || token) return;
    const id = e.target.id; e.target.blur();
    needSignIn(() => { const ta = $(id); if (ta) ta.focus(); });
  });
  document.addEventListener("input", e => {
    if (e.target.tagName !== "TEXTAREA") return;
    const i = +e.target.dataset.i; drafts[i] = e.target.value;
    state.days[i] = { done: isDone(i), note: e.target.value, t: Date.now() }; save(true);
  });
  document.addEventListener("focusout", e => {
    if (e.target.tagName !== "TEXTAREA") return;
    noteCommit(+e.target.dataset.i);
    setTimeout(() => { const a = document.activeElement; if (!(a && a.tagName === "TEXTAREA")) render(); }, 250);
  });
  let armed = null;
  $("reset").onclick = () => { // two taps, no browser dialog
    const b = $("reset");
    if (!armed) {
      b.classList.add("armed"); b.textContent = t().confirm;
      armed = setTimeout(() => { armed = null; b.classList.remove("armed"); b.textContent = t().reset; }, 4000);
      return;
    }
    clearTimeout(armed); armed = null; b.classList.remove("armed");
    state = fresh(); tab = null; view = "today"; history.replaceState(null, "", location.pathname); openNotes.clear(); Object.keys(drafts).forEach(k => delete drafts[k]);
    store.set(KEY, state); push(true); render(); // also deletes the synced copy
  };
  $("signout").onclick = () => {
    token = null; who = ""; syncMsg = "syncOut";
    try { google.accounts.id.disableAutoSelect(); } catch (e) {}
    renderSync();
  };
  $("lang").onclick = () => { lang = lang === "en" ? "ar" : "en"; store.set("five-day-plan-lang", lang); $("snap").hidden = true; render(); };
  $("theme").onclick = () => { theme = theme === "dark" ? "light" : "dark"; store.set("five-day-plan-theme", theme); render(); };
  render();
  startGoogle();
})();
