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
      startL: "Day 1", ntL: "New Testament per year", ntOpt: { 1: "Once", 2: "Twice", 4: "4 times" }, otL: "Old Testament per year", otOpt: { 1: "Once", 2: "Twice" },
      kf: (o, k) => [["Reading days", "260", "52 weeks × 5 days"], ["Chapters a day", chRange(o, k), `${otRange(o)} OT + ${k} NT`], ["New Testament", `${52 / k} weeks`, k === 1 ? "for one full reading" : `per full reading, ${k} a year`], ["Time a day", `~${mins(o, k)} min`, "at about 4 min a chapter"]],
      todayL: "Today", weekL: "My week", yearL: "The year at a glance", planL: "Day-by-day plan", planH: "Every day, ready to tick", dbdShow: "Show every day", dbdHide: "Hide every day", logMany: "Open the full plan: tick many days at once", catchGo: "Tick them all", wkAll: "Tick all 5", bulkDone: n => n === 1 ? "1 day ticked." : `${n} days ticked.`, rowHint: "Tap any day to tick it. Tap again to untick.", wPrev: "Earlier weeks", wNext: "Later weeks", bkHint: "Tap a book to see when I'll read it.", bkInfo: (b, a, z, n, c, w) => `<b>${b}</b> ${a} – ${z} · ${n === 1 ? "1 reading day" : n + " reading days"} · ${c} chapters${w ? ` · alongside ${w}` : ""}`,
      lgOT: o => `Old Testament: ${otRange(o)} chapters`, lgNT: k => `New Testament: ${k} chapter${k > 1 ? "s" : ""}`,
      days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], read: "Read", rest: "Rest or catch up",
      dayOf: n => `Day ${n} of 260`, weekN: w => `Week ${w}`, readOf: n => `of ${n} read`, ot: "Old Testament", nt: "New Testament", ntRound: (r, k) => `New Testament: time ${r} of ${k} through`, otRound: (r, k) => `Old Testament: time ${r} of ${k} through`, weekOf: w => `Week ${w} of 52`, soonTick: d => `I can tick my first reading on ${d}. Until then, read ahead and get ready.`, wkKey: "Tap a day to open its readings, then tick each one. Use the arrows for other weeks.", backNow: "This week",
      mark: "Mark as read", unmark: "Read ✓ · Undo", restH: "Rest day", restP: "No new reading today. Use it to catch up on anything I missed this week.",
      nextUp: d => `Next reading · ${d}`, before: d => `My plan starts ${d}. This is Day 1:`,
      complete: (o, k) => `Plan complete. I read the Old Testament ${enX[o]} and the New Testament ${enX[k]}.`,
      otRow: "Old Testament", otRowS: o => o === 1 ? "once through the year" : "twice, every 26 weeks", ntRow: "New Testament", ntRowS: k => ({ 1: "once through the year", 2: "twice, every 26 weeks", 4: "4 times, once a quarter" }[k]),
      q: n => `Q${n}`, qSub: (a, b) => `Weeks ${a}–${b}`, otLg: "Old Testament sections", ntLg: k => k === 1 ? "New Testament sections" : `New Testament sections (repeat every ${52 / k} weeks)`,
      og: ["Law", "History", "Poetry & Wisdom", "Major Prophets", "Minor Prophets"], ogShort: ["Law", "History", "Poetry", "Major", "Minor"], ng: ["Gospels", "Acts", "Paul's letters", "Hebrews & general letters", "Revelation"],
      ngMid: ["Gospels", "Acts", "Paul", "Heb–Jude", "Rev"], ngShort: ["Gospels", "Acts", "Paul", "Letters", "Rev"], otTag: "OT", ntTag: "NT",
      snap: d => `Day 1 has to be a Sunday, so the start moved to ${d}.`,
      calPrev: "Previous month", calNext: "Next month", calNote: "I read Sunday to Thursday. Friday and Saturday are off.",
      reflection: n => `Reflection · Day ${n}`, placeholder: "What stood out to me today?", addPhoto: "Add photo", photoMax: "Up to 6 photos a day.", photoErr: "A photo couldn't be saved. Please try again.", photoBusy: "Saving photo…", photoOpen: "Open photo", photoRm: "Remove photo", close: "Close", backToday: "Back to today", backNext: "Back to the next reading", readDone: "read", readHalf: "partly read", readNot: "not read yet", partTap: "Tap to tick", partOn: "Read ✓", bothHint: "Tick both readings to mark the day as read.", dayRead: "Both read. The day is marked as read.", fmtBar: "Formatting", fmtB: "Bold", fmtI: "Italic", fmtUl: "Bulleted list", fmtOl: "Numbered list", fmtQ: "Quote", addNote: "Add a reflection", editNote: "Edit reflection",
      journalL: "My reflections", journalH: n => n === 0 ? "No reflections yet" : n === 1 ? "1 reflection" : `${n} reflections`,
      journalEmpty: "Write one under today's reading. Each one becomes a card here.", zStatsH: "Every chapter counts", zStatsP: "My chapters and finished books start counting with my first reading.", zShelfH: "66 books, waiting on the shelf", zShelfP: "Each book fills in as I read it, from Genesis to Revelation.", zYearH: d => `My year begins ${d}`, zYearP: "A ring of 52 weeks. Each week I read grows taller.", zMomH: "Moments to celebrate", zMomP: "My first week, my first finished book, halfway… each one gets its own celebration.",
      reH: "My first reflection is waiting", reP: "A sentence is enough. Over the year these become a journal of what God showed me, day by day.", reGo: "Write today's reflection", reQ: ["What stood out to me today?", "What did this show me about God?", "Is there a verse I want to carry with me?", "What will I do differently today?", "What am I thankful for after reading?"], eH: n => n === 1 ? "My journey begins tomorrow" : `My journey begins in ${n} days`, eP: "Here's what fills in as I read.",
      eItems: [["Chapters and books", "Count up with every reading, from 0 to all 66 books."], ["My bookshelf", "Every book of the Bible stands on the shelf and fills in as I read it."], ["My year", "A ring of 52 weeks. Each week I read grows taller."], ["Moments", "My first week, my first finished book, halfway… each one celebrated."]], open: "Open in plan →",
      foot: (o, k) => `Old Testament chapters are spread evenly: 929 chapters ${o === 1 ? "over 260 days" : "every 130 days, twice a year"}. The New Testament has 260 chapters, so at ${k} a day I finish it every ${52 / k} weeks.`,
      reset: "Start over: clear my ticks and reflections", startOver: "Start over", chN: n => n === 1 ? "1 chapter" : `${n} chapters`, rzL: "My plan", confirm: "Tap again to delete ticks and reflections",
      syncH: "Sync", acctIn: "Sign in to sync", acctLocal: "On this device", acctOk: "synced", acctErr: "not synced", syncOff: "Saved on this device.", syncIn: e => `Synced with ${e}. My ticks, reflections and settings follow me to any device.`, syncOut: "Sign in with Google to keep my ticks and reflections on all my devices. Only I can see them.",
      syncBusy: "Syncing…", syncErr: "Couldn’t sync just now. Saved on this device.", syncAgain: "Please sign in again to keep syncing.", signout: "Sign out",
      vToday: "Today", vPlan: "Plan",
      dayN: n => `Day <span class="num">${n}</span> <span class="of">of 260</span>`, missedN: n => n === 1 ? "1 missed day" : `${n} missed days`, planBtn: "My plan",
      startRead: "Start reading", readP: p => `Read ${p}`, contRead: "Continue reading", openBible: "Open in the Bible", newTab: "opens Bible.com in a new tab",
      restSub: d => `Rest day. Next reading ${d}.`, beforeSub: d => `My plan starts ${d}.`, byCh: "Chapter by chapter", chRead: "read", chNot: "not read yet",
      shH: "My plan", pctRead: p => `${p}% read`, sd: "Start date", ed: "End date", catchBtn: "Catch up now",
      catchFine: e => `Read the days I missed, one after another, the way General Harrison did on his rest days. My plan still ends on ${e}.`,
      restCatch: "Rest day. Like General Harrison after a battle, use it to make up what I missed.",
      whyL: "Why this plan", whyP: "General Harrison's story, the reason behind this plan.", whyRead: "Read the story",
      story: [[["lab", "Why this plan"], ["h2", "The story of General William Harrison"], ["p", "William Harrison was an officer in the American army, and no soldier in his division won more medals in the Second World War. Eisenhower himself said it was the best infantry division of the war."]], [["pull", "Harrison was the first American to enter Belgium, walking at the front of the armies."], ["p", "He received almost every medal for bravery there is. He was also wounded in battle, which was very rare for a general."]], [["p", "When the Korean War came, President Eisenhower picked him to lead the long, tiring talks that would end it."], ["pull", "Why him? Because of his character and his ability to control himself."]], [["h2", "But that's not the best part of the story"], ["pull", "Busy as his life was, this man loved God's Word."]], [["p", "At 20, as a student at the military academy, he started a habit: the Old Testament **once every year**, and the New Testament **4 times every year**."], ["p", "He kept it up his whole life."]], [["p", "Even in the middle of the war, when a battle ended and they got two or three days of rest,"], ["pull", "he would sit and make up what he had missed."], ["p", "When the war ended, his reading was exactly on plan."]], [["p", "By 90, when his eyesight had weakened and he couldn't continue, he had read the Old Testament **70 times** and the New Testament **280 times**!"], ["p", "That's why people talked about his godliness and wisdom. God used him for 18 years to lead a Christian fellowship for officers."]], [["h3", "This story teaches me two things:"], ["num", "1. It's possible:"], ["p", "Even if I'm the busiest person in the world, I can feed on God's Word regularly. Nobody was busier than Harrison."]], [["num", "2. The Word shapes the mind:"], ["p", "Those closest to him said that everything in his life, at home, in faith and at work, followed God's Word. People were amazed at how well he knew the Bible, and how he drew light from it for every situation."]], [["p", "He lived just as the psalm says:"], ["psalm", "“How I love your law! It is my meditation all day. Your commandments make me wiser than my enemies, for your commandments are always with me. I have more understanding than all my teachers, for your testimonies are my meditation. I understand more than the aged, because I have kept your precepts.”"], ["ref", "Psalm 119:97–100, World English Bible"]], [["lab", "Why day after day"], ["hq", "“You cannot be profoundly influenced by that which you do not know.”"], ["cite", "R. Kent Hughes, Disciplines of a Godly Man"], ["p", "Filled with God's Word, my whole life can be shaped and guided by Him:"], ["areas", "My home|My children|My work|My decisions|My inner life"], ["pull", "That is why I read, day after day, year after year."]]],
      sEndH: "How about me?", sEndP: "How can I read the whole Bible in one year? Five days a week, a few chapters a day.", sEndGo: "Set up my plan", sEndOn: "Back to my plan", sIn: "I already have a plan. Sign in",
      lifeH: n => `Until I'm ${n}`, lifeL: "My birth year", lifeP: () => "On this plan, that's:", lifePast: (a, n) => `I'm past ${n}. Here is what 10 more years on this plan would bring:`, lifeNext: "The next 10 years", lifeAge: "my age now", lifeLeft: n => `years until ${n}`, lifeMore: "more years", lifeX: n => `${n}×`,
      lifeOT: "through the Old Testament", lifeNT: "through the New Testament", lifeEmpty: "Type my birth year to see how many times I could read the whole Bible.",
      lifePriv: "Kept on this device, and in my synced plan if I sign in.",
      setupBtn: "Set up my plan", sGoOn: "Continue", close: "Close", sNext: "Next", sPrev: "Back", sPause: "Hold to pause", sOf: (a, b) => `${a} of ${b}`,
      cqSum: (n, c, d) => `${n === 1 ? "1 day" : n + " days"} · ${c} chapters · about ${d}`, mins: m => `${m} min`, hrs: (h, m) => `${h} h${m ? " " + m + " min" : ""}`,
      cqOn: "Catching up", cqOf: (a, b) => `day ${a} of ${b}`, cqLeft: n => `${n} left`, cqStop: "Stop", cqNext: (a, b) => `Day ${a} read. Next: Day ${b}.`, cqDone: "All caught up! I'm back on the plan.",
      caught: "All caught up", caughtP: "No missed days. Friday and Saturday stay free for rest or catching up.", change: "Change start date or pace", dayRow: n => `Day ${n}`, openDay: "Open this day",
      jShow: "My journey: books and moments", jHide: "Hide my journey", vJournal: "Journal",
      jSearch: "Search my reflections…", jFilter: "Filter", jAll: "All", jPhotos: "With photos", jNone: "Nothing matches. Try another word or filter.", rOpen: "Read", rOf: (a, b) => `${a} of ${b}`, rEarlier: "Earlier", rLater: "Later", rEdit: "Edit",
      exBtn: "Export", exH: "Export my reflections", exPdf: "PDF to keep or print", exPdfD: "A clean booklet with each reflection's date, readings and photos. Choose Print, then Save to Files or Save as PDF.", exTxt: "Text file (Markdown)", exTxtD: "All the words, ready for Notes, Notion or Word.",
      exAll: n => `All ${n}`, exMonth: "This month", exDates: "Choose dates", exFrom: "From", exTo: "To", exNone: "No reflections in those dates.", exGo: "Export", exTitle: "My reflections", exSub: "Five-Day Bible Plan", exBusy: "Preparing my booklet…", exPopup: "Please allow pop-ups to make the PDF.", exDone: "Text file saved.", exPhotos: n => n === 1 ? "1 photo" : `${n} photos`,
      jCh: n => `chapters read of ${n}`, jBk: "books finished of 66", shelfL: "My bookshelf", shelfN: (a, b) => `${a} of ${b} books`,
      nowReading: (b, r, c) => `Now reading <b>${b}</b>: ${r} of ${c} chapters.`, yearRing: "My year", ringMid: (w, n) => `of ${n} weeks · ${w} to go`,
      ringBefore: "my year starts soon", ringDone: "all the way round", hereL: "I am here", tallerL: "Taller: more days read that week",
      momentsH: "Moments", mBook: "Book finished", mBookD: n => `All ${n} chapters.`, mStreak: "In a row", mStreakT: n => `${n} days`, mStreakD: b => `My best is ${b}.`,
      mWeeks: "Full weeks", mWeeksT: n => n === 1 ? "1 week" : `${n} weeks`, mWeeksD: "Five readings out of five.", mHalf: "Halfway", mHalfD: "130 readings behind me.",
      mTest: "Testament finished", mAll: "Journey complete", mAllT: "The whole Bible", mAllD: "66 books in 52 weeks.", mNext: "Coming up",
      mNextBook: n => n === 1 ? "1 chapter to go." : `${n} chapters to go.`, mHalfNext: n => `${n} readings away.`, mFirstT: "Day 1", mFirstD: "My first moment comes with my first reading.",
      showAll: n => `Show all ${n}`, showLess: "Show fewer", more: "Read more", less: "Show less", begin: "Begin my plan",
      h1a: "The Old Testament", h1b: "The New Testament", cm: ",", h1c: "Starting", beginGo: "Begin my plan →", setupNew: "Set up my plan", setupNewP: "Pick when to start and how often to read each Testament. I can change all of it any time.",
      setupOn: "My plan", setupOnP: "Change it any time. My ticks and reflections stay with their days.",
      sDone: "Days read", sCh: "Chapters read", sWeek: "This week", sFinish: "Finish line", of5: n => `${n} of 5`,
      catchN: n => n === 1 ? "1 reading to catch up" : `${n} readings to catch up`, catchP: "No rush. Friday and Saturday are made for this.",
      catchRest: "Good day to catch up. Start with these:", catchSpread: "Today's extra, to catch up gently:",
      laterN: n => n === 1 ? "1 reading saved for later" : `${n} readings saved for later`, laterGo: "See them in Plan →",
      laterH: "Read later", laterP: "Pick them up whenever I can. There’s no deadline.",
      welH: "Welcome back.", welP: n => `Life happens. ${n} readings are waiting, and that's fine. How do I want to carry on?`,
      welKeep: "Keep going", welKeepP: "Pick up where I stopped. My plan moves later to fit.",
      welToday: "Join today", welTodayP: "Read with today's plan. Missed readings wait in a list for later.",
      welSpread: "Spread it out", welSpreadP: "Keep the dates, and add a little catching up to rest days.",
      fresh: "A fresh start. Today's reading is below.",
      cheer: ["Well done.", "Beautiful.", "Another day in the Word.", "Keep going, one day at a time.", "Faithful in little things."],
      cheerDay: n => `Day ${n} read.`, streakN: n => `<span class="num" id="streakNum">${n}</span>-day streak`, streak0: "Start a streak today", streakBest: n => `Best ${n}`,
      streakMile: n => `${n} in a row!`, cheerWeek: "A full week. Five for five!", cheerAll: "I finished the whole plan!",
      gateH: "Sign in to save", gateP: "Sign in with Google so my ticks and reflections are saved and follow me to all my devices.", gateClose: "Not now", lang: "عربي", light: "Light", dark: "Dark", locale: "en-GB" },
    ar: { back: "كل الدراسات →", eyebrow: "دراسات في الكتاب المقدس · من الحد للخميس",
      h1: (o, k) => o === 1 && k === 1 ? 'الكتاب المقدس كله <span class="grad">في سنة</span>.' : o >= k ? `العهد القديم <span class="grad">${arX[o]}</span>، والعهد الجديد ${arX[k]}.` : `العهد القديم ${arX[o]}، والعهد الجديد <span class="grad">${arX[k]}</span>.`,
      lede: (o, k) => `سنة كاملة، خمس أيام في الأسبوع. كل يوم قراءة فيه ${otRange(o)} أصحاحات من العهد القديم و${arCh(k)} من العهد الجديد. الجمعة والسبت للراحة أو أعوّض اللي فاتني.`,
      startL: "أول يوم (لازم يكون حد)", ntL: "العهد الجديد في السنة", ntOpt: { 1: "مرة", 2: "مرتين", 4: "4 مرات" }, otL: "العهد القديم في السنة", otOpt: { 1: "مرة", 2: "مرتين" },
      kf: (o, k) => [["أيام القراءة", "260", "52 أسبوع × 5 أيام"], ["أصحاحات في اليوم", chRange(o, k), `${otRange(o)} قديم + ${k} جديد`], ["العهد الجديد", `${52 / k} أسبوع`, k === 1 ? "علشان أقراه مرة كاملة" : `للمرة الواحدة، ${k === 2 ? "مرتين" : "4 مرات"} في السنة`], ["الوقت في اليوم", `~${mins(o, k)} دقيقة`, "حوالي 4 دقايق للأصحاح"]],
      todayL: "النهارده", weekL: "أسبوعي", yearL: "السنة كلها في نظرة", planL: "الخطة يوم بيوم", planH: "كل يوم، جاهز تعلّم عليه", dbdShow: "اعرض كل الأيام", dbdHide: "اخفي كل الأيام", logMany: "افتح الخطة كلها: علّم على أيام كتير مرة واحدة", catchGo: "علّم عليهم كلهم", wkAll: "علّم على الخمسة", bulkDone: n => n === 1 ? "اتعلّم على يوم واحد." : `اتعلّم على ${n} أيام.`, rowHint: "دوس على أي يوم علشان تعلّم عليه، ودوس تاني علشان تشيل العلامة.", wPrev: "الأسابيع اللي فاتت", wNext: "الأسابيع الجاية", bkHint: "دوس على أي سفر علشان أعرف هقراه إمتى.", bkInfo: (b, a, z, n, c, w) => `<b>${b}</b> ${a} – ${z} · ${n === 1 ? "يوم قراءة واحد" : n + " أيام قراءة"} · ${c} أصحاح${w ? ` · ومعاه ${w}` : ""}`,
      lgOT: o => `العهد القديم: ${otRange(o)} أصحاحات`, lgNT: k => `العهد الجديد: ${arCh(k)}`,
      days: ["الحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"], read: "قراءة", rest: "راحة أو تعويض",
      dayOf: n => `يوم ${n} من 260`, weekN: w => `أسبوع ${w}`, readOf: n => `من ${n}`, ot: "العهد القديم", nt: "العهد الجديد", ntRound: (r, k) => `العهد الجديد: المرة ${r} من ${k}`, otRound: (r, k) => `العهد القديم: المرة ${r} من ${k}`, weekOf: w => `أسبوع ${w} من 52`, soonTick: d => `أقدر أعلّم أول قراءة يوم ${d}. لحد ساعتها اقرا واستعد.`, wkKey: "دوس على أي يوم علشان تفتح قرايته، وبعدين علّم على كل قراية. استخدم الأسهم للأسابيع التانية.", backNow: "الأسبوع ده",
      mark: "علّم إني قريته", unmark: "قريته ✓ · رجوع", restH: "يوم راحة", restP: "مفيش قراءة جديدة النهارده. فرصة أعوّض أي حاجة فاتتني الأسبوع ده.",
      nextUp: d => `القراءة الجاية · ${d}`, before: d => `خطتي هتبدأ ${d}. ده أول يوم:`,
      complete: (o, k) => `خلّصت الخطة! قريت العهد القديم ${arX[o]} والعهد الجديد ${arX[k]}.`,
      otRow: "العهد القديم", otRowS: o => o === 1 ? "مرة واحدة في السنة" : "مرتين، كل 26 أسبوع", ntRow: "العهد الجديد", ntRowS: k => ({ 1: "مرة واحدة في السنة", 2: "مرتين، كل 26 أسبوع", 4: "4 مرات، مرة كل ربع سنة" }[k]),
      q: n => `الربع ${n}`, qSub: (a, b) => `أسابيع ${a}–${b}`, otLg: "أقسام العهد القديم", ntLg: k => k === 1 ? "أقسام العهد الجديد" : `أقسام العهد الجديد (بتتكرر كل ${52 / k} أسبوع)`,
      og: ["أسفار موسى", "الأسفار التاريخية", "الشعر والحكمة", "الأنبياء الكبار", "الأنبياء الصغار"], ogShort: ["موسى", "التاريخ", "الشعر", "الكبار", "الصغار"], ng: ["الأناجيل", "أعمال الرسل", "رسايل بولس", "العبرانيين والرسايل العامة", "الرؤيا"],
      ngMid: ["الأناجيل", "الأعمال", "بولس", "العبرانيين–يهوذا", "الرؤيا"], ngShort: ["الأناجيل", "أع", "بولس", "الرسايل", "رؤ"], otTag: "ق", ntTag: "ج",
      snap: d => `أول يوم لازم يكون حد، فالبداية اتنقلت لـ ${d}.`,
      calPrev: "الشهر اللي فات", calNext: "الشهر الجاي", calNote: "بقرا من الحد للخميس، والجمعة والسبت راحة.",
      reflection: n => `تأمل · يوم ${n}`, placeholder: "إيه اللي لمسني النهارده؟", addPhoto: "ضيف صورة", photoMax: "لحد 6 صور في اليوم.", photoErr: "في صورة ما اتحفظتش. جرّب تاني.", photoBusy: "بنحفظ الصورة…", photoOpen: "افتح الصورة", photoRm: "شيل الصورة", close: "اقفل", backToday: "ارجع للنهارده", backNext: "ارجع للقراية الجاية", readDone: "اتقرا", readHalf: "اتقرا جزء منه", readNot: "لسه ما اتقراش", partTap: "دوس علشان تعلّم", partOn: "اتقرا ✓", bothHint: "علّم على القرايتين علشان اليوم يتحسب مقروء.", dayRead: "القرايتين اتقروا، واليوم اتحسب مقروء.", fmtBar: "التنسيق", fmtB: "عريض", fmtI: "مائل", fmtUl: "قائمة نقط", fmtOl: "قائمة أرقام", fmtQ: "اقتباس", addNote: "اكتب تأمل", editNote: "عدّل التأمل",
      journalL: "تأملاتي", journalH: n => n === 0 ? "لسه مفيش تأملات" : n === 1 ? "تأمل واحد" : n === 2 ? "تأملين" : `${n} تأملات`,
      journalEmpty: "اكتب تأمل تحت قراءة النهارده. كل تأمل هيبقى كارت هنا.", zStatsH: "كل أصحاح بيتحسب", zStatsP: "الأصحاحات والأسفار اللي خلصتها بتبدأ تتعد من أول قراءة.", zShelfH: "66 سفر مستنيين على الرف", zShelfP: "كل سفر بيتملى وأنا بقراه، من التكوين للرؤيا.", zYearH: d => `سنتي تبدأ ${d}`, zYearP: "دايرة من 52 أسبوع. كل أسبوع أقرا فيه بيطول.", zMomH: "لحظات للاحتفال", zMomP: "أول أسبوع، أول سفر أخلصه، نص الطريق… كل واحدة ليها احتفالها.",
      reH: "أول تأمل ليا مستنيني", reP: "جملة واحدة كفاية. على مدار السنة هيبقوا دفتر باللي ربنا وراهولي يوم بيوم.", reGo: "اكتب تأمل النهارده", reQ: ["إيه اللي لفت نظري النهارده؟", "القراءة دي ورّتني إيه عن ربنا؟", "فيه آية عايز أشيلها معايا؟", "إيه اللي هعمله بشكل مختلف النهارده؟", "إيه اللي بشكر ربنا عليه بعد القراءة؟"], eH: n => n === 1 ? "رحلتي تبدأ بكرة" : `رحلتي تبدأ بعد ${n} أيام`, eP: "ده اللي هيتملى وأنا بقرا.",
      eItems: [["الأصحاحات والأسفار", "بتزيد مع كل قراءة، لحد ما أخلّص الـ66 سفر."], ["مكتبتي", "كل أسفار الكتاب واقفة على الرف وبتتملى وأنا بقراها."], ["سنتي", "دايرة من 52 أسبوع. كل أسبوع أقرا فيه بيطول."], ["لحظات", "أول أسبوع، أول سفر أخلصه، نص الطريق… كل واحدة ليها احتفال."]], open: "افتحه في الخطة ←",
      foot: (o, k) => `أصحاحات العهد القديم متوزعة بالتساوي: 929 أصحاح ${o === 1 ? "على 260 يوم" : "كل 130 يوم، مرتين في السنة"}. العهد الجديد 260 أصحاح، فلو قريت ${arCh(k)} في اليوم هخلّصه كل ${52 / k} أسبوع.`,
      reset: "ابدأ من الأول: امسح العلامات والتأملات", startOver: "ابدأ من الأول", chN: n => n === 1 ? "أصحاح واحد" : `${n} أصحاح`, rzL: "خطتي", confirm: "دوس تاني علشان تمسح العلامات والتأملات",
      syncH: "المزامنة", acctIn: "ادخل للمزامنة", acctLocal: "على الجهاز ده", acctOk: "متزامن", acctErr: "مش متزامن", syncOff: "محفوظ على الجهاز ده.", syncIn: e => `متزامن مع ${e}. علاماتي وتأملاتي وإعداداتي معايا على أي جهاز.`, syncOut: "ادخل بجوجل علشان علاماتي وتأملاتي تبقى على كل أجهزتي. محدش غيري يقدر يشوفها.",
      syncBusy: "بيتزامن…", syncErr: "مقدرناش نزامن دلوقتي. محفوظ على الجهاز ده.", syncAgain: "ادخل تاني علشان المزامنة تكمّل.", signout: "اخرج",
      vToday: "النهارده", vPlan: "الخطة",
      dayN: n => `اليوم <span class="num">${n}</span> <span class="of">من 260</span>`, missedN: n => n === 1 ? "يوم واحد فاتني" : n === 2 ? "يومين فاتوني" : n <= 10 ? `${n} أيام فاتتني` : `${n} يوم فاتني`, planBtn: "خطتي",
      startRead: "ابدأ القراءة", readP: p => `اقرا ${p}`, contRead: "كمّل القراءة", openBible: "افتح في الكتاب المقدس", newTab: "بيفتح Bible.com في صفحة جديدة",
      restSub: d => `يوم راحة. القراية الجاية ${d}.`, beforeSub: d => `خطتي تبدأ ${d}.`, byCh: "أصحاح أصحاح", chRead: "اتقرا", chNot: "لسه ما اتقراش",
      shH: "خطتي", pctRead: p => `قريت ${p}%`, sd: "تاريخ البداية", ed: "تاريخ النهاية", catchBtn: "عوّض دلوقتي",
      catchFine: e => `اقرا الأيام اللي فاتتني ورا بعض، زي ما الجنرال هاريسون كان بيعمل في أيام راحته. خطتي لسه هتخلص ${e}.`,
      restCatch: "يوم راحة. زي الجنرال هاريسون بعد المعركة، فرصة أعوّض اللي فاتني.",
      whyL: "ليه الخطة دي", whyP: "حكاية الجنرال هاريسون، وهي السبب ورا الخطة دي.", whyRead: "اقرا الحكاية",
      story: [[["lab", "ليه الخطة دي"], ["h2", "حكاية الجنرال ويليام هاريسون"], ["p", "ويليام هاريسون كان ظابط في الجيش الأمريكي، وكان أكتر جندي خد أوسمة في الفرقة بتاعته في الحرب العالمية التانية. أيزنهاور نفسه قال إن الفرقة دي كانت أحسن فرقة مشاة في الحرب."]], [["pull", "هاريسون كان أول أمريكي يدخل بلجيكا، وكان ماشي في أول الجيوش."], ["p", "خد تقريبًا كل وسام شجاعة موجود، وكمان اتصاب في المعركة، وده كان نادر جدًا إن جنرال يتصاب."]], [["p", "ولما قامت حرب كوريا، اختاره الرئيس أيزنهاور عشان يقود المفاوضات الطويلة والمتعبة اللي هتنهي الحرب."], ["pull", "اختاره ليه؟ عشان أخلاقه وقدرته إنه يمسك نفسه."]], [["h2", "بس الحلو في الحكاية مش هنا"], ["pull", "الراجل ده، رغم إن حياته كانت مشغولة جدًا، كان راجل بيحب كلمة ربنا."]], [["p", "وهو عنده ٢٠ سنة، وطالب في الكلية الحربية، بدأ عادة: يقرا العهد القديم **مرة كل سنة**، والعهد الجديد **٤ مرات كل سنة**."], ["p", "وفضل على العادة دي طول عمره."]], [["p", "حتى في وسط الحرب، كان لما تخلص المعركة وياخدوا يومين تلاتة راحة،"], ["pull", "يقعد يعوّض اللي فاته."], ["p", "ولما الحرب خلصت، كان ماشي في القراية بالظبط زي ما هو مخطط."]], [["p", "ولما وصل لسن ٩٠ سنة، ونظره ضعف وماقدرش يكمل، كان قرا العهد القديم **٧٠ مرة**، والعهد الجديد **٢٨٠ مرة**!"], ["p", "عشان كده الناس كانت بتتكلم عن تقواه وحكمته. وربنا استخدمه ١٨ سنة يقود شركة مسيحية للظباط."]], [["h3", "الحكاية دي بتعلّمني حاجتين:"], ["num", "1. ممكن:"], ["p", "حتى لو أنا أكتر واحد مشغول في الدنيا، أقدر أتغذى على كلمة ربنا بانتظام. ماحدش كان مشغول أكتر من هاريسون."]], [["num", "2. الكلمة بتشكّل العقل:"], ["p", "أقرب الناس ليه قالوا إن كل حاجة في حياته، في البيت وفي الإيمان وفي الشغل، كانت ماشية بكلمة ربنا. والناس كانت مستغربة إزاي يعرف الكتاب المقدس كده، وإزاي يطلّع منه نور لكل موقف في الحياة."]], [["p", "وعاش بالظبط زي ما المزمور بيقول:"], ["psalm", "«كم أحببت شريعتك! اليوم كله هي لهجي. وصيتك جعلتني أحكم من أعدائي، لأنها إلى الدهر هي لي. أكثر من كل معلمي تعقلت، لأن شهاداتك هي لهجي. أكثر من الشيوخ فطنت، لأني حفظت وصاياك.»"], ["ref", "مزمور ١١٩: ٩٧-١٠٠"]], [["lab", "ليه كل يوم"], ["hq", "«مش ممكن تتأثر بعمق بحاجة إنت مش عارفها.»"], ["cite", "كنت هيوز، ⁦Disciplines of a Godly Man⁩"], ["p", "لما أتملي بكلمة ربنا، حياتي كلها تقدر تتشكّل وتمشي بيه:"], ["areas", "بيتي|ولادي|شغلي|قراراتي|حياتي من جوه"], ["pull", "عشان كده بقرا يوم ورا يوم، وسنة ورا سنة."]]],
      sEndH: "وأنا؟", sEndP: "إزاي أقرا الكتاب المقدس كله في سنة؟ خمس أيام في الأسبوع، كام أصحاح كل يوم.", sEndGo: "جهّز خطتي", sEndOn: "ارجع لخطتي", sIn: "عندي خطة؟ سجّل دخول",
      lifeH: n => `لحد ما أبقى ${n} سنة`, lifeL: "سنة ميلادي", lifeP: () => "على الخطة دي، ده معناه:", lifePast: (a, n) => `عدّيت الـ${n}. ده اللي هقراه في عشر سنين كمان على الخطة دي:`, lifeNext: "العشر سنين الجايين", lifeAge: "سني دلوقتي", lifeLeft: n => `سنة لحد الـ${n}`, lifeMore: "سنين كمان", lifeX: n => `${n} مرة`,
      lifeOT: "أقرا العهد القديم", lifeNT: "أقرا العهد الجديد", lifeEmpty: "اكتب سنة ميلادي وأشوف هقرا الكتاب المقدس كله كام مرة.",
      lifePriv: "بتتحفظ على جهازي، وفي خطتي المتزامنة لو سجّلت دخول.",
      setupBtn: "جهّز خطتي", sGoOn: "كمّل", close: "اقفل", sNext: "اللي بعده", sPrev: "اللي قبله", sPause: "دوس واستنى عشان توقّف", sOf: (a, b) => `${a} من ${b}`,
      cqSum: (n, c, d) => `${n === 1 ? "يوم واحد" : n === 2 ? "يومين" : n <= 10 ? n + " أيام" : n + " يوم"} · ${c} أصحاح · حوالي ${d}`, mins: m => `${m} دقيقة`, hrs: (h, m) => `${h === 1 ? "ساعة" : h === 2 ? "ساعتين" : h + " ساعات"}${m ? " و" + m + " دقيقة" : ""}`,
      cqOn: "بعوّض", cqOf: (a, b) => `يوم ${a} من ${b}`, cqLeft: n => `فاضل ${n}`, cqStop: "وقّف", cqNext: (a, b) => `قريت اليوم ${a}. اللي بعده: اليوم ${b}.`, cqDone: "عوّضت كل اللي فاتني! رجعت على الخطة.",
      caught: "مفيش حاجة فاتتني", caughtP: "مفيش أيام فاتتني. الجمعة والسبت للراحة أو التعويض.", change: "غيّر تاريخ البداية أو السرعة", dayRow: n => `اليوم ${n}`, openDay: "افتح اليوم ده",
      jShow: "رحلتي: الأسفار واللحظات", jHide: "اخفي رحلتي", vJournal: "التأملات",
      jSearch: "دوّر في تأملاتي…", jFilter: "فلتر", jAll: "الكل", jPhotos: "بصور", jNone: "مفيش حاجة مطابقة. جرّب كلمة أو فلتر تاني.", rOpen: "اقرا", rOf: (a, b) => `${a} من ${b}`, rEarlier: "الأقدم", rLater: "الأحدث", rEdit: "عدّل",
      exBtn: "تصدير", exH: "صدّر تأملاتي", exPdf: "PDF أحفظه أو أطبعه", exPdfD: "كتيّب مرتب فيه تاريخ كل تأمل وقرايته وصوره. اختار طباعة، وبعدين احفظه في الملفات أو كـ PDF.", exTxt: "ملف نصي (Markdown)", exTxtD: "كل الكلام، جاهز للـ Notes أو Notion أو Word.",
      exAll: n => `الكل (${n})`, exMonth: "الشهر ده", exDates: "اختار التواريخ", exFrom: "من", exTo: "لحد", exNone: "مفيش تأملات في التواريخ دي.", exGo: "صدّر", exTitle: "تأملاتي", exSub: "خطة الخمس أيام", exBusy: "بنجهّز الكتيّب…", exPopup: "اسمح بالنوافذ المنبثقة علشان نعمل الـ PDF.", exDone: "الملف النصي اتحفظ.", exPhotos: n => n === 1 ? "صورة واحدة" : n === 2 ? "صورتين" : `${n} صور`,
      jCh: n => `أصحاح قريته من ${n}`, jBk: "سفر خلّصته من 66", shelfL: "مكتبتي", shelfN: (a, b) => `${a} من ${b} سفر`,
      nowReading: (b, r, c) => `بقرا <b>${b}</b> دلوقتي: ${r} من ${c} أصحاح.`, yearRing: "سنتي", ringMid: (w, n) => `من ${n} أسبوع · فاضل ${w}`,
      ringBefore: "سنتي هتبدأ قريب", ringDone: "اللفة كلها", hereL: "أنا هنا", tallerL: "كل ما أطول: قريت أيام أكتر في الأسبوع ده",
      momentsH: "لحظات", mBook: "خلّصت سفر", mBookD: n => `كل الـ ${n} أصحاح.`, mStreak: "ورا بعض", mStreakT: n => `${n} ${n <= 10 ? "أيام" : "يوم"}`, mStreakD: b => `أحسن رقم ليا ${b}.`,
      mWeeks: "أسابيع كاملة", mWeeksT: n => n === 1 ? "أسبوع" : n === 2 ? "أسبوعين" : `${n} ${n <= 10 ? "أسابيع" : "أسبوع"}`, mWeeksD: "خمس قراءات من خمسة.", mHalf: "نص الطريق", mHalfD: "130 قراءة ورايا.",
      mTest: "خلّصت عهد", mAll: "الرحلة كملت", mAllT: "الكتاب المقدس كله", mAllD: "66 سفر في 52 أسبوع.", mNext: "جاي",
      mNextBook: n => n === 1 ? "فاضل أصحاح واحد." : `فاضل ${n} أصحاح.`, mHalfNext: n => `فاضل ${n} قراءة.`, mFirstT: "أول يوم", mFirstD: "أول لحظة هتيجي مع أول قراءة.",
      showAll: n => `اعرض الكل (${n})`, showLess: "اعرض أقل", more: "اقرا أكتر", less: "اقفل", begin: "ابدأ خطتي",
      h1a: "العهد القديم", h1b: "والعهد الجديد", cm: "،", h1c: "نبدأ", beginGo: "ابدأ خطتي ←", setupNew: "جهّز خطتي", setupNewP: "أختار هبدأ إمتى وهقرا كل عهد كام مرة. أقدر أغيّر كل ده في أي وقت.",
      setupOn: "خطتي", setupOnP: "غيّرها في أي وقت. علاماتي وتأملاتي بتفضل مع أيامها.",
      sDone: "أيام قريتها", sCh: "أصحاحات قريتها", sWeek: "الأسبوع ده", sFinish: "خط النهاية", of5: n => `${n} من 5`,
      catchN: n => n === 1 ? "قراءة واحدة أعوّضها" : n === 2 ? "قرايتين أعوّضهم" : `${n} قراءات أعوّضها`, catchP: "على راحتي. الجمعة والسبت معمولين لكده.",
      catchRest: "يوم حلو أعوّض فيه. ابدأ بدول:", catchSpread: "زيادة صغيرة النهارده علشان أعوّض بهدوء:",
      laterN: n => n === 1 ? "قراءة واحدة محفوظة لبعدين" : `${n} قراءات محفوظة لبعدين`, laterGo: "شوفهم في الخطة ←",
      laterH: "اقراها بعدين", laterP: "أقراها وقت ما أقدر. مفيش ميعاد.",
      welH: "نورت تاني.", welP: n => `بتحصل. فيه ${n} قراءات مستنياني، وده عادي. أحب أكمّل إزاي؟`,
      welKeep: "كمّل من مكاني", welKeepP: "ابدأ من آخر حتة وقفت عندها، والخطة تتأخر علشان تناسبني.",
      welToday: "انضم للنهارده", welTodayP: "اقرا مع خطة النهارده، واللي فاتني يستناني في لستة لبعدين.",
      welSpread: "وزّعها", welSpreadP: "خلي التواريخ زي ما هي، وزوّد شوية تعويض في أيام الراحة.",
      fresh: "بداية جديدة. قراءة النهارده تحت.",
      cheer: ["يوم حلو.", "جميل جدًا.", "يوم كمان مع الكلمة.", "خطوة كمان لقدام.", "أمين في القليل."],
      cheerDay: n => `قريت يوم ${n}.`, streakN: n => n === 1 ? `يوم <span class="num" id="streakNum">1</span>، كمّل!` : `<span class="num" id="streakNum">${n}</span> ${n === 2 ? "يومين" : n <= 10 ? "أيام" : "يوم"} ورا بعض`, streak0: "ابدأ سلسلة النهارده", streakBest: n => `أحسن ${n}`,
      streakMile: n => `${n} ${n <= 10 ? "أيام" : "يوم"} ورا بعض!`, cheerWeek: "أسبوع كامل. خمسة من خمسة!", cheerAll: "خلّصت الخطة كلها!",
      gateH: "ادخل علشان أحفظ", gateP: "ادخل بجوجل علشان علاماتي وتأملاتي تتحفظ وتبقى معايا على كل أجهزتي.", gateClose: "مش دلوقتي", lang: "English", light: "فاتح", dark: "غامق", locale: "ar-EG-u-nu-latn" },
  };
  const GC = ["var(--g1)", "var(--g2)", "var(--g3)", "var(--g4)", "var(--g5)"];
  const FLAME = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2c1 3.5-1.5 5.5-1.5 8a2.5 2.5 0 0 0 5 0c0-1-.3-1.8-.8-2.6C17.6 9 19 11.5 19 14a7 7 0 0 1-14 0c0-4.5 4-6.5 7-12z"/></svg>';
  const MILES = [3, 5, 10, 15, 20, 30, 40, 50, 75, 100, 150, 200, 260];
  const CAL_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  const PENCIL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} if (PREFS.includes(k)) prefsKeep(); },
  };
  // iPhone gives a new Home Screen app a copy of Safari's cookies but not of its storage. So how I like the page (language,
  // colours, look, text size) also sits in a cookie, and the app opens the same way the first time.
  const PREFS = ["lang", "theme", "look", "looks", "day-shape", "size", "write"].map(k => "five-day-plan-" + k), PC = "fdp-prefs";
  const prefsKeep = () => { document.cookie = PC + "=" + encodeURIComponent(JSON.stringify(PREFS.map(k => store.get(k)))) + "; Path=/five-day-plan; Max-Age=15552000; Secure; SameSite=Strict"; };
  if (PREFS.some(k => store.get(k) !== null)) prefsKeep();
  else if (matchMedia("(display-mode: standalone)").matches) try { const c = document.cookie.split("; ").find(x => x.startsWith(PC + "=")); if (c) JSON.parse(decodeURIComponent(c.slice(PC.length + 1))).forEach((v, i) => { if (v !== null && PREFS[i]) localStorage.setItem(PREFS[i], JSON.stringify(v)); }); } catch (e) {}
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fresh = () => F.cleanState({ ...F.startOn(new Date()), nt: 1, on: false, st: 0, days: {} });
  let state = F.cleanState(store.get(KEY)) || fresh();
  let lang = store.get("five-day-plan-lang") === "ar" ? "ar" : "en";
  let theme = store.get("five-day-plan-theme") === "light" ? "light" : "dark";
  let view = location.hash === "#journal" ? "journal" : location.hash === "#story" ? "story" : "today", flash = "";
  const drafts = {};
  const t = () => T[lang];
  // Making a date formatter is slow (the year list needs hundreds of dates), so each kind is made once.
  const fmts = new Map();
  const fmt = (d, o) => { const k = t().locale + JSON.stringify(o); let f = fmts.get(k); if (!f) fmts.set(k, f = new Intl.DateTimeFormat(t().locale, o)); return f.format(d); };
  const fmtLong = d => fmt(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  // "Sun, 3 Jan, 2027" / "الحد، 3 يناير 2027"
  const fmtStart = d => lang === "ar" ? `${t().days[d.getDay()]}، ${fmt(d, { day: "numeric", month: "long" })} ${d.getFullYear()}`
    : `${fmt(d, { weekday: "short" })}, ${fmt(d, { day: "numeric", month: "short" })}, ${d.getFullYear()}`;
  const fmtShort = d => fmt(d, { day: "numeric", month: "short" });
  // "Fri, 1 Jan" / "الجمعة، 1 يناير": every card in the Journal, and the day on Today
  const fmtDay = d => (lang === "ar" ? `${t().days[d.getDay()]}، ` : fmt(d, { weekday: "short" }) + ", ") + fmtShort(d);
  // The personal journal's entries share the reflections' code. Their key is the moment they were begun, so it is never a reading day's.
  const isMine = F.isMine, dateOf = i => isMine(i) ? F.fromIso(((state.mine || {})[i] || {}).d) || new Date(i) : F.dateOf(state.start, i, state.lag);
  const pos = () => F.position(state.start, new Date(), state.lag);
  // Weeks run Sunday to Thursday. A plan begun on a Tuesday has three days in its first week and two in a 53rd.
  const wOff = () => state.lag % 5, WK = () => Math.ceil((DAYS + wOff()) / 5), weekOf = i => Math.floor((i + wOff()) / 5);
  const wkDays = w => [0, 1, 2, 3, 4].map(d => w * 5 + d - wOff()).filter(i => i >= 0 && i < DAYS), wkDone = w => wkDays(w).filter(isDone).length;
  // Not begun yet: a Day 1 that has passed, left from an earlier visit, becomes today.
  let dayPicked = false;
  const startNow = () => { if (!state.on && !dayPicked && F.iso(dateOf(0)) < F.iso(new Date())) Object.assign(state, F.startOn(new Date())); };
  startNow();
  const dayName = i => t().days[dateOf(i).getDay()];
  // Readings before today that aren't ticked, oldest first. Today's reading is never "missed".
  const missed = () => { const p = pos(), due = p.kind === "before" ? 0 : Math.min(p.idx, DAYS), m = []; for (let i = 0; i < due; i++) if (!isDone(i)) m.push(i); return m; };
  const isDone = i => !!(state.days[i] && state.days[i].done);
  const partDone = (i, l) => isDone(i) || !!(state.days[i] && state.days[i][l]);
  // A day can hold several reflections. Each has a key: the first is the day's own number (12), the others 12.1 to 12.5.
  const dayOf = k => Math.floor(k), slotOf = k => Math.round((k - dayOf(k)) * 10), keyOf = (i, s) => s ? i + s / 10 : i;
  const recOf = k => { if (isMine(k)) return (state.mine || {})[k] || {}; const d = state.days[dayOf(k)] || {}, s = slotOf(k); return s ? (d.more || {})[s] || {} : d; };
  // The date of one reflection: its reading day's, unless I gave it another. dayWhen: of a day's reflections together.
  const whenOf = k => !isMine(k) && F.fromIso(recOf(k).dt) || dateOf(dayOf(k)), dayWhen = i => { const ds = refs(i).map(whenOf); return !ds.length ? whenOf(i) : ds.every(d => +d === +ds[0]) ? ds[0] : dateOf(i); };
  const recSet = (k, p) => { if (isMine(k)) { state.mine = { ...state.mine, [k]: { d: F.iso(new Date(k)), note: "", ...recOf(k), ...p, t: Date.now() } }; return; }
    const i = dayOf(k), s = slotOf(k), d = { done: false, note: "", ...state.days[i] };
    state.days[i] = { ...d, ...(s ? { more: { ...d.more, [s]: { note: "", ...(d.more || {})[s], ...p } } } : p), t: Date.now() }; };
  const noteOf = k => (k in drafts) ? drafts[k] : recOf(k).note || "";
  const refs = i => (isMine(i) ? [i] : Array.from({ length: F.REFL_MAX }, (_, s) => keyOf(i, s))).filter(k => noteOf(k).trim() || recOf(k).sn || vJobs.has(k) || isMine(k) && phOf(k).length);
  const mineIds = () => Object.keys(state.mine || {}).map(Number).filter(k => refs(k).length).sort((a, b) => b - a);
  const allRefs = () => [...Object.keys(state.days).map(Number).flatMap(refs), ...mineIds()];
  const doneCount = () => Object.keys(state.days).filter(i => state.days[i].done).length;
  const otP = i => isMine(i) ? "" : F.passage(F.otDay(i, state.ot), F.OT, lang), ntP = i => isMine(i) ? "" : F.passage(F.ntDay(i, state.nt), F.NT, lang);

  // ---------- sync (Google sign-in + /api/five-day-plan) ----------
  let token = null, who = "", whoName = "", whoFull = "", whoPic = "", syncMsg = GOOGLE_CLIENT_ID ? "syncOut" : "syncOff", queue = Promise.resolve(), pushTimer = null;
  const api = (method, body, sent = token) => fetch("/api/five-day-plan", {
    method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).then(r => {
    if (r.status === 401) { signedOutHere(sent); throw new Error("signed out"); }
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.status === 204 ? null : r.json();
  });
  function push(wipe) {
    if (!token) return;
    const body = wipe ? null : { ...state, v: 8 }; // v: this page knows days with several reflections (2), single chapters (3), the personal journal (4) its photos (5) and which of them are only kept (6), reflections with a date of their own (7) and pinned ones (8)
    queue = queue.then(() => body ? api("PUT", body) : api("DELETE"))
      .then(() => { syncMsg = "syncIn"; }, () => { if (syncMsg !== "syncAgain") syncMsg = "syncErr"; })
      .then(renderSync);
  }
  async function pull() {
    if (!token) return;
    syncMsg = "syncBusy"; renderSync();
    try {
      const { state: cloud, looks, drive } = await api("GET"), relook = looksAllowed(looks);
      const merged = F.mergeState(cloud, state);
      const changed = JSON.stringify(merged) !== JSON.stringify(state);
      if (changed && [merged.start, merged.lag, merged.nt, merged.ot].join() !== [state.start, state.lag, state.nt, state.ot].join()) bkSel = null;
      state = merged; startNow(); store.set(KEY, state);
      if (JSON.stringify(merged) !== JSON.stringify(F.cleanState(cloud))) push();
      syncMsg = "syncIn";
      setTimeout(afterSignIn); loadNotes(allRefs()).finally(() => { trReady = true; vResume(); trSoon(); });
      changed || relook ? scheduleRender() : renderSync(); gdAllow(drive);
    } catch (e) { if (syncMsg !== "syncAgain") syncMsg = "syncErr"; renderSync(); }
  }
  // Staying signed in on this device: api/five-day-plan-session.js swaps Google's one-hour token for a session kept in a
  // cookie this page can't read. A second cookie, "fdp-me", says who is signed in. token = "session" means: use the cookie.
  const ME = "fdp-me", SESSION = "/api/five-day-plan-session";
  const readMe = () => { try { const c = document.cookie.split("; ").find(x => x.startsWith(ME + "=")); return c ? JSON.parse(decodeURIComponent(c.slice(ME.length + 1))) : null; } catch (e) { return null; } };
  const forgetMe = () => { document.cookie = ME + "=; Path=/five-day-plan; Max-Age=0; Secure; SameSite=Strict"; };
  const session = (method, bearer, body) => fetch(SESSION, { method, keepalive: true, headers: { Authorization: "Bearer " + bearer, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  // The server no longer knows this sign-in: ask Google again, quietly if it can.
  function signedOutHere(sent) {
    if (sent !== token) return; // an older sign-in ran out; the newer one still holds
    token = null; syncMsg = "syncAgain"; forgetMe();
    if (sent === "session" && window.google && google.accounts) google.accounts.id.prompt();
  }
  function startSession() {
    const g = token;
    session("POST", g).then(r => {
      if (r.status !== 204) return; // Google's token still works for the next hour
      if (token === g) token = "session"; else if (!token) { session("DELETE", "session").catch(() => {}); forgetMe(); } // signed out meanwhile
    }).catch(() => {});
  }
  function resumeSession() {
    const me = GOOGLE_CLIENT_ID && readMe(); if (!me) return;
    token = "session"; who = me.email || ""; whoName = me.given || me.name || ""; whoFull = me.name || whoName; whoPic = me.pic || "";
    pull(); if (Date.now() - me.t > 7 * 864e5) session("PUT", "session", me).catch(() => {});
  }
  function onCredential(resp) {
    if (token) return; // already signed in
    token = resp.credential;
    if (!pending) { view = "today"; planOpen = false; history.replaceState(null, "", location.pathname); } // signing in lands on Today
    try { const c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")), ch => ch.charCodeAt(0)))); who = c.email || ""; whoName = c.given_name || c.name || ""; whoFull = c.name || whoName; whoPic = c.picture || ""; } catch (e) { who = whoName = whoFull = whoPic = ""; }
    startSession(); pull();
  }
  function startGoogle() {
    if (!GOOGLE_CLIENT_ID) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => {
      google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onCredential, auto_select: true, use_fedcm_for_prompt: true });
      if (!token) google.accounts.id.prompt();
      renderSync();
    };
    s.onerror = () => { s.remove(); addEventListener("online", startGoogle, { once: true }); }; // opened without internet
    document.head.appendChild(s);
  }
  // Top-bar account chip, like most apps: "Sign in to sync" when signed out; photo, name and a sync dot when signed in.
  const PERSON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>`;
  const DEVICE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>`;
  function renderAcct() {
    const tx = t(), b = $("acct"), st = syncMsg === "syncBusy" ? "busy" : syncMsg === "syncErr" || syncMsg === "syncAgain" ? "err" : "ok";
    if (token) {
      const nm = whoName || who.split("@")[0], av = whoPic ? `<img class="av" src="${esc(whoPic)}" alt="" referrerpolicy="no-referrer">` : `<span class="av">${esc((nm[0] || "?").toUpperCase())}</span>`;
      b.innerHTML = `<span class="avw">${av}<span class="adot ${st}"></span></span><span class="an">${esc(nm)}</span>`;
      b.setAttribute("aria-label", nm + " · " + tx[syncMsg === "syncIn" ? "acctOk" : syncMsg === "syncBusy" ? "syncBusy" : "acctErr"]);
    } else if (GOOGLE_CLIENT_ID) { b.innerHTML = `${PERSON}<span class="an">${esc(tx.acctIn)}</span>`; b.setAttribute("aria-label", tx.acctIn); }
    else { b.innerHTML = `${DEVICE}<span class="an">${esc(tx.acctLocal)}</span>`; b.setAttribute("aria-label", tx.acctLocal); }
    b.classList.toggle("signed", !!token);
  }
  function renderSync() {
    const m = t()[syncMsg];
    $("sync").textContent = typeof m === "function" ? m(who || "Google") : m;
    $("signout").hidden = !token; renderAcct(); rmDraw(); rmCheck(); gdDraw();
    if (look()) { lookMe(); lifeFill(); } // "Saved in your account" or "on this device"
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
    gdSoon();
  }
  // Tick one Testament's reading; both ticked makes the day read.
  const chsOf = (i, l) => F.dayCh(i, l, state), chRead = (i, l) => F.readCh(state.days[i], l, chsOf(i, l)), CHS = { o: F.OT_CH, n: F.NT_CH };
  // The chapters still to read: the first ones that follow each other, so "Genesis 1–3" goes on as "Genesis 3".
  const chNext = (i, l) => { const all = chsOf(i, l), rd = chRead(i, l), a = all.findIndex(x => !rd.includes(x)); if (a < 0) return all; let b = a; while (b < all.length && !rd.includes(all[b])) b++; return all.slice(a, b); };
  const setPart = (i, l, on) => setRead(i, l, on ? chsOf(i, l) : []);
  function setRead(i, l, list) {
    const d = state.days[i] || {}, on = list.length === chsOf(i, l).length, o = l === "o" ? on : partDone(i, "o"), n = l === "n" ? on : partDone(i, "n"), c = {};
    for (const q of ["o", "n"]) { const r = q === l ? list : chRead(i, q); if (!(q === "o" ? o : n) && r.length) c[q] = r.map(x => CHS[q].indexOf(x)); }
    state.days[i] = { done: o && n, note: d.note || "", t: Date.now(), ...(o && !n ? { o: true } : {}), ...(n && !o ? { n: true } : {}), ...(c.o || c.n ? { c } : {}), ...(d.ph ? { ph: d.ph } : {}), ...(d.sn ? { sn: d.sn } : {}), ...(d.dt ? { dt: d.dt } : {}), ...(d.more ? { more: d.more } : {}) };
    state = F.cleanState(state); save();
  }
  function setDay(i, done, note, soon) {
    const { ph, sn, dt, more } = state.days[i] || {};
    state.days[i] = { done, note, t: Date.now(), ...(ph ? { ph } : {}), ...(sn ? { sn } : {}), ...(dt ? { dt } : {}), ...(more ? { more } : {}) };
    state = F.cleanState(state);
    save(soon);
  }
  function setSettings(patch) { state = F.cleanState({ ...state, ...patch, st: Date.now() }); save(); }

  // ---------- render ----------
  // News from the sync or a translation waits while a finger is on the page, and until what it moved has come to rest: drawing
  // again would take the days and the cards from under it, and the swipe would be lost.
  let finger = -1e9; const held = () => performance.now() - finger < 1500, whenLifted = fn => held() ? setTimeout(whenLifted, 200, fn) : fn(); // a finger that hasn't moved for 1.5s isn't swiping
  ["touchstart", "touchmove"].forEach(n => document.addEventListener(n, () => { finger = performance.now(); }, { passive: true, capture: true }));
  ["touchend", "touchcancel"].forEach(n => document.addEventListener(n, () => { finger = performance.now() - 1000; }, { passive: true, capture: true }));
  function scheduleRender() {
    if (held()) return whenLifted(scheduleRender);
    const a = document.activeElement;
    if (a && a.tagName === "TEXTAREA") return; // redraw after typing (focusout)
    render();
  }
  // Why this plan: in the plan panel, a door back to the story.
  function renderWhy() {
    const tx = t();
    $("why").innerHTML = `<div class="panel whyp"><span class="label">${esc(tx.whyL)}</span><p>${esc(tx.whyP)}</p><button type="button" class="ghost" data-story="1">${esc(tx.whyRead)}</button></div>`;
  }
  // ---------- until 80: birth year → times through each Testament (story's last card + plan panel) ----------
  function lifeShell(id) {
    const tx = t();
    return `<div class="lhead"><label class="label" for="${id}">${esc(tx.lifeL)}</label></div>
      <div class="lrow"><input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="bday-year" id="${id}" class="lby" placeholder="1990" value="${state.by || ""}"></div>
      <div class="lres" aria-live="polite"></div>
      <p class="small lpriv">${esc(tx.lifePriv)}</p>`;
  }
  function lifeFill() {
    const tx = t(), to = 80, L = F.lifetime(state.by, to, state.ot, state.nt, new Date().getFullYear());
    document.querySelectorAll(".life").forEach(box => {
      if (box.dataset.built !== lang) { box.innerHTML = lifeShell(box.dataset.id); box.dataset.built = lang; }
      const inp = box.querySelector(".lby"); if (document.activeElement !== inp) inp.value = state.by || "";
      const res = box.querySelector(".lres"), now = look() ? lifeLines(L, to) : !L ? `<p class="lempty">${esc(tx.lifeEmpty)}</p>`
        : `<h3>${esc(L.past ? tx.lifeNext : tx.lifeH(to))}</h3><div class="lage"><div><b>${L.age}</b><span>${esc(tx.lifeAge)}</span></div><div><b>${L.past ? 10 : L.years}</b><span>${esc(L.past ? tx.lifeMore : tx.lifeLeft(to))}</span></div></div><p>${esc(L.past ? tx.lifePast(L.age, to) : tx.lifeP(L.age, L.years, to))}</p>
          <div class="lnums"><div><b class="grad">${esc(tx.lifeX(L.ot))}</b><span>${esc(tx.lifeOT)}</span></div><div><b class="grad">${esc(tx.lifeX(L.nt))}</b><span>${esc(tx.lifeNT)}</span></div></div>`;
      if (res.dataset.now !== now) { res.dataset.now = now; res.innerHTML = now; } // only when it changed, so nothing moves by itself
      box.querySelector(".lpriv").textContent = look() ? lk().life[token ? "acct" : "dev"] : tx.lifePriv;
    });
  }
  document.addEventListener("input", e => {
    if (!e.target.matches(".lby")) return;
    const v = e.target.value.replace(/\D/g, "").slice(0, 4), y = +v, now = new Date().getFullYear();
    if (e.target.value !== v) e.target.value = v;
    if (v.length === 4 && y >= now - 110 && y <= now) { if (y !== state.by) setSettings({ by: y }); if (look() && innerWidth <= 640) e.target.blur(); }
    lifeFill();
  });
  // A half-typed year never replaces the saved one; only an emptied box clears it (0, so the other devices know it was cleared).
  document.addEventListener("focusout", e => { if (!e.target.matches(".lby")) return; if (!e.target.value && state.by) setSettings({ by: 0 }); setTimeout(lifeFill); });
  // ---------- the story: General Harrison as tap-through cards (Kamel's own text, word for word) ----------
  let sIdx = 0, sLang = "", sTimer = null, sLeft = 0, sAt = 0, sDown = 0;
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const emph = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<b class="em">$1</b>');
  const psalmUrl = () => lang === "ar" ? "https://www.bible.com/bible/13/PSA.119.97-100.AVD" : "https://www.bible.com/bible/116/PSA.119.97-100.NLT";
  const block = ([k, x]) => k === "lab" ? `<span class="label">${esc(x)}</span>` : k === "h2" ? `<h2>${esc(x)}</h2>` : k === "h3" ? `<h3>${esc(x)}</h3>`
    : k === "pull" ? `<p class="pull">${emph(x)}</p>` : k === "num" ? `<span class="snum">${esc(x)}</span>` : k === "psalm" ? `<blockquote><p>${esc(x)}</p>`
    : k === "hq" ? `<p class="hq">${esc(x)}</p>` : k === "cite" ? `<p class="cite">${esc(x)}</p>`
    : k === "areas" ? `<ul class="areas">${x.split("|").map((a, i) => `<li style="--d:${i}">${esc(a)}</li>`).join("")}</ul>`
    : k === "ref" ? `<a href="${psalmUrl()}" target="_blank" rel="noopener">${esc(x)}</a></blockquote>` : `<p>${emph(x)}</p>`;
  const sCards = () => document.querySelectorAll("#cards .scard");
  function renderStory() {
    const tx = t(), n = tx.story.length + 1;
    const key = [lang, state.on, look()].join();
    if (sLang !== key) {
      sLang = key;
      $("sbars").innerHTML = Array.from({ length: n }, () => "<i><b></b></i>").join("");
      $("cards").innerHTML = tx.story.map(c => `<article class="scard"><div>${c.map(block).join("")}</div></article>`).join("")
        + `<article class="scard send"><div><h2 class="grad">${esc(tx.sEndH)}</h2><p>${esc(tx.sEndP).replace(/([?؟]) /, "$1<br>")}</p><div class="life lsm" data-id="lbyS"></div><button type="button" class="solid sgo" id="sGo">${esc(state.on ? tx.sEndOn : tx.sEndGo)}</button>${!state.on && GOOGLE_CLIENT_ID && !token ? `<button type="button" class="link sin" id="sIn">${esc(tx.sIn)}</button>` : ""}</div></article>`;
      storyWords();
      $("sPrev").setAttribute("aria-label", tx.sPrev); $("sNext").setAttribute("aria-label", tx.sNext);
      showCard(Math.min(sIdx, n - 1), true);
    }
    lookStory();
  }
  // The main button carries the reader through the story: "Continue" on every card, "Set up my plan" on the last one.
  const storyNext = () => !state.on && storyOn() && sIdx < sCards().length - 1;
  function storyCta() {
    const b = $("setup"), next = storyNext(), s = next ? t().sGoOn : t().setupBtn;
    if (b.textContent !== s) b.textContent = s;
    if (next) b.removeAttribute("aria-haspopup"); else b.setAttribute("aria-haspopup", "dialog");
  }
  const storyOn = () => !$("v-story").hidden && !planOpen;
  function showCard(i, quiet) {
    const cs = sCards(), bars = document.querySelectorAll("#sbars b"), n = cs.length; if (!n) return;
    sIdx = Math.max(0, Math.min(n - 1, i));
    cs.forEach((c, k) => { c.classList.toggle("on", k === sIdx); c.setAttribute("aria-hidden", k === sIdx ? "false" : "true"); c.inert = k !== sIdx; });
    bars.forEach((b, k) => { b.style.transition = "none"; b.style.width = k < sIdx || (k === sIdx && sIdx === n - 1) ? "100%" : "0"; });
    $("sCount").textContent = t().sOf(sIdx + 1, n);
    clearTimeout(sTimer); sTimer = null;
    storyLive(); storyCta();
    if (sIdx < n - 1 && storyOn() && !RM.matches && !document.hidden) requestAnimationFrame(() => requestAnimationFrame(() => runCard(+cs[sIdx].dataset.ms || Math.max(5000, cs[sIdx].textContent.trim().split(/\s+/).length * 300 + 2500))));
  }
  function runCard(ms) {
    const b = document.querySelectorAll("#sbars b")[sIdx]; if (!b || !storyOn()) return;
    sLeft = ms; sAt = performance.now(); b.style.transition = `width ${ms}ms linear`; b.style.width = "100%";
    clearTimeout(sTimer); sTimer = setTimeout(() => showCard(sIdx + 1), ms);
  }
  function pauseCard() {
    if (!sTimer) return; clearTimeout(sTimer); sTimer = null;
    const b = document.querySelectorAll("#sbars b")[sIdx]; if (!b) return;
    const w = getComputedStyle(b).width; b.style.transition = "none"; b.style.width = w; sLeft -= performance.now() - sAt;
  }
  const fwd = () => lang === "ar" ? -1 : 1;
  // Tap a side to move, hold to pause, or drag: the card follows the finger and lets go into the next one.
  let sx = null;
  const drag = dx => { const st = document.querySelector(".story"); st.classList.toggle("drag", dx !== null); st.style.setProperty("--dx", dx || 0); };
  const resume = () => { document.body.classList.remove("hold"); if (sIdx < sCards().length - 1 && storyOn() && !RM.matches) runCard(Math.max(600, sLeft)); };
  $("stap").addEventListener("pointerdown", e => { sDown = performance.now(); sx = e.clientX; try { $("stap").setPointerCapture(e.pointerId); } catch (x) {} document.body.classList.add("hold"); pauseCard(); });
  $("stap").addEventListener("pointermove", e => { if (sx !== null && Math.abs(e.clientX - sx) > 6) drag(e.clientX - sx); });
  $("stap").addEventListener("pointercancel", () => { sx = null; drag(null); resume(); });
  $("stap").addEventListener("pointerup", e => {
    if (sx === null) return;
    const dx = e.clientX - sx, held = performance.now() - sDown > 350; sx = null; drag(null);
    if (Math.abs(dx) > 50) return showCard(sIdx + (dx < 0 ? fwd() : -fwd()));
    if (held || Math.abs(dx) > 10) return resume();
    const r = $("stap").getBoundingClientRect(), x = (e.clientX - r.left) / r.width, back = lang === "ar" ? x > .67 : x < .33;
    showCard(sIdx + (back ? -1 : 1));
  });
  $("sPrev").onclick = () => showCard(sIdx - 1); $("sNext").onclick = () => showCard(sIdx + 1);
  document.addEventListener("keydown", e => {
    if (!storyOn() || e.target.closest("input,textarea,dialog")) return;
    if (e.key === "ArrowRight") showCard(sIdx + fwd()); else if (e.key === "ArrowLeft") showCard(sIdx - fwd());
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseCard(); else if (storyOn()) showCard(sIdx, true); });
  function renderStatic() {
    const tx = t(), k = state.nt, o = state.ot, root = document.documentElement;
    root.lang = lang; root.dir = lang === "ar" ? "rtl" : "ltr"; root.dataset.theme = theme; homeLook();
    document.querySelectorAll("[data-t]").forEach(el => { el.textContent = tx[el.dataset.t]; });
    $("privL").textContent = lk().priv; $("privL").href = privAt(); $("back").textContent = tx.back; $("lang").textContent = tx.lang; $("theme").textContent = theme === "dark" ? tx.light : tx.dark;
    const W = lang === "ar" ? arX : enX, CHEV = '<svg class="chev" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    $("h1a").textContent = tx.h1a; $("h1b").textContent = tx.h1b; $("h1c").textContent = tx.h1c; document.querySelectorAll("#h1 .cm").forEach(c => c.textContent = tx.cm); $("lede").textContent = tx.lede(o, k);
    $("otPick").innerHTML = `<span class="grad">${W[o]}</span>${CHEV}`; $("otPick").setAttribute("aria-label", tx.otL + ": " + tx.otOpt[o]);
    $("ntPick").innerHTML = `<span class="grad">${W[k]}</span>${CHEV}`; $("ntPick").setAttribute("aria-label", tx.ntL + ": " + tx.ntOpt[k]);
    $("otMenu").innerHTML = F.OT_OPTS.map(n => `<button type="button" role="menuitemradio" data-o="${n}" aria-checked="${n === o}">${tx.otOpt[n]}</button>`).join("");
    $("ntMenu").innerHTML = F.NT_OPTS.map(n => `<button type="button" role="menuitemradio" data-n="${n}" aria-checked="${n === k}">${tx.ntOpt[n]}</button>`).join("");
    $("kf").innerHTML = tx.kf(o, k).map(([l, v, s]) => `<div class="panel"><span class="small">${l}</span><span class="num v">${v}</span><span class="small">${s}</span></div>`).join("");
    $("week").innerHTML = tx.days.map((d, i) => i < 5
      ? `<div class="wd read"><span class="d">${d}</span><span class="bar" style="width:${o * 31}%;background:var(--g2)"></span><span class="bar" style="width:${k * 17.5}%;background:var(--g3)"></span><span class="s">${tx.read}</span></div>`
      : `<div class="wd"><span class="d">${d}</span><span class="bar" style="width:40%;background:var(--line)"></span><span class="s">${tx.rest}</span></div>`).join("");
    $("lgOT").textContent = tx.lgOT(o); $("lgNT").textContent = tx.lgNT(k);
    $("foot").textContent = tx.foot(o, k);
    $("start").innerHTML = `<span class="grad">${esc(fmtStart(dateOf(0)))}</span>${CAL_ICON}`; $("start").setAttribute("aria-label", tx.startL + ": " + fmtStart(dateOf(0))); $("start").dataset.value = F.iso(dateOf(0));
    if (!$("cal").hidden) renderCal();
    $("setupL").textContent = state.on ? tx.setupOn : tx.setupNew; $("setupP").textContent = state.on ? tx.setupOnP : tx.setupNewP;
    $("begin").hidden = state.on; $("begin").textContent = tx.beginGo;
  }
  // Before you begin: the story, with the plan panel behind the top-right pill. After: Today · Journal (the story stays one tap away).
  let planOpen = location.hash === "#plan";
  function renderViews() {
    const on = state.on, v = !on ? "story" : view;
    const tabs = on && (v !== "story" || !!look()); lookChrome(on);
    $("tabbar").hidden = !tabs; $("tabbar").style.setProperty("--i", ["today", "journal"].indexOf(v));
    ["today", "story", "journal"].forEach(n => { $("v-" + n).hidden = n !== v; });
    document.body.classList.toggle("storymode", v === "story");
    $("v-plan").hidden = !planOpen; $("setup").setAttribute("aria-expanded", String(planOpen));
    storyCta(); $("planX").setAttribute("aria-label", t().close); $("planH").textContent = look() ? lk().plan : t().setupBtn;
    $("reset").hidden = !on;
    document.querySelectorAll("#tabbar button").forEach(b => b.setAttribute("aria-current", b.dataset.v === (look() && planOpen ? "plan" : v) ? "page" : "false"));
    renderStory();
    if (v === "story" && !planOpen && !sTimer) showCard(sIdx, true); else if (v !== "story" || planOpen) pauseCard();
  }
  // The plan panel grows out of the "Set up my plan" pill and shrinks back into it.
  const pillClip = () => { const r = $("setup").getBoundingClientRect(); return `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 999px)`; };
  function openPlan() {
    if (planOpen) return;
    window.scrollTo(0, 0);
    planOpen = true; history.replaceState(null, "", "#plan"); render();
    const p = $("v-plan"); p.scrollTop = 0; p.style.setProperty("--navh", Math.round(document.querySelector("nav").getBoundingClientRect().bottom) + "px");
    if (!look() && !RM.matches && p.animate) p.animate([{ clipPath: pillClip() }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 560, easing: "cubic-bezier(.2,.8,.2,1)" });
    setTimeout(() => $("planX").focus({ preventScroll: true }), 60);
  }
  function closePlan(then) {
    if (!planOpen) { if (then) then(); return; }
    const done = () => { planOpen = false; history.replaceState(null, "", view === "journal" && state.on ? "#journal" : view === "story" && state.on ? "#story" : location.pathname); if (then) then(); else render(); $("setup").focus({ preventScroll: true }); };
    const p = $("v-plan");
    if (look() || RM.matches || !p.animate) return done();
    p.animate([{ clipPath: "inset(0px 0px 0px 0px round 0px)" }, { clipPath: pillClip() }], { duration: 420, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }).onfinish = a => { done(); p.getAnimations().forEach(x => x.cancel()); };
  }
  // ---------- photos on reflections (small JPEGs; synced through /api/five-day-plan-photos, or kept on this device) ----------
  const phOf = i => recOf(i).ph || [];
  const phCache = new Map(), phBusy = new Map(); // id → data URL; day → number of photos still saving
  const phKey = id => "five-day-plan-ph-" + id;
  const phApi = (method, q, body) => fetch("/api/five-day-plan-photos" + (q ? "?" + new URLSearchParams(q) : ""), {
    method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined,
  }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.status === 204 ? null : r.json(); });
  async function getPhoto(id) {
    if (phCache.has(id)) return phCache.get(id);
    let d = null; try { d = localStorage.getItem(phKey(id)) || await (await (await phBox()).match(phKey(id))).text(); } catch (e) {}
    if (!d && id[0] !== "l" && token) { try { d = (await phApi("GET", { id })).data; phKeep(id, d); } catch (e) {} }
    if (d) phCache.set(id, d);
    return d;
  }
  // This device's copies are in the browser's cache, not beside the plan: a few photos would fill the space the words need.
  const phBox = () => caches.open("five-day-plan-photos");
  const phKeep = (id, d) => { phCache.set(id, d); (async () => (await phBox()).put(phKey(id), new Response(d)))().catch(() => {}); };
  const phDrop = id => { phCache.delete(id); try { localStorage.removeItem(phKey(id)); } catch (e) {} (async () => (await phBox()).delete(phKey(id)))().catch(() => {}); };
  function hydratePhotos() {
    document.querySelectorAll("img[data-pid]:not([src])").forEach(async im => { const d = await getPhoto(im.dataset.pid); if (d) im.src = d; else im.closest(".ph,.jcov").classList.add("gone"); });
  }
  // Shrink a picked photo to a JPEG of at most `max` characters (~400 KB; longest side 1600px, then smaller if needed).
  async function shrink(file, side = 1600, max = 400000) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; });
      let q = .82, out = "";
      for (let k = 0; k < 8; k++) {
        const sc = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * sc)); c.height = Math.max(1, Math.round(img.naturalHeight * sc));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL("image/jpeg", q);
        if (out.length <= max) return out;
        side = Math.round(side * .8); q = Math.max(.6, q - .05);
      }
      return out.length <= max ? out : null;
    } finally { URL.revokeObjectURL(url); }
  }
  const newLocalId = () => "l" + [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");
  function setPhotos(i, ph) { if (isMine(i)) return vPatch(i, { ph }); const d = state.days[i] || { done: false, note: "" }; state.days[i] = { ...d, ph, t: Date.now() }; state = F.cleanState(state); save(); }
  async function addPhotos(i, files) {
    if (needSignIn(() => $("phIn") && $("phIn").click())) { render(); return; }
    const room = F.PHOTO_MAX - phOf(i).length - (phBusy.get(i) || 0), list = [...files].filter(f => /^image\//.test(f.type)).slice(0, Math.max(0, room));
    if (!list.length) { toast(t().photoMax); return; }
    phBusy.set(i, (phBusy.get(i) || 0) + list.length); renderToday(); hydratePhotos();
    let failed = 0;
    for (const f of list) {
      try {
        const data = await shrink(f); if (!data) throw new Error("too big");
        let id;
        if (GOOGLE_CLIENT_ID) id = (await phApi("POST", null, { data })).id;
        else { id = newLocalId(); localStorage.setItem(phKey(id), data); }
        phCache.set(id, data); setPhotos(i, [...phOf(i), id]);
      } catch (e) { failed++; }
      phBusy.set(i, phBusy.get(i) - 1);
    }
    render(); if (failed) toast(t().photoErr);
  }
  function removePhoto(i, id) {
    setPhotos(i, phOf(i).filter(x => x !== id)); render();
    phDrop(id);
    if (id[0] !== "l" && token) phApi("DELETE", { id }).catch(() => {});
  }
  const thumbs = (i, edit, max) => { const ids = phOf(i), shown = max ? ids.slice(0, max) : ids, tx = t();
    return shown.map(id => `<span class="ph"><button type="button" class="phv" data-pv="${id}" aria-label="${esc(tx.photoOpen)}"><img data-pid="${id}" alt=""></button>${edit ? `<button type="button" class="phx" data-rm="${id}" data-i="${i}" aria-label="${esc(tx.photoRm)}">×</button>` : ""}</span>`).join("")
      + (max && ids.length > max ? `<span class="ph more">+${ids.length - max}</span>` : ""); };
  const GRID = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 4v17M13 4v17M18 4v17"/><path d="M5 13l1 1 2-2" stroke-width="1.6"/></svg>`;
  const CAM = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>`;
  // Adding photos is hidden until Kamel asks for it again (26 Dec 2026): make this true. Photos added before still show, and can be removed.
  const photoAdd = !!store.get("five-day-plan-photo-add");
  const photoBar = i => { const tx = t(), busy = phBusy.get(i) || 0, full = phOf(i).length + busy >= F.PHOTO_MAX; if (!photoAdd && !phOf(i).length && !busy) return "";
    return `<div class="phbar"><div class="phs">${thumbs(i, true)}${Array.from({ length: busy }, () => `<span class="ph busy" role="status" aria-label="${esc(tx.photoBusy)}"><i></i></span>`).join("")}</div>
      ${!photoAdd ? "" : full ? `<span class="small">${esc(tx.photoMax)}</span>` : `<button type="button" class="ghost addph" id="addPh" data-i="${i}">${CAM}<span>${esc(tx.addPhoto)}</span></button><input type="file" id="phIn" data-i="${i}" accept="image/*" multiple hidden>`}</div>`; };
  // Reflection editor: the words on top, and one row under them inside the same box: formatting, then Record and Done
  // (Kamel, 26 Dec 2026). What you write is kept as simple Markdown.
  const editor = (i, id, buttons) => { const tx = t(), n = noteOf(i), ph = isMine(i) ? mt().ph : tx.placeholder;
    return `<div class="redit">${isMine(i) ? `<button type="button" class="wkind" data-kind="${i}" aria-label="${esc(mt().toBible)}" title="${esc(mt().toBible)}"><span>${esc(mt().name)}</span>${CHEV}</button>` : ""}<button type="button" class="vbtn wx" data-a="vShut" data-i="${i}" aria-label="${esc(tx.close)}" title="${esc(tx.close)}">${ICO("M6.5 6.5l11 11M17.5 6.5l-11 11")}</button><div class="rich" id="${id}" data-i="${i}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(ph)}" data-ph="${esc(ph)}" dir="${dirOf(n)}">${n.trim() ? F.mdToHtml(n) : ""}</div>${isMine(i) && phOf(i).length ? `<div class="phs wph">${thumbs(i, !vBusy(i))}</div>` : ""}
      <div class="wfoot">${rtBar(id)}${buttons}</div></div>`; };
  const rtBar = id => { const tx = t(); return `<div class="rt" role="toolbar" aria-label="${esc(tx.fmtBar)}" data-for="${id}">${[["bold", "<b>B</b>", tx.fmtB], ["italic", "<i>I</i>", tx.fmtI], ["insertUnorderedList", RT_UL, tx.fmtUl], ["insertOrderedList", RT_OL, tx.fmtOl], ["quote", RT_Q, tx.fmtQ]]
      .map(([c, ic, l]) => `<button type="button" class="rtb" data-cmd="${c}" aria-label="${esc(l)}" title="${esc(l)}">${ic}</button>`).join("")}</div>`; };
  const RT_UL = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/><path d="M9 6h11M9 12h11M9 18h11"/></svg>`;
  const RT_OL = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 4v4M3 14h2l-2 3h2" stroke-width="1.6"/></svg>`;
  const RT_Q = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 7h4v4c0 3-1.5 5-4 6l-.6-1.2C8 15 8.6 13.8 8.7 12H7zm8 0h4v4c0 3-1.5 5-4 6l-.6-1.2c1.6-.8 2.2-2 2.3-3.8H15z"/></svg>`;
  // The editor's HTML back to Markdown (bold, italic, lists, quotes; everything else becomes plain text).
  function htmlToMd(root) {
    const inl = n => {
      if (n.nodeType === 3) return n.nodeValue.replace(/\u00a0/g, " ");
      if (n.nodeName === "BR") return "\n";
      const k = [...n.childNodes].map(inl).join(""), tg = n.nodeName, w = n.style && (n.style.fontWeight === "bold" || +n.style.fontWeight >= 600);
      if (!k.trim()) return k;
      const pad = (mk, x) => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(x); return m[1] + mk + m[2] + mk + m[3]; };
      if (tg === "B" || tg === "STRONG" || w) return pad("**", k);
      if (tg === "I" || tg === "EM") return pad("*", k);
      return k;
    };
    const blocks = n => {
      const out = []; let cur = null;
      const end = () => { if (cur !== null) { out.push(...cur.replace(/\n$/, "").split("\n")); cur = null; } };
      for (const c of n.childNodes) {
        const tg = c.nodeName;
        if (tg === "UL" || tg === "OL") { end(); let k = 1; for (const li of c.children) out.push((tg === "UL" ? "- " : (k++) + ". ") + inl(li).replace(/\n+/g, " ").trim()); }
        else if (tg === "HR") { end(); out.push("---"); }
        else if (tg === "BLOCKQUOTE") { end(); blocks(c).forEach(l => out.push("> " + l)); }
        else if (tg === "DIV" || tg === "P" || /^H\d$/.test(tg)) { end(); const b = blocks(c); out.push(...(b.length ? b : [""])); }
        else cur = (cur || "") + inl(c);
      }
      end(); return out;
    };
    return blocks(root).join("\n").replace(/\n{3,}/g, "\n\n").replace(/\s+$/, "");
  }
  const isNote = el => el && !el.closest("#edit") && (el.tagName === "TEXTAREA" || (el.classList && el.classList.contains("rich")));
  const noteVal = el => el.tagName === "TEXTAREA" ? el.value : htmlToMd(el);
  // Before Day 1 with nothing read: one welcoming preview instead of empty charts.
  function renderEmpty() {
    // Nothing read yet: each section keeps its place and shows its own small illustration and invitation.
    const tx = t(), on = !doneCount(), v = $("v-today");
    v.classList.toggle("zero", on); $("v-plan").classList.toggle("zero", on); $("jEmpty").hidden = true;
    if (!on) return;
    const ill = (cls, svg, h, d) => `<div class="ill ${cls}">${svg}<b>${esc(h)}</b><span class="small">${esc(d)}</span></div>`;
    const G = `<defs><linearGradient id="ig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7AF5E6"/><stop offset="1" stop-color="#3D6CF2"/></linearGradient></defs>`;
    const book = `<svg viewBox="0 0 64 48" aria-hidden="true">${G}<path d="M32 10C24 4 12 4 4 7v34c8-3 20-3 28 3 8-6 20-6 28-3V7c-8-3-20-3-28 3z" fill="none" stroke="url(#ig)" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 10v34" stroke="url(#ig)" stroke-width="2.5"/><path class="ill-l" d="M10 16h14M10 22h14M10 28h10M40 16h14M40 22h14M40 28h10" stroke="url(#ig)" stroke-width="2" stroke-linecap="round"/></svg>`;
    const shelf = `<svg viewBox="0 0 96 56" aria-hidden="true">${G}${[6, 16, 24, 36, 44, 54, 66, 76, 84].map((x, k) => `<rect class="ill-s" style="--k:${k}" x="${x}" y="${10 + (k * 7) % 14}" width="${k % 3 ? 7 : 9}" height="${42 - (k * 7) % 14}" rx="2" fill="none" stroke="url(#ig)" stroke-width="2"/>`).join("")}<path d="M2 53h92" stroke="url(#ig)" stroke-width="2.5" stroke-linecap="round"/></svg>`;
    const sun = `<svg viewBox="0 0 64 48" aria-hidden="true">${G}<path d="M8 40h48" stroke="url(#ig)" stroke-width="2.5" stroke-linecap="round"/><path class="ill-sun" d="M18 40a14 14 0 0 1 28 0" fill="none" stroke="url(#ig)" stroke-width="2.5"/>${[-60, -30, 0, 30, 60].map(a => `<path class="ill-ray" d="M32 ${20}v-8" transform="rotate(${a} 32 40)" stroke="url(#ig)" stroke-width="2.5" stroke-linecap="round"/>`).join("")}</svg>`;
    const star = `<svg viewBox="0 0 64 48" aria-hidden="true">${G}<path class="ill-star" d="M32 6l6 13 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2z" fill="none" stroke="url(#ig)" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
    $("stats").innerHTML = `<div class="panel zcard">${ill("", book, tx.zStatsH, tx.zStatsP)}</div>`;
    $("shelves").innerHTML = `<span class="label">${tx.shelfL}</span>${ill("", shelf, tx.zShelfH, tx.zShelfP)}`;
    $("yearRing").innerHTML = `<span class="label">${tx.yearRing}</span>${ill("", sun, tx.zYearH(fmtLong(dateOf(0))), tx.zYearP)}`;
    $("moments").innerHTML = `<div class="panel zcard">${ill("", star, tx.zMomH, tx.zMomP)}</div>`;
  }
/*@keep*/
/*@voice*/
/*@looks*/
/*@mine*/
/*@cards*/
/*@topics*/
/*@edit*/
/*@story*/
  let selDay = null, stripMove = "center";
  const edit = new Map(); // day → key of the reflection open in the writing box
  const half = j => { const d = state.days[j]; return !!d && !d.done && !!(d.o || d.n || d.c); };
  // Catching up: the missed days, read one after another (the end date never moves). Not saved: it's one sitting.
  let cq = null;
  const chCount = i => ["o", "n"].reduce((a, l) => a + chsOf(i, l).length - chRead(i, l).length, 0); // still to read
  const dur = m => { const tx = t(), h = Math.floor(m / 60), mm = m % 60; return h ? tx.hrs(h, mm) : tx.mins(m); };
  const USFM = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" ");
  const bibleUrl = x => { const code = USFM[x.l === "o" ? x.b : 39 + x.b] + "." + x.c; return lang === "ar" ? `https://www.bible.com/bible/13/${code}.AVD` : `https://www.bible.com/bible/116/${code}.NLT`; };
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  // The row of days stays the same element when Today is drawn again: a new one starts at the first day and drops the finger
  // and the slide that are on it. So what is around it is replaced, and in it only the days that changed.
  // It is drawn afresh when the row itself is another one: another look, language or start of the plan.
  const drawn = new WeakMap(), attrs = (a, b) => { for (const n of a.getAttributeNames()) if (!b.hasAttribute(n)) a.removeAttribute(n); for (const n of b.getAttributeNames()) if (a.getAttribute(n) !== b.getAttribute(n)) a.setAttribute(n, b.getAttribute(n)); };
  function drawToday(el, html) {
    const tp = document.createElement("template"); tp.innerHTML = html;
    const old = $("strip"), now = tp.content.querySelector("#strip"), key = [look(), lang, F.iso(dateOf(0)), state.lag].join(), days = now ? [...now.querySelectorAll(".sd[data-j]")].map(b => [b, b.outerHTML]) : [];
    if (!old || !now || old.dataset.key !== key) { el.replaceChildren(tp.content); if (now) { now.dataset.key = key; days.forEach(([b, h]) => drawn.set(b, h)); stripMove = "center"; } return; }
    const around = (a, b, top) => { // a: on the page, b: the new drawing; both hold the row somewhere inside
      if (!top) attrs(a, b); if (a === old) return;
      const x = [...a.childNodes].find(n => n.contains(old)), y = [...b.childNodes].find(n => n.contains(now)), kids = [...b.childNodes], at = kids.indexOf(y);
      [...a.childNodes].forEach(n => { if (n !== x) n.remove(); });
      x.before(...kids.slice(0, at)); x.after(...kids.slice(at + 1)); around(x, y);
    };
    around(el, tp.content, true); old.dataset.key = key;
    const was = old.querySelectorAll(".sd[data-j]");
    days.forEach(([b, h], j) => { const a = was[j]; if (drawn.get(a) === h) return; drawn.set(a, h); attrs(a, b); a.replaceChildren(...b.childNodes); });
  }
  // Today: a strip of every reading day, the day's chapters each with a circle to tick, and one button to read.
  function renderToday() {
    trSoon();
    const tx = t(), p = pos(), el = $("today");
    if (p.kind === "complete") { el.innerHTML = `<div class="thd"><h2>${tx.complete(state.ot, state.nt)}</h2></div>`; return; }
    const it = Math.min(p.idx, DAYS - 1), i = selDay !== null ? selDay : it, n = missed().length;
    const parts = [["o", F.otDay(i, state.ot)[0], otP(i)], ["n", F.ntDay(i, state.nt)[0], ntP(i)]], m = parts.filter(([l]) => partDone(i, l)).length;
    const strip = look() ? "" : Array.from({ length: DAYS }, (_, j) => { const dj = dateOf(j), dn = isDone(j), hf = !dn && half(j), me = j === it && p.kind === "read";
      return `<button type="button" class="sd${dn ? " on" : hf ? " half" : ""}${j === i ? " sel" : ""}" data-j="${j}" aria-label="${esc(tx.dayRow(j + 1) + ", " + dayName(j) + " " + fmtShort(dj) + ": " + (dn ? tx.readDone : hf ? tx.readHalf : tx.readNot))}"${j === i ? ' aria-current="date"' : ""}>${dn ? `<i class="tk">${CHECK}</i>` : hf ? '<i class="hdot"></i>' : ""}<b class="num">${j + 1}</b><small class="${me ? "me" : ""}">${esc(fmtShort(dj))}</small></button>`; }).join("");
    const sub = i !== it ? `${esc(fmtLong(dateOf(i)))} · <button type="button" class="link inl" id="backToday">${esc(p.kind === "read" ? tx.backToday : tx.backNext)}</button>`
      : p.kind === "read" ? esc(fmtLong(new Date())) : p.kind === "rest" ? esc(tx.restSub(fmtLong(dateOf(i)))) : esc(tx.beforeSub(fmtLong(dateOf(0))));
    const nx = parts.findIndex(([l]) => !partDone(i, l)), gp = parts[nx < 0 ? 0 : nx], run = l => { const r = chNext(i, l); return { l, b: r[0][0], c: r[0][1], txt: F.passage(r, l === "o" ? F.OT : F.NT, lang) }; }, go = run(gp[0]);
    // One circle for each chapter of a reading that has several: tick them as they are read.
    const chips = l => { const all = chsOf(i, l), rd = chRead(i, l), two = all.some(x => x[0] !== all[0][0]); if (all.length < 2) return "";
      return `<div class="chs" role="group" aria-label="${esc(tx.byCh)}">${all.map((x, k) => { const on = rd.includes(x), nm = two && (!k || all[k - 1][0] !== x[0]) ? bname(l, x[0]) + " " : ""; return `<button type="button" class="chn${on ? " on" : ""}${nm ? " nm" : ""}" data-i="${i}" data-l="${l}" data-k="${k}" role="checkbox" aria-checked="${on}" aria-label="${esc(F.passage([x], l === "o" ? F.OT : F.NT, lang) + ": " + (on ? tx.chRead : tx.chNot))}">${esc(nm)}<span class="num">${x[1]}</span></button>`; }).join("")}</div>`; };
    const cqi = cq ? cq.indexOf(i) : -1;
    for (const j of edit.keys()) if (j !== i && !isMine(j)) edit.delete(j);
    if (vRec && (isMine(vRec.i) ? view !== "journal" : dayOf(vRec.i) !== i || editKey(i) !== vRec.i || view !== "today")) vStop(); // leaving the day or the reflection ends its recording, and its notes start
    const note = GOOGLE_CLIENT_ID || refs(i).length || edit.has(i) || phOf(i).length;
    const prev = lang === "ar" ? "›" : "‹", next = lang === "ar" ? "‹" : "›";
    const catching = cq ? `<div class="cqbar"><span><b>${esc(tx.cqOn)}</b> · ${esc(cqi >= 0 ? tx.cqOf(cqi + 1, cq.length) : tx.cqLeft(cq.filter(j => !isDone(j)).length))}</span><button type="button" class="link inl" id="cqStop">${esc(tx.cqStop)}</button></div>` : "";
    const restCatch = p.kind === "rest" && n && !cq && i === it ? `<div class="restcq"><p>${esc(tx.restCatch)}</p><button type="button" class="solid grad-b" id="restCq">${esc(tx.catchBtn)}</button></div>` : "";
    const planPill = `<button type="button" class="pill planbtn${n ? " warn" : ""}" id="planBtn" aria-haspopup="dialog">${n ? esc(tx.missedN(n)) : CAL_ICON + `<span>${esc(tx.planBtn)}</span>`}</button>`;
    const readBtn = `<a class="solid readbtn" id="readBtn" href="${bibleUrl(go)}" target="_blank" rel="noopener" aria-label="${esc((nx < 0 ? tx.openBible + ": " + gp[2] : tx.readP(go.txt)) + " (" + tx.newTab + ")")}">${esc(nx < 0 ? tx.openBible : tx.readP(go.txt))} <span aria-hidden="true">${lang === "ar" ? "←" : "→"}</span></a>`;
    const tick = ([l, , txt], inner) => { const on = partDone(i, l); return `<button type="button" class="chr${on ? " on" : ""}" data-i="${i}" data-part="${l}" role="checkbox" aria-checked="${on}" aria-label="${esc((l === "o" ? tx.ot : tx.nt) + ", " + txt + ": " + (on ? tx.chRead : tx.chNot))}"><span class="ck" aria-hidden="true">${on ? CHECK : ""}</span>${inner === undefined ? `<span class="cn"><span class="label">${esc(l === "o" ? tx.ot : tx.nt)}</span><span class="t">${esc(txt)}</span></span>` : inner}</button>`; };
    const refl = note ? `<div class="trefl" id="refl" data-day="${i}"><div class="rfh"><span class="label">${tx.reflection(i + 1)}</span>${sizer()}</div>${reflList(i)}${photoBar(i)}</div>` : `<div class="trefl"><button type="button" class="link" id="reflBtn" data-i="${i}">${PENCIL}<span>${esc(tx.addNote)}</span></button></div>`;
    drawToday(el, look() ? lookToday({ i, it, p, n, parts, nx, catching, restCatch, readBtn, tick, refl, run, chips }) : `<div class="stripw"><button type="button" class="snav" data-s="-1" aria-label="${esc(tx.wPrev)}">${prev}</button><div class="strip" id="strip">${strip}</div><button type="button" class="snav" data-s="1" aria-label="${esc(tx.wNext)}">${next}</button></div>
      ${catching}
      <div class="thd"><div><h2>${tx.dayN(i + 1)}</h2><p class="small tsub">${sub}</p></div>
        ${planPill}</div>
      ${restCatch}
      <ul class="chl">${parts.map(x => `<li>${tick(x)}${chips(x[0])}</li>`).join("")}</ul>
      <div class="tread">${readBtn}</div>
      ${refl}`);
    cardShow(); daysGrow();
    const s = $("strip"), sel = s && s.querySelector(".sd.sel"), c = sel && sel.closest(".wkp") || sel;
    if (!s.offsetWidth) stripMove = "center"; // drawn while hidden (behind the Journal, or before the plan arrives): it has no place yet, so it is centred when it shows
    else { if (stripMove && c) { const r = c.getBoundingClientRect(), b = s.getBoundingClientRect(); s.scrollTo({ left: s.scrollLeft + r.left + r.width / 2 - (b.left + b.width / 2), behavior: stripMove === "smooth" && !calm ? "smooth" : "instant" }); } stripMove = ""; }
    hydratePhotos();
  }
  // Your plan: progress, dates, "Catch me up" (asks first), and the missed days.
  let shArmed = null;
  function renderSheet() {
    const tx = t(), sh = $("sheet"); if (!sh.open) return;
    const p = pos(), m = missed(), pct = Math.round(100 * doneCount() / DAYS), it = Math.min(p.idx, DAYS - 1);
    const fd = d => fmt(d, { day: "numeric", month: "long", year: "numeric" });
    const rows = m.map(j => `<li><button type="button" class="chr sm" data-day="${j}" role="checkbox" aria-checked="false" aria-label="${esc(fmtLong(dateOf(j)) + ": " + tx.readNot)}"><span class="ck" aria-hidden="true"></span><span class="cn">${esc(fmt(dateOf(j), { weekday: "short", day: "numeric", month: "long" }))}</span></button><button type="button" class="mopen" data-open="${j}" aria-label="${esc(tx.openDay + ": " + tx.dayRow(j + 1))}">${esc(tx.dayRow(j + 1))} <span aria-hidden="true">${lang === "ar" ? "‹" : "›"}</span></button></li>`).join("");
    sh.innerHTML = `<div class="sh-top"><button type="button" class="shx" id="shX" aria-label="${esc(tx.close)}">✕</button><h2 id="shH">${esc(tx.shH)}</h2><span class="shx-sp"></span></div>
      <div class="shcard"><h3>${tx.dayN(it + 1)} <em>· ${esc(tx.pctRead(pct))}</em></h3>
        <div class="shd"><div><span class="small">${esc(tx.sd)}</span><b>${esc(fd(dateOf(0)))}</b></div><div class="e"><span class="small">${esc(tx.ed)}</span><b>${esc(fd(dateOf(DAYS - 1)))}</b></div></div>
        <span class="bar"><i style="width:${Math.max(pct, 1)}%"></i></span>
        ${m.length ? (() => { const ch = m.reduce((a, j) => a + chCount(j), 0); return `<div class="cqbox"><b>${esc(tx.cqSum(m.length, ch, dur(Math.round(ch * 3.8 / 5) * 5)))}</b><button type="button" class="solid wide grad-b" id="catchMe">${esc(tx.catchBtn)}</button><p class="small fine">${esc(tx.catchFine(fd(dateOf(DAYS - 1))))}</p></div>`; })() : ""}</div>
      ${m.length ? `<h3 class="mh">${esc(tx.missedN(m.length))}</h3><ul class="chl miss">${rows}</ul>` : `<div class="caught"><span class="ck on" aria-hidden="true">${CHECK}</span><h3>${esc(tx.caught)}</h3><p class="small">${esc(tx.caughtP)}</p></div>`}
      <div class="shmore"><button type="button" class="link" id="shPlan">${esc(tx.change)}</button><button type="button" class="link reset${shArmed ? " armed" : ""}" id="shReset">${esc(shArmed ? tx.confirm : tx.startOver)}</button></div>`;

  }
  let sheetFrom = null;
  function openSheet(from) { const sh = $("sheet"); sheetFrom = from || null; if (!sh.open) sh.showModal(); renderSheet(); const x = $("shX"); if (x) x.focus(); }
  function closeSheet() { const sh = $("sheet"); if (sh.open) sh.close(); }
  // ---------- My journey: chapters and books, the bookshelf, the year ring, moments ----------
  // Only what you've done and what's next: no red numbers, no "behind".
  const SEC = { o: ["law", "his", "poe", "pro", "pro"], n: ["gos", "act", "let", "let", "rev"] };
  const bcol = (l, b) => `var(--s-${SEC[l][(l === "o" ? F.OT : F.NT)[b][3]]})`;
  const bname = (l, b) => (l === "o" ? F.OT : F.NT)[b][lang === "ar" ? 1 : 0];
  const jny = () => F.journey(state.days, state.ot, state.nt);
  function renderStats() {
    const tx = t(), j = jny(), num = n => `<span class="v num">${n}</span>`;
    $("stats").innerHTML = `<div class="panel">${num(j.ch)}<span class="small">${tx.jCh(`<span class="num">${j.total}</span>`)}</span><span class="bar"><i style="width:${(100 * j.ch / j.total).toFixed(2)}%"></i></span></div>
      <div class="panel">${num(j.books)}<span class="small">${tx.jBk}</span><span class="bar"><i style="width:${(100 * j.books / 66).toFixed(2)}%"></i></span></div>`;
  }
  // The book each lane is in today (or next, on a rest day).
  const curBook = l => { const p = pos(); if (p.kind === "complete" || p.kind === "before") return -1; const i = Math.min(p.idx, DAYS - 1); return (l === "o" ? F.otDay(i, state.ot) : F.ntDay(i, state.nt))[0][0]; };
  function renderShelves() {
    const tx = t(), j = jny();
    $("shelves").innerHTML = `<span class="label">${tx.shelfL}</span>` + ["o", "n"].map(l => {
      const books = l === "o" ? F.OT : F.NT, cb = curBook(l), n = j.fin[l].filter(x => x >= 0).length;
      const sp = books.map((b, k) => `<span class="sp${j.fin[l][k] >= 0 ? " full" : ""}${k === cb ? " cur" : ""}" title="${esc(bname(l, k))} · ${j.read[l][k]}/${b[2]}" style="--i:${k};--c:${bcol(l, k)};--h:${Math.round(16 + Math.sqrt(b[2]) * 5.4)}px;--f:${(100 * j.read[l][k] / b[2]).toFixed(1)}%"></span>`).join("");
      return `<div class="shelf-l"><div class="shh"><b>${l === "o" ? tx.ot : tx.nt}</b><span class="small">${tx.shelfN(`<span class="num">${n}</span>`, `<span class="num">${books.length}</span>`)}</span></div>
        <div class="shelf" aria-hidden="true">${sp}</div><div class="shk small"><span>${esc(bname(l, 0))}</span><span>${esc(bname(l, books.length - 1))}</span></div>
        ${cb >= 0 ? `<p class="small reading">${tx.nowReading(esc(bname(l, cb)), `<span class="num">${j.read[l][cb]}</span>`, `<span class="num">${books[cb][2]}</span>`)}</p>` : ""}</div>`;
    }).join("");
  }
  // 52 weeks round the year: lit in the colour of the week's Old Testament book, taller the more days read.
  function renderYearRing() {
    const tx = t(), p = pos(), cx = 160, cy = 160, R = 104, N = WK(), rtl = lang === "ar";
    const ang = f => (rtl ? -1 : 1) * f * 2 * Math.PI - Math.PI / 2, pt = (r, a) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    let s = "";
    for (let w = 0; w < N; w++) {
      const n = wkDone(w);
      const a0 = ang(w / N + .0025), a1 = ang((w + 1) / N - .0025), ro = R + 10 + n * 4, sw = rtl ? 0 : 1;
      const l = F.otDay(wkDays(w)[0], state.ot)[0][0];
      s += `<path d="M${pt(R, a0)} L${pt(ro, a0)} A${ro},${ro} 0 0 ${sw} ${pt(ro, a1)} L${pt(R, a1)} A${R},${R} 0 0 ${1 - sw} ${pt(R, a0)}Z" fill="${n ? bcol("o", l) : "var(--field)"}" opacity="${n ? (.4 + n * .12).toFixed(2) : 1}"/>`;
    }
    let lastM = -1, lastW = -9;
    for (let w = 0; w < N; w++) { const d = dateOf(wkDays(w)[0]); if (d.getMonth() === lastM) continue; lastM = d.getMonth(); if (w - lastW < 3 || (lastW >= 0 && N - w < 3)) continue; lastW = w;
      s += `<text x="${(cx + 150 * Math.cos(ang((w + .5) / N))).toFixed(1)}" y="${(cy + 150 * Math.sin(ang((w + .5) / N)) + 3).toFixed(1)}" text-anchor="middle">${esc(fmt(d, { month: "short" }))}</text>`; }
    const wk = p.kind === "complete" ? N : p.kind === "before" ? 0 : Math.min(N - 1, weekOf(Math.min(p.idx, DAYS - 1)));
    if (p.kind === "read" || p.kind === "rest") { const a = ang((wk + .5) / N), r = R - 11; s += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="5" fill="var(--accent)"/><circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="10" fill="none" stroke="var(--accent)" opacity=".45"/>`; }
    const big = p.kind === "complete" ? N : p.kind === "before" ? 0 : wk + 1, sm = p.kind === "complete" ? tx.ringDone : p.kind === "before" ? tx.ringBefore : tx.ringMid(N - wk - 1, N);
    s += `<text class="rc1" x="${cx}" y="${cy + 8}" text-anchor="middle">${big}</text><text class="rc2" x="${cx}" y="${cy + 30}" text-anchor="middle">${esc(sm)}</text>`;
    $("yearRing").innerHTML = `<span class="label">${tx.yearRing}</span><svg class="yring" viewBox="0 0 320 320" role="img" aria-label="${esc(tx.yearRing + ": " + big + " " + sm)}">${s}</svg>
      ${(() => { const k = (p.kind === "read" || p.kind === "rest" ? `<span><i class="kd"></i>${tx.hereL}</span>` : "") + (doneCount() ? `<span><i class="kb"></i>${tx.tallerL}</span>` : ""); return k ? `<div class="ringk small">${k}</div>` : ""; })()}`;
  }
  // Big, festive cards for what you've done; quiet outlines for what's next.
  let cfSeed = 1;
  const rnd = () => (cfSeed = cfSeed * 16807 % 2147483647) / 2147483647;
  const CF = ["#C4F951", "#7AF5E6", "#FFB27A", "#FF9EC7", "#A47FFF", "#FFD37A", "#7AD6FF"];
  const confetti = () => { let h = ""; for (let k = 0; k < 24; k++) h += `<i style="--x:${(rnd() * 100).toFixed(1)}%;--y:${(rnd() < .5 ? rnd() * 18 : 74 + rnd() * 22).toFixed(1)}%;--w:${4 + (rnd() * 5 | 0)}px;--hh:${7 + (rnd() * 8 | 0)}px;--r:${rnd() * 360 | 0}deg;--cc:${CF[k % CF.length]};--dl:${(rnd() * .6).toFixed(2)}s"></i>`; return `<span class="cf" aria-hidden="true">${h}</span>`; };
  function renderMoments() {
    const tx = t(), p = pos(), j = jny(), n = doneCount(), sk = F.streak(state.days, p), M = [], next = [];
    let weeks = 0; for (let w = 0; w < WK(); w++) if (wkDone(w) === 5) weeks++;
    const fins = []; ["o", "n"].forEach(l => j.fin[l].forEach((d, b) => { if (d >= 0) fins.push([d, l, b]); }));
    fins.sort((a, b) => b[0] - a[0] || (a[1] === "n" ? -1 : 1));
    if (n === DAYS) M.push([tx.mAll, tx.mAllT, tx.mAllD, "var(--s-law)", "var(--s-let)", 66]);
    [["o", F.OT], ["n", F.NT]].forEach(([l, bs]) => { if (j.fin[l].every(x => x >= 0) && n < DAYS) M.push([tx.mTest, l === "o" ? tx.ot : tx.nt, tx.mBookD(bs.reduce((a, b) => a + b[2], 0)), bcol(l, bs.length - 1), "var(--s-pro)", bs.length]); });
    if (sk.cur >= 3) M.push([tx.mStreak, tx.mStreakT(sk.cur), tx.mStreakD(Math.max(sk.best, sk.cur)), "var(--s-his)", "var(--s-rev)", sk.cur]);
    fins.slice(0, 3).forEach(([, l, b]) => M.push([tx.mBook, bname(l, b), tx.mBookD((l === "o" ? F.OT : F.NT)[b][2]), bcol(l, b), l === "o" ? "var(--s-pro)" : "var(--s-let)", (l === "o" ? F.OT : F.NT)[b][2]]));
    if (n >= DAYS / 2 && n < DAYS) M.push([tx.mHalf, tx.mHalf, tx.mHalfD, "var(--s-gos)", "var(--s-pro)", DAYS / 2]);
    if (weeks) M.push([tx.mWeeks, tx.mWeeksT(weeks), tx.mWeeksD, "var(--s-gos)", "var(--s-law)", weeks]);
    if (p.kind === "before" || !n) next.push([tx.mNext, tx.mFirstT, tx.mFirstD]);
    else if (n < DAYS) {
      const cb = curBook("o"); if (cb >= 0 && j.fin.o[cb] < 0) next.push([tx.mNext, bname("o", cb), tx.mNextBook(F.OT[cb][2] - j.read.o[cb])]);
      if (n < DAYS / 2) next.push([tx.mNext, tx.mHalf, tx.mHalfNext(DAYS / 2 - n)]);
    }
    cfSeed = 7;
    $("moments").innerHTML = M.map(([k, title, d, c, c2, big]) => `<article class="mm" style="--c:${c};--c2:${c2}">${confetti()}<span class="mn num" aria-hidden="true">${big}</span><span class="mk">${esc(k)}</span><span class="mt">${esc(title)}</span><span class="md">${esc(d)}</span></article>`).join("")
      + next.map(([k, title, d]) => `<article class="mm lock"><span class="mk">${esc(k)}</span><span class="mt">${esc(title)}</span><span class="md">${esc(d)}</span></article>`).join("");
  }
  const tickRow = i => `<label class="crow"><input type="checkbox" class="chk" data-i="${i}"><span><b>${esc(dayName(i))} ${fmtShort(dateOf(i))}</b> · ${esc(otP(i))} · ${esc(ntP(i))}</span></label>`;
  function renderLater() {
    const tx = t(), m = missed();
    $("later").innerHTML = !m.length ? "" : `<section class="block"><span class="label">${tx.laterH}</span><div class="panel catch"><h3>${tx.laterN(m.length)}</h3><p class="sub">${tx.laterP}</p>${m.map(tickRow).join("")}</div></section>`;
  }
  // The year at a glance: the sections on a thin strip, every book as a band as long as the time spent in it.
  // Across on wide screens, down the page on phones (container query in the CSS).
  const spans = l => { const out = [];
    for (let i = 0; i < DAYS; i++) (l === "o" ? F.otDay(i, state.ot) : F.ntDay(i, state.nt)).forEach(([b]) => {
      const x = out[out.length - 1]; if (x && x.b === b && x.e >= i - 1) x.e = i; else if (!(x && x.b === b && x.e === i)) out.push({ b, s: i, e: i }); });
    return out; };
  const scol = (l, g) => `var(--s-${SEC[l][g]})`;
  let bkSel = null;
  function renderChart() {
    const tx = t(), p = pos(), pct = d => (100 * d / DAYS).toFixed(3) + "%";
    const lane = l => {
      const sp = spans(l), books = l === "o" ? F.OT : F.NT, names = l === "o" ? (state.ot > 1 ? tx.ogShort : tx.og) : (state.nt === 4 ? tx.ngShort : tx.ngMid), secs = [];
      sp.forEach(x => { const g = books[x.b][3], z = secs[secs.length - 1]; if (z && z.g === g && z.e >= x.s - 1) z.e = Math.max(z.e, x.e); else secs.push({ g, s: x.s, e: x.e }); });
      const strip = secs.map(x => `<span style="--a:${pct(x.s)};--s:${pct(x.e - x.s + 1)};--c:${scol(l, x.g)}" title="${esc(names[x.g])}">${x.e - x.s >= 12 ? esc(names[x.g]) : ""}</span>`).join("");
      const bands = sp.map((x, k) => { const n = x.e - x.s + 1, sz = (n >= 3 ? "" : "xs ") + (n >= 4 ? "" : "sm"), sel = bkSel && bkSel.l === l && bkSel.s === x.s;
        return `<button type="button" class="bk ${sz}${sel ? " sel" : ""}" data-l="${l}" data-b="${x.b}" data-s="${x.s}" data-e="${x.e}" style="--i:${k};--a:${pct(x.s)};--s:${pct(n)};--c:${scol(l, books[x.b][3])};--o:${k % 2 ? 24 : 36}%" aria-label="${esc(bname(l, x.b))}" data-tip="${esc(bname(l, x.b))}" data-ch="${books[x.b][2]}"><b>${esc(bname(l, x.b))}</b></button>`; }).join("");
      return `<div class="ln"><div class="lh">${l === "o" ? tx.otRow : tx.ntRow}<span>${l === "o" ? tx.otRowS(state.ot) : tx.ntRowS(state.nt)}</span></div><div class="lb"><div class="strip">${strip}</div><div class="books">${bands}${here}</div></div></div>`;
    };
    const here = p.kind === "before" || p.kind === "complete" ? "" : `<i class="hereY" style="--a:${pct(Math.min(p.idx, DAYS - 1) + .5)}"></i>`;
    let lastM = -1; const ms = [];
    let lastI = -99; for (let i = 0; i < DAYS; i++) { const d = dateOf(i); if (d.getMonth() !== lastM) { lastM = d.getMonth(); if (i - lastI < 8) ms.pop(); lastI = i; ms.push(`<span style="--a:${pct(i)}">${esc(fmt(d, { month: "short" }))}</span>`); } }
    $("chart").innerHTML = `<div class="bktip" id="bkTip" role="tooltip" hidden></div><div class="axisY" aria-hidden="true">${ms.join("")}</div>${lane("o")}${lane("n")}<div class="mgrid" aria-hidden="true">${ms.map(m => m.replace(/>[^<]*</, "><")).join("")}</div>`;
    showBk();
    const lg = (l, names) => names.map((n, g) => `<span class="lg"><span class="sw" style="background:${scol(l, g)}"></span>${esc(n)} <span class="num">${(l === "o" ? F.OT : F.NT).filter(b => b[3] === g).reduce((a, b) => a + b[2], 0)}</span></span>`).join("");
    $("legends").innerHTML = `<div><span class="small">${tx.otLg}</span><div class="items">${lg("o", tx.og)}</div></div><div><span class="small">${tx.ntLg(state.nt)}</span><div class="items">${lg("n", tx.ng)}</div></div>`;
  }
  // Hover a book band: a small tip with its name and chapter count.
  document.addEventListener("pointerover", e => {
    const b = e.target.closest && e.target.closest("#chart .bk"), tip = $("bkTip"); if (!tip) return;
    if (!b || e.pointerType === "touch") { tip.hidden = true; return; }
    const c = $("chart").getBoundingClientRect(), r = b.getBoundingClientRect();
    tip.innerHTML = `<b>${b.dataset.tip}</b><span>${t().chN(+b.dataset.ch)}</span>`; tip.hidden = false;
    tip.style.left = Math.min(Math.max(r.left + r.width / 2 - c.left, 50), c.width - 50) + "px"; tip.style.top = (r.top - c.top) + "px";
  });
  function showBk() {
    const tx = t();
    if (!bkSel) { $("bkInfo").innerHTML = `<span class="small">${esc(tx.bkHint)}</span>`; return; }
    const { l, b, s, e } = bkSel, other = [];
    for (let i = s; i <= e; i++) (l === "o" ? F.ntDay(i, state.nt) : F.otDay(i, state.ot)).forEach(([x]) => { if (!other.includes(x)) other.push(x); });
    const ol = l === "o" ? "n" : "o", on = other.map(x => bname(ol, x)), w = on.length > 3 ? `${on[0]} … ${on[on.length - 1]}` : on.join(lang === "ar" ? "، " : ", ");
    $("bkInfo").innerHTML = tx.bkInfo(esc(bname(l, b)), fmtShort(dateOf(s)), fmtShort(dateOf(e)), e - s + 1, (l === "o" ? F.OT : F.NT)[b][2], esc(w));
  }
  // Day by day: one river of 52 weeks that scrolls sideways; hidden until asked for (remembered on this device).
  let dbd = store.get("five-day-plan-dbd") !== false, scrollTo = null;
  function renderTabs() {
    const tx = t();
    $("dbd").textContent = dbd ? tx.dbdHide : tx.dbdShow; $("dbd").setAttribute("aria-expanded", dbd);
    $("weeks").hidden = $("logBar").hidden = !dbd; $("wPrev").hidden = $("wNext").hidden = !dbd;
    $("wPrev").textContent = lang === "ar" ? "→" : "←"; $("wNext").textContent = lang === "ar" ? "←" : "→";
    $("wPrev").setAttribute("aria-label", tx.wPrev); $("wNext").setAttribute("aria-label", tx.wNext);
  }
  function renderWeeks() {
    if (!dbd) { $("weeks").innerHTML = ""; return; }
    const tx = t(), p = pos(), todayIdx = p.kind === "read" ? p.idx : -1, keep = $("weeks").scrollLeft, fresh = !$("weeks").firstChild;
    const behind = [], due = p.kind === "before" ? 0 : Math.min(p.idx + (p.kind === "read" ? 1 : 0), DAYS); for (let j = 0; j < due; j++) if (!isDone(j)) behind.push(j);
    $("logBar").innerHTML = `<span class="small">${esc(tx.rowHint)}</span>${behind.length ? `<span class="lb-catch"><span>${esc(tx.catchN(behind.length))}</span><button type="button" class="solid" id="catchAll" data-js="${behind.join(",")}">${esc(tx.catchGo)} ✓</button></span>` : ""}`;
    let h = "";
    for (let w = 0; w < WK(); w++) {
      const n = wkDone(w), wd = wkDays(w), b = F.otDay(wd[0], state.ot)[0][0];
      h += `<div class="panel wk${w === p.w ? " cur" : ""}" id="wk-${w}"><div class="wk-h"><h3><span class="dot" style="background:${bcol("o", b)}"></span> ${tx.weekN(w + 1)}</h3><span class="small">${fmtShort(dateOf(wd[0]))} – ${fmtShort(dateOf(wd[wd.length - 1]))} · <span class="num">${n}/${wd.length}</span></span></div>${n < wd.length ? `<button type="button" class="link wkall" data-js="${wd.join(",")}">${esc(tx.wkAll)}</button>` : ""}`;
      for (const i of wd) {
        const dn = isDone(i), note = refs(i).map(noteOf).join("\n"), lbl = dayName(i) + " " + fmtShort(dateOf(i));
        h += `<div class="day${dn ? " done" : ""}${i === todayIdx ? " now" : ""}" id="row-${i}"><input type="checkbox" class="chk" id="d-${i}" data-i="${i}"${dn ? " checked" : ""} aria-label="${esc(lbl)}">
          <label class="dt" for="d-${i}"><b>${dayName(i)}</b>${fmtShort(dateOf(i))}</label>
          <div class="ps"><span class="pt"><span class="tag">${tx.otTag}</span>${esc(otP(i))}</span><span class="pt"><span class="tag">${tx.ntTag}</span>${esc(ntP(i))}</span>${note ? `<span class="prev" dir="${dirOf(F.mdPlain(note))}">${esc(F.mdPlain(note))}</span>` : ""}</div>
</div>`;
      }
      h += `</div>`;
    }
    $("weeks").innerHTML = h;
    const target = scrollTo !== null ? scrollTo : fresh ? (p.kind === "before" || p.kind === "complete" ? 0 : Math.max(0, p.w)) : null;
    scrollTo = null;
    if (target === null) $("weeks").scrollLeft = keep;
    else { const el = $("wk-" + target), box = $("weeks"); if (el) box.scrollLeft += el.getBoundingClientRect().left - box.getBoundingClientRect().left; }
  }
  // Reflections as cards: newest first, a strip in the day's book colours, tap to read all of one.
  // ---------- Journal: every reflection in full, by month; search and filters; a reader; export ----------
  let jq = "", jf = "all"; // filter: "all", "ph" (with photos) or a book, "o:0" / "n:3"
  const jIds = () => Object.keys(state.days).map(Number).filter(i => refs(i).length || phOf(i).length).sort((a, b) => b - a);
  const jBooks = i => isMine(i) ? [] : [["o", F.otDay(i, state.ot)], ["n", F.ntDay(i, state.nt)]].flatMap(([l, chs]) => [...new Set(chs.map(c => c[0]))].map(b => l + ":" + b));
  const jText = i => (refs(i).map(k => F.mdPlain(noteOf(k)) + " " + vnText(k)).join(" ") + " " + otP(i) + " " + ntP(i) + " " + fmtLong(dayWhen(i))).toLowerCase();
  const jMatch = i => (jf === "all" || (jf === "ph" ? phOf(i).length > 0 : jBooks(i).includes(jf))) && (!jq.trim() || jText(i).includes(jq.trim().toLowerCase()));
  const DL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  const renderJournal = () => { drawFolders(); drawJournal(); drawTopics(); };
  function drawJournal() {
    if (look()) return lookJournal();
    const tx = t(), all = journalDays(), ids = all.filter(jMatch);
    $("journalH").textContent = jFold === "bible" ? tx.journalL : tx.vJournal; $("journalN").textContent = all.length ? countOf(all) : "";
    $("expBtn").innerHTML = DL + `<span>${esc(tx.exBtn)}</span>`; $("expBtn").hidden = !all.length; $("jFind").hidden = !all.length; $("jSz").innerHTML = all.length ? sizer() : "";
    const q = $("jq"); q.placeholder = jFold === "bible" ? tx.jSearch : mt().find; q.setAttribute("aria-label", q.placeholder);
    if (all.length && jFold !== "bible") { $("jChips").innerHTML = ""; return drawCards(lookKeys(jFold).filter(lookMatch)); }
    const cnt = new Map(); all.forEach(i => jBooks(i).forEach(k => cnt.set(k, (cnt.get(k) || 0) + 1)));
    const top = [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]); if (jf.includes(":") && !top.includes(jf)) top.push(jf);
    const chip = (k, label) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${jf === k}">${esc(label)}</button>`;
    $("jChips").setAttribute("aria-label", tx.jFilter);
    $("jChips").innerHTML = jFold === "mine" ? "" : chip("all", tx.jAll) + top.map(k => chip(k, bname(k[0], +k.slice(2)))).join("") + (all.some(i => phOf(i).length) ? chip("ph", tx.jPhotos) : "");
    if (!all.length && jFold === "mine") { $("journal").innerHTML = mineEmpty(); return; }
    if (!all.length && jFold === "pin") { $("journal").innerHTML = pinEmpty(); return; }
    if (!all.length) { $("journal").innerHTML = `<div class="panel refl0"><div class="r0-ghosts" aria-hidden="true"><i></i><i></i><i></i></div>
      <svg class="r0-pen" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="r0g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7AF5E6"/><stop offset="1" stop-color="#3D6CF2"/></linearGradient></defs><path d="M46 6c6 4 10 10 10 10L26 50l-14 6 6-14z" fill="none" stroke="url(#r0g)" stroke-width="3" stroke-linejoin="round"/><path d="M40 12l10 10M18 42l6 6" stroke="url(#r0g)" stroke-width="3" stroke-linecap="round"/><path class="r0-line" d="M8 60c8-3 16 3 24 0s16-3 24 0" fill="none" stroke="url(#r0g)" stroke-width="2.5" stroke-linecap="round"/></svg>
      <h3>${esc(tx.reH)}</h3><p class="sub">${esc(tx.reP)}</p>
      <p class="r0-q" dir="auto"><span id="r0q">${esc(tx.reQ[Math.floor(Date.now() / 864e5) % tx.reQ.length])}</span></p>
      <button type="button" class="solid cta-main" id="r0go">${esc(tx.reGo)} ✎</button></div>`; return; }
    if (!ids.length) { $("journal").innerHTML = `<p class="sub jnone">${esc(tx.jNone)}</p>`; return; }
    const pins = ids.flatMap(keysOf).filter(k => pinned(k)); let h = pins.length ? `<div class="jcs jtop">${pins.map(cardOne).join("")}</div>` : "", mon = "";
    ids.filter(i => !keysOf(i).every(pinned)).forEach(i => { const d = dayWhen(i), m = fmt(d, { month: "long", year: "numeric" });
      if (m !== mon) { h += `<h3 class="mon">${esc(m)}</h3>`; mon = m; }
      h += `<article class="ent" data-r="${i}"><button type="button" class="eh" data-r="${i}" aria-label="${esc(tx.rOpen + ": " + fmtLong(d))}"><b>${esc(fmtDay(d))}</b><span class="small">${esc(isMine(i) ? mineWhen(i) : tx.dayRow(i + 1))}</span></button>
        <span class="ep">${isMine(i) ? esc(mt().name) : esc(otP(i)) + " · " + esc(ntP(i))}</span>${listHtml(i)}${phOf(i).length ? `<div class="phs jph">${thumbs(i, false, 4)}</div>` : ""}</article>`; });
    $("journal").innerHTML = h;
    hydratePhotos();
  }
  // The reader: one reflection at a time. Earlier = older, Later = newer, in the list's current filter.
  let rIds = [], rAt = 0;
  function openReader(i) { rIds = journalDays().filter(jMatch); if (!rIds.includes(i)) rIds = isMine(i) ? mineIds() : jIds(); rAt = rIds.indexOf(i); const d = $("reader"); if (!d.open) d.showModal(); renderReader(); }
  function renderReader() {
    const tx = t(), d = $("reader"); if (!d.open) return;
    if (look()) return lookReader();
    rIds = rIds.filter(i => refs(i).length || phOf(i).length); rAt = Math.min(rAt, rIds.length - 1);
    const i = rIds[rAt]; if (i === undefined) { d.close(); return; }
    const prev = lang === "ar" ? "›" : "‹", next = lang === "ar" ? "‹" : "›";
    d.setAttribute("aria-label", tx.journalL);
    d.innerHTML = `<div class="rtop"><button type="button" class="shx" id="rX" aria-label="${esc(tx.close)}">✕</button><span class="small" role="status">${esc(tx.rOf(rAt + 1, rIds.length))}</span><span class="rtr">${refs(i).length < 2 ? readMenu(refs(i)[0] ?? i) : ""}</span></div>
      <article class="rbody"><span class="label">${esc(fmtLong(dayWhen(i)))} · ${esc(isMine(i) ? mineWhen(i) : tx.dayRow(i + 1))}</span>${isMine(i) ? "" : `<h2 class="grad">${esc(otP(i))} · ${esc(ntP(i))}</h2>`}${readHtml(i)}${phOf(i).length ? `<div class="phs rph">${thumbs(i, false)}</div>` : ""}</article>
      <div class="rnav"><button type="button" class="ghost" id="rPrev"${rAt >= rIds.length - 1 ? " disabled" : ""}>${prev} ${esc(tx.rEarlier)}</button><button type="button" class="ghost" id="rNext"${rAt <= 0 ? " disabled" : ""}>${esc(tx.rLater)} ${next}</button></div>`;
    d.scrollTop = 0; hydratePhotos();
  }
  const rStep = k => { const n = rAt + k; if (n < 0 || n >= rIds.length) return; rAt = n; dots = null; renderReader(); const b = $(k > 0 ? "rPrev" : "rNext"); if (b && !b.disabled) b.focus(); };
  // Export: a PDF booklet (print → Save as PDF) or a Markdown text file; all, this month, or chosen dates.
  let exFmt = "pdf", exRange = "all", exFrom = "", exTo = "";
  let exWhat = "all"; // which of the two journals; "" until it is chosen: with both kinds it asks every time (Kamel, 29 Dec 2026)
  const exAll = () => exWhat ? journalDays(exWhat) : [];
  const exIds = () => { const all = exAll().slice().reverse(), now = new Date();
    if (exRange === "month") return all.filter(i => { const d = dayWhen(i); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); });
    if (exRange === "dates") return all.filter(i => { const v = F.iso(dayWhen(i)); return (!exFrom || v >= exFrom) && (!exTo || v <= exTo); });
    return all; };
  function renderExp() {
    const tx = t(), d = $("expSheet"); if (!d.open) return;
    const n = exIds().length, all = exAll().length;
    const opt = (k, ic, h, p) => `<button type="button" class="exopt" role="radio" aria-checked="${exFmt === k}" data-x="${k}"><span class="ic" aria-hidden="true">${ic}</span><span><b>${esc(h)}</b><span class="small">${esc(p)}</span></span></button>`;
    const rg = (k, l) => `<button type="button" class="chip" data-g="${k}" aria-pressed="${exRange === k}">${esc(l)}</button>`;
    d.innerHTML = `<div class="sh-top"><button type="button" class="shx" id="exX" aria-label="${esc(tx.close)}">✕</button><h2 id="exH">${esc(exWhat === "bible" || !mineIds().length ? tx.exH : mt().exH)}</h2><span class="shx-sp"></span></div>
      <div class="expad">${jIds().length && mineIds().length ? `<p class="exq" id="exQ">${esc(mt().exPick)}</p><div class="chips exr exw" role="group" aria-labelledby="exQ">${FOLDS.filter(f => f !== "pin").map(f => `<button type="button" class="chip" data-w="${f}" aria-pressed="${exWhat === f}">${esc(mt().folds[f])}</button>`).join("")}</div>` : ""}<div role="radiogroup" aria-labelledby="exH"${exWhat ? "" : " hidden"}>${opt("pdf", "PDF", tx.exPdf, tx.exPdfD)}${opt("txt", "TXT", tx.exTxt, tx.exTxtD)}</div>
      <div${exWhat ? "" : " hidden"}><div class="chips exr" role="group">${rg("all", tx.exAll(all))}${rg("month", tx.exMonth)}${rg("dates", tx.exDates)}</div>
      ${exRange === "dates" ? `<div class="exd"><label><span class="small">${esc(tx.exFrom)}</span><input type="date" id="exFrom" value="${exFrom}"></label><label><span class="small">${esc(tx.exTo)}</span><input type="date" id="exTo" value="${exTo}"></label></div>` : ""}
      <p class="small exn" role="status">${n ? esc(countOf(exIds())) : esc(tx.exNone)}</p>
      <button type="button" class="solid wide" id="exGo"${n ? "" : " disabled"}>${esc(tx.exGo)}</button></div></div>`;
  }
  const fileDate = () => F.iso(new Date());
  function exportText(ids) {
    const tx = t(), L = [`# ${exTitle(ids)}`, `${tx.exSub} · ${fmtLong(new Date())}`, ""];
    ids.forEach(i => { L.push(`## ${fmtLong(dayWhen(i))} · ${isMine(i) ? mineWhen(i) : tx.dayRow(i + 1)}`, isMine(i) ? `*${mt().name}*` : `*${otP(i).replace(/[\u2066\u2069]/g, "")} · ${ntP(i).replace(/[\u2066\u2069]/g, "")}*`, ""); refs(i).forEach((k, n, a) => { if (a.length > 1) L.push(`### ${vt().nth(n + 1)}${ownDate(k)}`, ""); if (noteOf(k).trim()) L.push(noteOf(k).trim(), ""); L.push(...vnMd(k)); }); if (phOf(i).length) L.push(`(${tx.exPhotos(phOf(i).length)})`, ""); });
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.join("\n")], { type: "text/markdown;charset=utf-8" }));
    a.download = `${ids.some(isMine) ? "journal" : "reflections"}${lang === "ar" ? "-ar" : ""}-${fileDate()}.md`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(tx.exDone);
  }
  async function exportPdf(ids) {
    const tx = t(), w = window.open("", "_blank");
    if (!w) { toast(tx.exPopup); return; }
    w.document.write(`<!DOCTYPE html><meta charset="utf-8"><title>${esc(tx.exTitle)}</title><p style="font:16px system-ui;padding:24px">${esc(tx.exBusy)}</p>`);
    const pics = {}; for (const i of ids) for (const id of phOf(i)) pics[id] = await getPhoto(id).catch(() => null);
    const ar = lang === "ar", body = ids.map(i => `<section class="e"><h2>${esc(fmtLong(dayWhen(i)))} <span>· ${esc(isMine(i) ? mineWhen(i) : tx.dayRow(i + 1))}</span></h2><p class="r">${isMine(i) ? esc(mt().name) : esc(otP(i)) + " · " + esc(ntP(i))}</p>${refs(i).map((k, n, a) => `${a.length > 1 ? `<p class="r sn">${esc(vt().nth(n + 1) + ownDate(k))}</p>` : ""}${noteOf(k).trim() ? `<div class="t" dir="${dirOf(noteOf(k))}">${F.mdToHtml(noteOf(k))}</div>` : ""}${vnPrint(k)}`).join("")}${phOf(i).filter(id => pics[id]).length ? `<div class="ph">${phOf(i).filter(id => pics[id]).map(id => `<img src="${pics[id]}" alt="">`).join("")}</div>` : ""}</section>`).join("");
    const range = ids.length ? `${fmtLong(dayWhen(ids[0]))} – ${fmtLong(dayWhen(ids[ids.length - 1]))}` : "";
    w.document.open();
    w.document.write(`<!DOCTYPE html><html lang="${lang}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(exTitle(ids))} · ${fileDate()}</title>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&family=Montserrat:wght@600&family=Outfit:wght@300;400&family=Sora:wght@600&display=swap">
      <style>@page{margin:18mm 16mm}*{box-sizing:border-box}body{margin:0 auto;max-width:720px;padding:24px;color:#111;background:#fff;font:400 15px/1.7 ${ar ? "Cairo" : "Outfit"},system-ui,sans-serif}
      .cover{padding:28vh 0 0;text-align:center;page-break-after:always;break-after:page}.cover h1{font:${ar ? "700 40px Cairo" : "600 40px Sora"},sans-serif;margin:0 0 8px}.cover .bar{width:120px;height:6px;margin:18px auto;border-radius:3px;background:linear-gradient(90deg,#7AF5E6,#2EA8F5,#3D6CF2)}.cover p{color:#555;margin:4px 0}
      .e{padding:18px 0 14px;border-bottom:1px solid #e5e5e5}.e h2{font:${ar ? "700 18px Cairo" : "600 17px Sora"},sans-serif;margin:0;break-after:avoid}.e h2 span{color:#777;font-weight:400}.r{margin:2px 0 10px;color:#0978be;font-size:13px;break-after:avoid}
      .t blockquote{margin:6px 0;padding-inline-start:12px;border-inline-start:3px solid #2EA8F5;color:#444}.t ul,.t ol{margin:4px 0;padding-inline-start:22px}.t div{min-height:4px}${VPRINT}
      .ph{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.ph img{max-height:200px;max-width:48%;border-radius:6px;break-inside:avoid}
      .foot{margin-top:24px;color:#888;font-size:12px;text-align:center}@media print{body{padding:0}}</style></head>
      <body><div class="cover"><h1>${esc(exTitle(ids))}</h1><div class="bar"></div><p>${esc(tx.exSub)}</p><p>${esc(range)}</p><p>${esc(countOf(ids))}</p></div>${body}<p class="foot">bible.kamelnabil.com/five-day-plan</p>
      <script>window.onload=function(){(document.fonts&&document.fonts.ready||Promise.resolve()).then(function(){setTimeout(function(){window.print()},300)})}<\/script></body></html>`);
    w.document.close();
  }
  // ---------- motion (off when the device asks for reduced motion) ----------
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The empty-reflections question stays still (one per day) so nothing below it jumps.
  document.addEventListener("click", e => { if (!e.target.closest("#r0go")) return; if (view !== "today") { selDay = null; go("today"); } if (!$("todayNote")) { const i = selDay !== null ? selDay : Math.min(pos().idx, DAYS - 1); edit.set(i, i); renderToday(); } const n = $("todayNote"); if (n) { n.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" }); setTimeout(() => n.focus({ preventScroll: true }), calm ? 0 : 450); } });
  // Scroll reveal: panels rise in as they enter the view (once each).
  const revealIO = !calm && "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const el = e.target; el.classList.add("in"); revealIO.unobserve(el); setTimeout(() => el.classList.add("settled"), 2200); } }), { threshold: .12 }) : null;
  function reveal() {
    if (!revealIO) { document.querySelectorAll(".rv").forEach(el => el.classList.add("in")); return; }
    document.querySelectorAll(".view:not([hidden]) .panel:not(.rv), .view:not([hidden]) h2.sect:not(.rv)").forEach((el, k) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) return; el.classList.add("rv"); el.style.setProperty("--rd", (k % 4) * 0.07 + "s"); revealIO.observe(el); });
    // Never leave a section invisible if the observer can't fire (some embedded views).
    clearTimeout(reveal.t); reveal.t = setTimeout(() => document.querySelectorAll(".rv:not(.in)").forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight * 1.5) el.classList.add("in"); }), 1200);
  }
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
  const toastEl = $("toast"); // kept: the open page is drawn again with the message in it
  function toast(msg) { // in the open page, which covers everything behind it
    const el = toastEl, top = [$("sheet"), $("reader")].find(d => d.open); (top || document.querySelector(".wrap")).appendChild(el); el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function celebrate(i, from) {
    const tx = t(), all = doneCount() === DAYS, full = wkDone(weekOf(i)) === 5;
    const sk = F.streak(state.days, pos()).cur, mile = MILES.includes(sk);
    toast(all ? tx.cheerAll : full ? tx.cheerWeek : mile ? tx.cheerDay(i + 1) + " " + tx.streakMile(sk) : tx.cheerDay(i + 1) + " " + tx.cheer[doneCount() % tx.cheer.length]);
    const st = $("streak"); if (st && sk && !calm) { st.classList.remove("bump"); void st.offsetWidth; st.classList.add("bump"); }
    burst(from, full || all);
    const ring = document.querySelector("#v-today:not([hidden]) .ring");
    if ((full || all) && ring) setTimeout(() => burst(ring.getBoundingClientRect(), true), 220);
  }
  // Only what is on the screen is drawn: the plan panel, the Journal and "my journey" are drawn when they are opened,
  // and opening any of them calls render().
  // A finished entrance still keeps each part of the page in a layer of its own, and the writing box can't rise above the cards
  // from inside one (Kamel's screenshots, 30 Dec 2026). So it is taken off once it is over, or as soon as the writing begins.
  let enterT = 0; const settle = () => { clearTimeout(enterT); document.querySelectorAll(".view.enter,#today.dayin,#journal.dayin").forEach(v => v.classList.remove("enter", "dayin")); };
  function render() {
    renderStatic(); renderViews(); lifeFill(); renderToday(); renderSheet(); renderJourneyToggle(); renderReader(); renderExp(); renderEmpty();
    if (jOpen || look() && planOpen) { renderStats(); renderShelves(); renderYearRing(); renderMoments(); }
    if (planOpen) { renderWhy(); renderChart(); renderTabs(); if (lookOpen("days")) renderWeeks(); renderLater(); }
    if (view === "journal") renderJournal();
    renderSync(); animateRing(); reveal(); $("momentsB").classList.toggle("fresh", entering); if (entering) { const v = document.querySelector(".view:not([hidden])"); if (v && !calm) { v.classList.remove("enter"); void v.offsetWidth; v.classList.add("enter"); clearTimeout(enterT); enterT = setTimeout(settle, 900); } entering = false; } }

  // ---------- events ----------
  const tickPart = (i, l, from, k) => { // k: one chapter of the reading; without it, all of them
    if (needSignIn(() => tickPart(i, l, from, k))) { render(); return; }
    const rect = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null, was = isDone(i), part = partDone(i, l);
    if (k === undefined) setPart(i, l, !part); else { const all = chsOf(i, l), rd = chRead(i, l); setRead(i, l, all.filter((x, q) => q === k ? !rd.includes(x) : rd.includes(x))); }
    if (!part && partDone(i, l)) cardDone(i, l);
    render(); const on = !part && partDone(i, l), chip = k !== undefined && document.querySelector(`#today .chn[data-l="${l}"][data-k="${k}"]`);
    if (chip) { chip.focus({ preventScroll: true }); if (chip.classList.contains("on")) chip.classList.add("new"); }
    const el = document.querySelector(`#today .chr[data-part="${l}"]`); if (el && on) el.classList.add("new");
    if (!was && isDone(i)) { document.querySelectorAll(`.chk[data-i="${i}"], .sd[data-j="${i}"]`).forEach(e => e.classList.add("new")); celebrate(i, rect); cqAdvance(i); }
  };
  // In a catch-up session, a finished day moves you on to the next missed one.
  function cqAdvance(i) {
    if (!cq || !cq.includes(i)) return;
    const left = cq.filter(j => !isDone(j));
    setTimeout(() => {
      if (!left.length) { cq = null; selDay = null; toast(t().cqDone); burst($("today").getBoundingClientRect(), true); }
      else { selDay = left[0]; toast(t().cqNext(i + 1, left[0] + 1)); }
      stripMove = "smooth"; renderToday();
    }, calm ? 0 : 700);
  }
  const toggle = (i, from) => {
    if (needSignIn(() => toggle(i, from))) { render(); return; }
    const rect = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    const now = !isDone(i); setDay(i, now, noteOf(i)); render();
    if (now) { document.querySelectorAll(`.chk[data-i="${i}"], .dd[data-j="${i}"]`).forEach(e => e.classList.add("new")); celebrate(i, rect); }
  };
  function noteCommit(i) { if (!(i in drafts)) return; const v = drafts[i]; delete drafts[i]; recSet(i, { note: v }); state = F.cleanState(state); save(); }
  // Day-1 picker: any reading day, Sunday to Thursday (Kamel, 26 Dec 2026: "sometimes a person decides to start today").
  let calMonth = null;
  function renderCal() {
    const tx = t(), m = calMonth, first = new Date(m.getFullYear(), m.getMonth(), 1), today = F.iso(new Date()), day1 = F.iso(dateOf(0));
    const cells = []; for (let i = 0; i < first.getDay(); i++) cells.push("<span></span>");
    for (let d = 1; d <= new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(); d++) {
      const dt = new Date(m.getFullYear(), m.getMonth(), d), v = F.iso(dt), reads = dt.getDay() < 5;
      cells.push(reads ? `<button type="button" class="cd${v === day1 ? " sel" : ""}${v === today ? " today" : ""}" data-d="${v}" aria-label="${esc(fmtLong(dt))}" aria-pressed="${v === day1}">${d}</button>`
        : `<span class="cd off${v === today ? " today" : ""}" aria-hidden="true">${d}</span>`);
    }
    const prev = lang === "ar" ? "›" : "‹", next = lang === "ar" ? "‹" : "›";
    $("cal").innerHTML = `<div class="cal-h"><button type="button" class="cnav" data-m="-1" aria-label="${esc(tx.calPrev)}">${prev}</button><b>${fmt(first, { month: "long", year: "numeric" })}</b><button type="button" class="cnav" data-m="1" aria-label="${esc(tx.calNext)}">${next}</button></div>
      <div class="cal-g">${[0, 1, 2, 3, 4, 5, 6].map(i => `<span class="cw${i > 4 ? " off" : ""}">${fmt(new Date(2023, 0, 1 + i), { weekday: "narrow" })}</span>`).join("")}${cells.join("")}</div>
      <p class="cal-n">${esc(tx.calNote)}</p>`;
  }
  function openCal(on) {
    const c = $("cal"); c.hidden = !on; $("start").setAttribute("aria-expanded", on);
    if (on) { const d = dateOf(0); calMonth = new Date(d.getFullYear(), d.getMonth(), 1); renderCal(); const b = c.querySelector(".sel") || c.querySelector(".cd:not(.off)"); if (b) b.focus(); }
  }
  $("start").addEventListener("click", () => { const on = $("cal").hidden; menu("ot", false); menu("nt", false); openCal(on); });
  const acct = on => { $("acctPop").hidden = !on; $("acct").setAttribute("aria-expanded", on); if (on) { $("signin").dataset.lang = ""; renderSync(); } };
  $("acct").addEventListener("click", e => { e.stopPropagation(); acct($("acctPop").hidden); }); // the chip re-renders, so skip the outside-click check
  $("acctPop").addEventListener("click", e => e.stopPropagation());
  document.addEventListener("click", e => { if (!$("acctPop").hidden && !e.target.closest(".acct") && !$("lkSheet").open) acct(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("acctPop").hidden) { acct(false); $("acct").focus(); } });
  $("cal").addEventListener("click", e => {
    e.stopPropagation(); // re-rendering detaches e.target, so the outside-click check would close the calendar
    const n = e.target.closest(".cnav"); if (n) { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + +n.dataset.m, 1); renderCal(); return; }
    const b = e.target.closest("[data-d]"); if (!b) return;
    openCal(false); $("start").focus();
    if (b.dataset.d !== F.iso(dateOf(0))) { bkSel = null; dayPicked = true; setSettings({ ...F.startOn(F.fromIso(b.dataset.d)), mode: "", ack: 0 }); render(); }
  });
  document.addEventListener("click", e => { if (!$("cal").hidden && !e.target.closest(".datepick")) openCal(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("cal").hidden) { openCal(false); $("start").focus(); } });
  // The two words in the title open small menus.
  const menu = (id, on) => { $(id + "Menu").hidden = !on; $(id + "Pick").setAttribute("aria-expanded", on); if (on) { const c = $(id + "Menu").querySelector('[aria-checked="true"]'); if (c) c.focus(); } };
  ["ot", "nt"].forEach(id => $(id + "Pick").addEventListener("click", () => { const on = $(id + "Menu").hidden; menu("ot", false); menu("nt", false); openCal(false); menu(id, on); }));
  document.addEventListener("click", e => { if (!e.target.closest(".pk")) { menu("ot", false); menu("nt", false); } });
  document.addEventListener("keydown", e => { ["ot", "nt"].forEach(id => { if (e.key === "Escape" && !$(id + "Menu").hidden) { menu(id, false); $(id + "Pick").focus(); } }); });
  $("otMenu").addEventListener("click", e => { const b = e.target.closest("button[data-o]"); if (!b) return; menu("ot", false); $("otPick").focus(); if (+b.dataset.o === state.ot) return; bkSel = null; setSettings({ ot: +b.dataset.o }); render(); });
  $("ntMenu").addEventListener("click", e => { const b = e.target.closest("button[data-n]"); if (!b) return; menu("nt", false); $("ntPick").focus(); if (+b.dataset.n === state.nt) return; bkSel = null; setSettings({ nt: +b.dataset.n }); render(); });
  $("dbd").onclick = () => { dbd = !dbd; store.set("five-day-plan-dbd", dbd); renderTabs(); renderWeeks(); };
  const wstep = dir => { const box = $("weeks"), card = box.querySelector(".wk"); if (card) box.scrollBy({ left: dir * (lang === "ar" ? -1 : 1) * (card.offsetWidth + 12), behavior: calm ? "auto" : "smooth" }); };
  $("wPrev").onclick = () => wstep(-1); $("wNext").onclick = () => wstep(1);
  $("chart").addEventListener("click", e => { const b = e.target.closest(".bk"); if (!b) return;
    bkSel = { l: b.dataset.l, b: +b.dataset.b, s: +b.dataset.s, e: +b.dataset.e };
    $("chart").querySelectorAll(".bk.sel").forEach(x => x.classList.remove("sel")); b.classList.add("sel"); showBk(); });
  const tickMany = (js, from) => {
    if (needSignIn(() => tickMany(js, from))) { render(); return; }
    const todo = js.filter(j => !isDone(j)); if (!todo.length) return;
    const rect = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    todo.forEach(j => setDay(j, true, noteOf(j))); render();
    todo.forEach(j => document.querySelectorAll(`.chk[data-i="${j}"], .dd[data-j="${j}"]`).forEach(e => e.classList.add("new")));
    celebrate(todo[todo.length - 1], rect); toast(t().bulkDone(todo.length));
  };
  $("logBar").addEventListener("click", e => { const b = e.target.closest("#catchAll"); if (b) tickMany(b.dataset.js.split(",").map(Number), b); });
  $("weeks").addEventListener("click", e => {
    const b = e.target.closest(".wkall"); if (b) { tickMany(b.dataset.js.split(",").map(Number), b); return; }
    if (e.target.closest(".chk, label, a, button, textarea")) return;
    const r = e.target.closest(".day"); if (r) { const c = r.querySelector(".chk"); toggle(+c.dataset.i, c); }
  });
  $("weeks").addEventListener("change", e => { if (e.target.matches(".chk")) toggle(+e.target.dataset.i, e.target); });
  const go = v => { if (v !== view) trPick.clear(); entering = true; view = v; if (v === "story") { sIdx = 0; sLang = ""; } history.replaceState(null, "", v === "today" ? location.pathname : "#" + v); flash = ""; render(); window.scrollTo(0, 0); };
  $("setup").onclick = () => storyNext() ? showCard(sIdx + 1) : planOpen ? closePlan() : openPlan();
  $("planX").onclick = () => closePlan();
  addEventListener("hashchange", () => { if (location.hash === "#plan") openPlan(); else { if (location.hash === "#journal" || location.hash === "#story") view = location.hash.slice(1); if (planOpen) closePlan(); else render(); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && planOpen && !e.defaultPrevented && $("cal").hidden && $("otMenu").hidden && $("ntMenu").hidden && $("acctPop").hidden && !document.querySelector("dialog[open]")) closePlan(); }, true);
  document.addEventListener("click", e => {
    if (e.target.closest("[data-story]")) { closePlan(() => go("story")); return; }
    if (e.target.closest("#sGo")) { if (state.on) go("today"); else openPlan(); return; }
    if (e.target.closest("#sIn")) { if (look()) lookMenu(); else $("acct").click(); }
  });
  $("tabbar").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; const v = b.dataset.v; if (v === "journal") foldSet("all"); if (v === "plan") openPlan(); else if (planOpen) closePlan(() => go(v)); else go(v); });
  document.addEventListener("click", e => { const b = e.target.closest("[data-view]"); if (b) go(b.dataset.view); });
  $("begin").onclick = () => { setSettings({ on: true }); closePlan(() => go("today")); };
  $("later").addEventListener("change", e => { if (e.target.matches(".chk")) toggle(+e.target.dataset.i); });
  const dayGo = j => { selDay = j === Math.min(pos().idx, DAYS - 1) ? null : j; stripMove = "smooth"; renderToday(); };
  // A finger moving left or right on Today goes to the next or previous day (Kamel, 25 Dec 2026). The days and the two cards
  // slide by themselves: on them it counts only when they can't slide further that way. Not while writing or recording, and not from
  // the very edge of the screen, which is the phone's own Back. In the Journal it goes between its tabs (30 Dec 2026).
  { let s = null, quiet = 0; const pane = () => $(view === "journal" ? "journal" : "today"), way = dx => (dx < 0) === (lang !== "ar") ? 1 : -1;
    // The two cards may still be sliding from the swipe before: they count as where they are going to stop.
    const roomOf = n => { const left = Math.abs(n.scrollLeft), max = n.scrollWidth - n.clientWidth; return { left: !n.classList.contains("kbooks") ? left : left > max / 2 ? max : 0, max }; };
    document.addEventListener("touchstart", e => { s = null; const p = e.touches[0], o = e.target.closest && e.target; if (!o || e.touches.length > 1 || view !== "today" && view !== "journal" || planOpen || vRec || isNote(document.activeElement) || p.clientX < 20 || p.clientX > innerWidth - 20 || o.closest("dialog,#lbox,#tabbar,input,textarea,.rich") || !pane().offsetWidth) return;
      let n = o; while (n && n !== document.body && !(n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX))) n = n.parentElement; if (n === document.body) n = null;
      s = { x: p.clientX, y: p.clientY, t: e.timeStamp, room: n ? roomOf(n) : null }; }, { passive: true });
    document.addEventListener("touchmove", e => { if (e.touches.length > 1) s = null; }, { passive: true });
    document.addEventListener("touchcancel", () => { s = null; });
    document.addEventListener("touchend", e => { const a = s; s = null; if (!a) return; const p = e.changedTouches[0], dx = p.clientX - a.x, dy = p.clientY - a.y; if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6 || e.timeStamp - a.t > 900 || !getSelection().isCollapsed) return;
      const to = way(dx); if (a.room && (to > 0 ? a.room.max - a.room.left > 4 : a.room.left > 4)) return;
      const el = pane();
      if (view === "journal") { const f = FOLDS[FOLDS.indexOf(jFold) + to]; if (!f) return; quiet = e.timeStamp; foldSet(f); renderJournal(); }
      else { const i = selDay !== null ? selDay : Math.min(pos().idx, DAYS - 1), j = i + to; if (pos().kind === "complete" || j < 0 || j >= DAYS) return; quiet = e.timeStamp; dayGo(j); }
      if (scrollY > 0) scrollTo({ top: 0, behavior: "instant" });
      el.style.setProperty("--dx", (dx < 0 ? 36 : -36) + "px"); el.classList.remove("dayin"); void el.offsetWidth; el.classList.add("dayin"); setTimeout(() => el.classList.remove("dayin"), 420); }, { passive: true });
    document.addEventListener("click", e => { if (quiet && e.timeStamp - quiet < 350) { e.preventDefault(); e.stopPropagation(); } quiet = 0; }, true); }
  $("today").addEventListener("click", e => {
    const c = e.target.closest(".chr"); if (c) { tickPart(+c.dataset.i, c.dataset.part, c); return; }
    const cn = e.target.closest(".chn"); if (cn) { tickPart(+cn.dataset.i, cn.dataset.l, cn, +cn.dataset.k); return; }
    if (e.target.closest("#restCq")) { cq = missed(); selDay = cq[0]; stripMove = "smooth"; renderToday(); return; }
    if (e.target.closest("#cqStop")) { cq = null; selDay = null; stripMove = "smooth"; renderToday(); return; }
    const d = e.target.closest(".sd[data-j]"); if (d) { const j = +d.dataset.j; dayGo(j); const f = document.querySelector(`.sd[data-j="${j}"]`); if (f) f.focus({ preventScroll: true }); return; }
    const sn = e.target.closest(".snav"); if (sn) { const s = $("strip"); s.scrollBy({ left: +sn.dataset.s * (lang === "ar" ? -1 : 1) * s.clientWidth * .8, behavior: calm ? "auto" : "smooth" }); return; }
    if (e.target.closest("#backToday")) { selDay = null; stripMove = "smooth"; renderToday(); return; }
    if (e.target.closest("#planBtn")) { openSheet($("planBtn")); return; }
    const r = e.target.closest("#reflBtn"); if (r) { const i = +r.dataset.i; edit.set(i, i); renderToday(); const n = $("todayNote"); if (n) n.focus(); }
  });
  // Your plan sheet
  $("sheet").addEventListener("click", e => {
    const sh = $("sheet");
    if (e.target === sh || e.target.closest("#shX")) { closeSheet(); return; }
    if (e.target.closest("#catchMe")) { cq = missed(); selDay = cq[0]; stripMove = "center"; closeSheet(); if (view !== "today") go("today"); else render(); window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); return; }
    const c = e.target.closest(".chr[data-day]"); if (c) { const j = +c.dataset.day; toggle(j, c); renderSheet(); return; }
    const o = e.target.closest("[data-open]"); if (o) { selDay = +o.dataset.open; stripMove = "center"; closeSheet(); if (view !== "today") go("today"); else renderToday(); return; }
    if (e.target.closest("#shPlan")) { closeSheet(); openPlan(); return; }
    if (e.target.closest("#shReset")) { // two taps, like Start over in the Sync box
      if (!shArmed) { shArmed = setTimeout(() => { shArmed = null; renderSheet(); }, 4000); renderSheet(); return; }
      clearTimeout(shArmed); shArmed = null; closeSheet(); startOver(); }
  });
  $("sheet").addEventListener("close", () => { if (sheetFrom && sheetFrom.isConnected) sheetFrom.focus(); else { const b = $("planBtn"); if (b) b.focus(); } });
  // My journey (books, moments, reflections) stays folded under the day until you open it.
  let jOpen = store.get("five-day-plan-journey") === true;
  function renderJourneyToggle() { const b = $("jBtn"); b.textContent = jOpen ? t().jHide : t().jShow; b.setAttribute("aria-expanded", jOpen); $("journey").hidden = !jOpen && !look(); }
  $("jBtn").onclick = () => { jOpen = !jOpen; store.set("five-day-plan-journey", jOpen); entering = jOpen; render(); };
  $("jq").addEventListener("input", e => { jq = e.target.value; e.target.dir = dirOf(jq); renderJournal(); });
  // The writing box turns to the side of the language being written.
  // Every line in it too (Kamel, 30 Dec 2026): Enter copies the side of the line before, so an Arabic line made from an English one
  // stayed on the left. An empty line keeps its side until its first letter; a list or a quote turns as a whole.
  const lineDirs = b => b.querySelectorAll("div,p,ul,ol,blockquote").forEach(e => { const s = e.textContent, w = F.way(s); if (w) { if (e.dir !== w) e.dir = w; } else if (s.trim()) e.removeAttribute("dir"); });
  document.addEventListener("input", e => { const b = e.target.closest && e.target.closest(".rich"); if (b) { const d = dirOf(b.textContent); if (b.dir !== d) b.dir = d; lineDirs(b); if (b.scrollHeight - b.scrollTop - b.clientHeight < 44) b.scrollTop = b.scrollHeight; } }); // writing at the end: the last line stays clear of the fade
  $("jChips").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; jf = b.dataset.f; renderJournal(); const f = $("jChips").querySelector(`[data-f="${jf}"]`); if (f) f.focus(); });
  $("journal").addEventListener("click", e => { if (e.target.closest(".phv, a, .rcard")) return; const a = e.target.closest("[data-r]"); if (a) openReader(+a.dataset.r); });
  let rFrom = null;
  $("reader").addEventListener("click", e => {
    if (e.target === $("reader") || e.target.closest("#rX")) { readBack(); return; }
    if (e.target.closest("#rPrev")) { rStep(1); return; } if (e.target.closest("#rNext")) { rStep(-1); return; }
  });
  $("reader").addEventListener("keydown", e => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" || e.target.matches("input")) return; const earlier = (e.key === "ArrowLeft") !== (lang === "ar"); rStep(earlier ? 1 : -1); });
  $("reader").addEventListener("cancel", e => { const lb = $("lbox"); if (lb && !lb.hidden) { e.preventDefault(); closePhoto(); } else if (cardOf(readNow())) { e.preventDefault(); readBack(); } });
  { let x0 = null; $("reader").addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    $("reader").addEventListener("touchend", e => { if (zHeld || x0 === null || $("lbox") && !$("lbox").hidden) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) < 60) return; rStep((dx > 0) !== (lang === "ar") ? 1 : -1); }); }
  $("reader").addEventListener("close", () => { trPick.clear(); if (view === "journal") renderJournal();  const lb = $("lbox"); if (lb) { lb.hidden = true; document.body.appendChild(lb); } const a = document.querySelector(`#journal .eh[data-r="${rIds[rAt]}"]`) || document.querySelector(`#journal [data-co="${readNow()}"]`); if (a) a.focus({ preventScroll: true }); });
  $("expBtn").onclick = () => { exWhat = jIds().length && mineIds().length ? "" : "all"; const d = $("expSheet"); d.showModal(); renderExp(); const x = $("exX"); if (x) x.focus(); };
  $("expSheet").addEventListener("click", e => {
    const d = $("expSheet");
    if (e.target === d || e.target.closest("#exX")) { d.close(); return; }
    const o = e.target.closest("[data-x]"); if (o) { exFmt = o.dataset.x; renderExp(); $("expSheet").querySelector(`[data-x="${exFmt}"]`).focus(); return; }
    const w = e.target.closest("[data-w]"); if (w) { exWhat = w.dataset.w; renderExp(); $("expSheet").querySelector(`[data-w="${exWhat}"]`).focus(); return; }
    const g = e.target.closest("[data-g]"); if (g) { exRange = g.dataset.g; renderExp(); $("expSheet").querySelector(`[data-g="${exRange}"]`).focus(); return; }
    if (e.target.closest("#exGo")) { const ids = exIds(); if (!ids.length) return; d.close(); if (exFmt === "txt") exportText(ids); else exportPdf(ids); }
  });
  $("expSheet").addEventListener("change", e => { if (e.target.id === "exFrom") exFrom = e.target.value; else if (e.target.id === "exTo") exTo = e.target.value; else return; renderExp(); });
  $("expSheet").addEventListener("close", () => $("expBtn").focus());
  // Writing on a phone: only my words and their row, in exactly the space above the keyboard (Kamel, 26 Dec 2026: "the text …
  // stay in the screen fully while eliminating all distractions"). The keyboard makes only the visual viewport smaller, so the
  // page follows that one. Nothing moves in the document, so the keyboard and the cursor stay as they are.
  const phone = matchMedia("(max-width:640px) and (pointer:coarse)"), vv = window.visualViewport; let wrBox = null, wrY = 0, wrT = 0, vvTall = 0, vvWide = 0;
  // Is the keyboard up? It takes far more of the height than Safari's own bars do.
  function kbUp() { if (innerWidth !== vvWide) { vvWide = innerWidth; vvTall = 0; } if (Math.abs(vv.scale - 1) < .02) vvTall = Math.max(vvTall, vv.height); return vvTall - vv.height > 150; }
  function wrFit() {
    if (!wrBox) return; const st = document.documentElement.style; st.setProperty("--wt", vv.offsetTop + "px"); st.setProperty("--wh", vv.height + "px");
    const s = getSelection(); if (!s.rangeCount || !wrBox.contains(s.anchorNode)) return; // the line I'm on stays in view
    const r = s.getRangeAt(0).getBoundingClientRect(), b = wrBox.getBoundingClientRect(); if (r.height && r.bottom > b.bottom - 24) wrBox.scrollTop += r.bottom - b.bottom + 32;
  }
  // Two ways to try (Kamel, 26 Dec 2026: "I need to try p1 and p2 to assess"): Menu > Writing, in the looks only. See html[data-write].
  function writing(box) {
    const root = document.documentElement; if (box ? wrBox === box || !vv || !look() || !phone.matches : !wrBox) return;
    // The box carries its own class: an iPhone can put the cursor in it and still not count it as :focus.
    clearTimeout(wrT); document.querySelectorAll(".redit.wr").forEach(e => e.classList.remove("wr"));
    if (box) { settle(); if (!wrBox) wrY = scrollY; wrBox = box; root.classList.add("writing"); box.closest(".redit").classList.add("wr"); wrFit(); wrT = setTimeout(() => { if (!kbUp()) writing(null); }, 1000); }
    else { wrBox = null; root.classList.remove("writing"); window.scrollTo({ top: wrY, behavior: "instant" }); }
  }
  if (vv) ["resize", "scroll"].forEach(n => vv.addEventListener(n, wrFit));
  // Kamel (30 Dec 2026): "When I tapped plus the keyboard didn't show and I also couldn't scroll the page". The page is held still
  // only while the keyboard is really up: without one it is let go after a second, and a keyboard that comes later brings the writing back.
  if (vv) { kbUp(); vv.addEventListener("resize", () => { const e = document.activeElement; if (kbUp() && !wrBox && isNote(e) && (!GOOGLE_CLIENT_ID || token) && Math.abs(vv.scale - 1) < .02) writing(e); }); }
  // iOS 26 (Kamel's screenshot, 27 Dec 2026): after the keyboard closes, the iPhone can leave the page pushed up by the
  // keyboard's height (visualViewport.offsetTop stays above 0), so the bar at the bottom and the background float mid-screen.
  // First a tiny scroll, which can make it measure again; whatever stays is taken back in CSS (html.vvoff, --vvo).
  const typing = () => { const e = document.activeElement; return !!e && (e.isContentEditable || e.matches('textarea,input:not([type="checkbox"],[type="radio"],[type="range"],[type="file"],[type="button"])')); };
  function vvSeat(nudge) {
    const off = () => !typing() && Math.abs(vv.scale - 1) < .02 && vv.offsetTop > 2 ? Math.round(vv.offsetTop) : 0;
    if (nudge && off()) { const y = scrollY; window.scrollTo({ top: y ? y - 1 : 1, behavior: "instant" }); window.scrollTo({ top: y, behavior: "instant" }); }
    const o = off(), root = document.documentElement; root.classList.toggle("vvoff", o > 0); if (o) root.style.setProperty("--vvo", o + "px"); else root.style.removeProperty("--vvo");
  }
  if (vv) {
    const later = () => [60, 350, 800, 1500].forEach(ms => setTimeout(() => vvSeat(true), ms));
    vv.addEventListener("resize", () => vvSeat(true)); vv.addEventListener("scroll", () => vvSeat()); document.addEventListener("focusin", () => vvSeat());
    document.addEventListener("focusout", later); addEventListener("pageshow", later); document.addEventListener("visibilitychange", () => { if (!document.hidden) later(); });
  }
  document.addEventListener("touchmove", e => { if (wrBox && (!wrBox.isConnected || document.activeElement !== wrBox)) writing(null); if (wrBox && !(wrBox.contains(e.target) && wrBox.scrollHeight > wrBox.clientHeight)) e.preventDefault(); }, { passive: false });
  // Writing a reflection waits for sign-in too; afterwards the same box is focused again.
  document.addEventListener("focusin", e => {
    if (!isNote(e.target)) return;
    if (!GOOGLE_CLIENT_ID || token) { const k = +e.target.dataset.i; edit.set(dayOf(k), k); writing(e.target); return; }
    const id = e.target.id; e.target.blur();
    needSignIn(() => { const ta = $(id); if (ta) ta.focus(); });
  });
  document.addEventListener("input", e => {
    if (!isNote(e.target)) return;
    const i = +e.target.dataset.i, v = noteVal(e.target).slice(0, F.NOTE_MAX); drafts[i] = v;
    recSet(i, { note: v }); save(true); renderVoiceBar();
  });
  document.addEventListener("focusout", e => {
    if (!isNote(e.target)) return;
    writing(null); noteCommit(+e.target.dataset.i);
    setTimeout(() => { if (!isNote(document.activeElement)) render(); }, 250);
  });
  // Toolbar: keep the selection in the box, apply the format, save.
  try { document.execCommand("defaultParagraphSeparator", false, "div"); } catch (e) {}
  document.addEventListener("mousedown", e => { if (e.target.closest(".rtb")) e.preventDefault(); });
  document.addEventListener("click", e => {
    const b = e.target.closest(".rtb"); if (!b) return;
    const ed = $(b.closest(".rt").dataset.for); if (!ed) return;
    if (document.activeElement !== ed) ed.focus();
    if (GOOGLE_CLIENT_ID && !token) return; // focus asked for sign-in
    const c = b.dataset.cmd;
    if (c === "quote") { const sel = getSelection(), n = sel.anchorNode, inQ = n && (n.nodeType === 1 ? n : n.parentElement).closest("blockquote"); document.execCommand("formatBlock", false, inQ ? "div" : "blockquote"); }
    else document.execCommand(c, false, null);
    ed.dispatchEvent(new Event("input", { bubbles: true })); syncRt(ed);
  });
  // Pasting brings in plain text only, so nothing strange gets in.
  document.addEventListener("paste", e => {
    if (!e.target.closest || !e.target.closest(".rich")) return;
    e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain"));
  });
  // Toolbar buttons light up for the format under the cursor.
  function syncRt(ed) {
    const bar = document.querySelector(`.rt[data-for="${ed.id}"]`); if (!bar) return;
    const n = getSelection().anchorNode, el = n && (n.nodeType === 1 ? n : n.parentElement), inside = el && ed.contains(el);
    bar.querySelectorAll(".rtb").forEach(b => { const c = b.dataset.cmd; let on = false;
      if (inside) { try { on = c === "quote" ? !!el.closest("blockquote") : c === "italic" ? !!el.closest("i,em") : c === "bold" ? !!el.closest("b,strong") : document.queryCommandState(c); } catch (x) {} }
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  }
  document.addEventListener("selectionchange", () => { const a = document.activeElement; if (a && a.classList && a.classList.contains("rich")) syncRt(a); });
  // Photos: add, remove, open full size.
  document.addEventListener("click", e => {
    const a = e.target.closest("#addPh"); if (a) { if (!needSignIn(() => { const x = $("phIn"); if (x) x.click(); })) $("phIn").click(); else render(); return; }
    const x = e.target.closest(".phx"); if (x) { removePhoto(+x.dataset.i, x.dataset.rm); return; }
    const v = e.target.closest(".phv"); if (v) { openPhoto(v.dataset.pv, v); return; }
    if (e.target.closest("#lbox")) closePhoto();
  });
  document.addEventListener("change", e => { if (e.target.id === "phIn" && e.target.files.length) { const i = +e.target.dataset.i, f = [...e.target.files]; e.target.value = ""; addPhotos(i, f); } });
  let lbFrom = null;
  async function openPhoto(id, from) {
    const d = await getPhoto(id); if (!d) return;
    lbFrom = from; let lb = $("lbox");
    if (!lb) { lb = document.createElement("div"); lb.id = "lbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); document.body.appendChild(lb); }
    (document.querySelector("dialog.reader[open]") || document.body).appendChild(lb); lb.innerHTML = `<img src="${d}" alt=""><button type="button" class="lbx" aria-label="${esc(t().close || "Close")}">×</button>`; lb.hidden = false;
    lb.querySelector(".lbx").focus();
  }
  function closePhoto() { const lb = $("lbox"); if (!lb || lb.hidden) return; lb.hidden = true; lb.innerHTML = ""; if (lbFrom && lbFrom.isConnected) lbFrom.focus(); }
  document.addEventListener("keydown", e => { if (e.key === "Escape") closePhoto(); });
/*@homeapp*/
/*@drive*/
  let armed = null;
  $("reset").onclick = () => { // two taps, no browser dialog
    const b = $("reset");
    if (!armed) {
      b.classList.add("armed"); b.textContent = t().confirm;
      armed = setTimeout(() => { armed = null; b.classList.remove("armed"); b.textContent = t().reset; }, 4000);
      return;
    }
    clearTimeout(armed); armed = null; b.classList.remove("armed"); b.textContent = t().reset; startOver();
  };
  // The personal journal isn't part of the plan, so what happens to it is asked every time (Kamel, 29 Dec 2026). Closing the question changes nothing.
  function startOver(mineToo) {
    if (mineToo === undefined && mineIds().length) { const x = mt(), d = $("askSheet"); d.innerHTML = `<h3 id="askH">${esc(x.soH)}</h3><button type="button" class="solid vbtn" data-so="keep">${esc(x.soKeep)}</button><button type="button" class="ghost vbtn" data-so="del">${esc(x.soDel)}</button>`; if ($("sheet").open) closeSheet(); if (!d.open) d.showModal(); d.focus(); return; }
    const own = state.mine; if (mineToo) { Object.keys(own).forEach(k => { phOf(+k).forEach(phDrop); if (snOf(+k)) vnDrop(snOf(+k)); }); } // an entry leaves its empty place behind, so another device can't bring it back
    rmOff();
    Object.values(state.days).forEach(d => (d.ph || []).forEach(phDrop));
    if (token) phApi("DELETE", { all: "1", ...(mineToo ? { mine: "1" } : {}) }).catch(() => {});
    voiceReset(mineToo);
    state = F.cleanState({ ...fresh(), by: state.by, mine: mineToo ? Object.fromEntries(Object.entries(own).map(([k, v]) => [k, { d: v.d, note: "", t: Date.now() }])) : own }); // the personal journal isn't part of the plan: it stays. And the birth year is about the person, not the plan: it stays
    bkSel = null; view = "today"; planOpen = false; sIdx = 0; sLang = ""; history.replaceState(null, "", location.pathname); Object.keys(drafts).forEach(k => delete drafts[k]);
    cq = null; selDay = null; edit.clear(); folds.clear();
    store.set(KEY, state); push(true); if (state.by || state.mine) push(); render(); renderJournal(); // also deletes the synced copy; the hidden Journal is emptied too
  }
  $("askSheet").addEventListener("click", e => { const b = e.target.closest("[data-so]"); if (b) { $("askSheet").close(); startOver(b.dataset.so === "del"); } });
  $("signout").onclick = () => {
    vGen++; if (vRec) vRec.drop = true; vStop(); recDropAll(); vJobs.clear(); [...naps].forEach(f => f());
    const was = token; rmOff().finally(() => { if (was === "session") session("DELETE", "session").catch(() => {}); }); // the reminder first: it needs the sign-in
    if (window.caches) caches.delete("five-day-plan-photos").catch(() => {}); forgetMe(); token = null; who = whoName = whoFull = whoPic = ""; syncMsg = "syncOut";
    try { google.accounts.id.disableAutoSelect(); } catch (e) {}
    gdSet(null); gdAllow(false); looksAllowed(false); if ($("lkSheet").open) $("lkSheet").close();
    renderSync(); render();
  };
  $("lang").onclick = () => { lang = lang === "en" ? "ar" : "en"; store.set("five-day-plan-lang", lang); trPick.clear(); $("snap").hidden = true; render(); };
  $("theme").onclick = () => { theme = theme === "dark" ? "light" : "dark"; store.set("five-day-plan-theme", theme); render(); };
  render();
  // The Journal's address (#journal) is also the id of its list, so the browser would jump past the title.
  if (location.hash === "#journal") addEventListener("load", () => requestAnimationFrame(() => window.scrollTo(0, 0)));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pull(); });
  resumeSession(); startGoogle(); if (GOOGLE_CLIENT_ID) recBack();
})();
