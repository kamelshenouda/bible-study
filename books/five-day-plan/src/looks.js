  // ---------- three looks to live with before choosing one: 1 big and quiet, 2 timeline, 3 by book ----------
  // Same plan, ticks and reflections in every look; only how they are drawn changes. 0 is the design everyone else sees.
  // The sync API says who may switch (Kamel's own accounts). Once he chooses, keep that look and remove the others.
  const LK = {
    en: { menu: "Menu", acct: "My account", lookH: "Look and layout", look: "Look", names: ["Current", "Big and quiet", "Timeline", "By book"], lang: "Language", theme: "Theme", studies: "All studies", priv: "Privacy", plan: "My plan", search: "Search", cal: "Calendar", back: "Back", mic: "Record a reflection", reflect: "Reflect", read: "Read", 
      ch: (a, b, n) => a === b ? `Chapter ${a} of ${n}` : `Chapters ${a}–${b} of ${n}`, folds: { books: "Books and moments", life: "Until I'm 80", week: "My week", year: "The year at a glance", days: "Day by day" }, photos: "Photos", me: { ok: "Signed in and synced", out: "Sign in to keep my plan", keep: "My ticks and reflections are saved", all: "They follow me to any device", mine: "Only I can see them" }, life: { age: "My age now", left: n => `Years until ${n}`, past: n => `Past ${n}: the next`, ten: "10 years", plan: n => `By ${n}, with the Five-Day Bible Plan:`, next: "10 more years of the Five-Day Bible Plan:", year: { 1: "once a year", 2: "twice a year", 4: "4 times a year" }, ot: "Old Testament", nt: "New Testament", ask: "How many times could I read it all?", acct: "Saved in my account", dev: "Saved on this device" }, say: "What stood out to me?", write: "Write a reflection", mark: "Mark as read", markAll: "Mark all read", unmark: "Mark unread", chap: "Chapter", days: "Days", day2: ["Rings", "Squares"], write: "Writing", write2: ["Full page", "Floating"], pics: "Photos in cards", pics2: ["Big", "Icon"], done: "Read ✓", sayDay: "What stood out today?", onTrack: "On track!", missH: n => n === 1 ? "1 day behind" : `${n} days behind`, missP: rest => rest ? "Today is free. A good day to catch up." : "Now, or on Friday and Saturday.", catchUp: "Catch up", all: "All reflections", h1b: "the New Testament", h1c: "starting", wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], inBook: (n, b) => `${n === 1 ? "1 reflection" : n + " reflections"} in ${b}`, none: "No reflections this month.", full: "This day already has 6 reflections.", letters: ["S", "M", "T", "W", "T", "F", "S"] },
    ar: { menu: "القايمة", acct: "حسابي", lookH: "التصميم والشكل", look: "الشكل", names: ["الحالي", "كبير وهادي", "خط زمني", "بالسفر"], lang: "اللغة", theme: "الألوان", studies: "كل الدراسات", priv: "الخصوصية", plan: "خطتي", search: "دوّر", cal: "التقويم", back: "ارجع", mic: "سجّل تأمل", reflect: "تأمل", read: "اقرا", 
      ch: (a, b, n) => a === b ? `أصحاح ${a} من ${n}` : `أصحاحات ${a}–${b} من ${n}`, folds: { books: "الأسفار واللحظات", life: "لحد ما أبقى 80 سنة", week: "أسبوعي", year: "السنة كلها في نظرة", days: "يوم بيوم" }, photos: "صور", me: { ok: "داخل بحسابي وكله متزامن", out: "ادخل علشان أحفظ خطتي", keep: "علاماتي وتأملاتي محفوظة", all: "معايا على أي جهاز", mine: "محدش غيري يشوفها" }, life: { age: "سني دلوقتي", left: n => `سنين لحد الـ${n}`, past: n => `عدّيت الـ${n}، اللي جاي`, ten: "10 سنين", plan: n => `لحد الـ${n}، بخطة الخمس أيام:`, next: "عشر سنين كمان بخطة الخمس أيام:", year: { 1: "مرة في السنة", 2: "مرتين في السنة", 4: "4 مرات في السنة" }, ot: "العهد القديم", nt: "العهد الجديد", ask: "ممكن أقراه كله كام مرة؟", acct: "محفوظة في حسابي", dev: "محفوظة على الجهاز ده" }, say: "إيه اللي لمسني؟", write: "اكتب تأمل", mark: "قريته", markAll: "قريتهم كلهم", unmark: "شيل علامة القراية", chap: "أصحاح", days: "الأيام", day2: ["دواير", "مربعات"], write: "الكتابة", write2: ["صفحة كاملة", "مربع عايم"], pics: "الصور في الكروت", pics2: ["كبيرة", "أيقونة"], done: "اتقرا ✓", sayDay: "إيه اللي لمسني النهارده؟", onTrack: "ماشي تمام!", missH: n => n === 1 ? "متأخر يوم واحد" : n === 2 ? "متأخر يومين" : n <= 10 ? `متأخر ${n} أيام` : `متأخر ${n} يوم`, missP: rest => rest ? "النهارده فاضي، فرصة أعوّض." : "دلوقتي، أو الجمعة والسبت.", catchUp: "أعوّض", all: "كل التأملات", h1b: "والعهد الجديد", h1c: "نبدأ", wd: ["ح", "ن", "ت", "ر", "خ", "ج", "س"], inBook: (n, b) => `${n === 1 ? "تأمل واحد" : n === 2 ? "تأملين" : n <= 10 ? n + " تأملات" : n + " تأمل"} في ${b}`, none: "مفيش تأملات في الشهر ده.", full: "اليوم ده فيه 6 تأملات خلاص.", letters: ["ح", "ن", "ت", "ر", "خ", "ج", "س"] },
  };
  const lk = () => LK[lang], LOOK = "five-day-plan-look", LOOKS = "five-day-plan-looks";
  let looksOn = store.get(LOOKS) === true, lookPick = store.get(LOOK);
  if (![0, 1, 2, 3].includes(lookPick)) lookPick = 1;
  const look = () => looksOn ? lookPick : 0;
  // Remembered on the device, so the page opens in the right look before the quiet sign-in finishes. → did it change?
  function looksAllowed(on) { on = on === true; if (on === looksOn) return false; looksOn = on; store.set(LOOKS, on); return true; }
  const LI = { pic: '<path d="M4 5h16v14H4zM4 16l4.500-4.500 4 4 3-3L20 17"/><circle cx="15.500" cy="9" r="1.400"/>', tick: '<path d="M5 12.5l4.5 4.500L19 7.500"/>', save: '<path d="M7 4h10v16l-5-4-5 4z"/>', sync: '<path d="M19 8a8 8 0 0 0-14 1M5 16a8 8 0 0 0 14-1M19 4v4h-4M5 20v-4h4"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', menu: '<path d="M4 8h16M4 16h10"/>', today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.600L7 7M17 17l1.4 1.400M5.6 18.400L7 17M17 7l1.4-1.4"/>', journal: '<path d="M12 6c-2-1.6-5-2-8-1.500V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V4.500C17 4 14 4.4 12 6zM12 6v13.5"/>', plan: '<path d="M5 20V10M12 20V4M19 20v-7"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', out: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>', prev: '<path d="M14.5 5l-7 7 7 7"/>', next: '<path d="M9.5 5l7 7-7 7"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>', cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 11a3.8 3.8 0 0 1-.5 7.500zM12 16v-5M9.800 13l2.200-2.200 2.200 2.200"/>', cols: '<rect x="4" y="5" width="7" height="14" rx="1.5"/><rect x="13" y="5" width="7" height="14" rx="1.5"/>', globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c5 5 5 11 0 16M12 4c-5 5-5 11 0 16"/>', moon: '<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>', size: '<path d="M3.500 18L8 7l4.500 11M5 14.500h6M15 18l2.700-6.500L20.500 18M16 15.800h3.500"/>', book: '<path d="M12 7c-2-1.500-5-2-8-1.500v12c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-12c-3-.5-6 0-8 1.500zM12 7v12"/>', days: '<circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="12" r="2.500"/><path d="M8.500 12h7"/>', pen: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', open: '<path d="M12 4a8 8 0 1 0 8 8M12 12l7-7M14.500 4.500h5v5"/>', time: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>' };
  const li = (n, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LI[n]}</svg>`;
  const fwdIc = on => li((lang === "ar") !== on ? "next" : "prev"); // on: forward in reading order

  // ---------- the frame: menu button, three tabs, My plan as a page with sections that fold ----------
  const LFOLDS = [["books", () => [$("journey")]], ["life", () => [document.querySelector('[data-id="lbyP"]').parentNode]], ["week", () => [$("kf"), $("week").parentNode]], ["year", () => [$("year")]], ["days", () => [$("weeks").parentNode]]];
  let lkMoved = null, lkTabs0 = "";
  const lookOpen = id => { if (!lkMoved) return true; const d = document.querySelector(`[data-lk="${id}"]`); return !!d && d.open; };
  function lookChrome(on) {
    const L = look(), root = document.documentElement, x = lk(), bar = $("tabbar");
    if (L) root.dataset.look = L; else delete root.dataset.look;
    root.classList.toggle("begun", on);
    if (L && !lkMoved) { // move the plan's sections into folds; the notes left behind put them back
      lkMoved = []; lkTabs0 = bar.innerHTML;
      LFOLDS.forEach(([id, get]) => {
        const d = document.createElement("details"); d.className = "fold lkf"; d.dataset.lk = id; d.innerHTML = `<summary><span></span>${CHEV}</summary><div class="fb"></div>`;
        get().forEach(n => { const c = document.createComment(id); n.before(c); lkMoved.push([n, c]); d.lastChild.append(n); }); $("why").before(d);
      });
    } else if (!L && lkMoved) {
      lkMoved.forEach(([n, c]) => c.replaceWith(n)); lkMoved = null; document.querySelectorAll(".lkf").forEach(d => d.remove());
      bar.innerHTML = lkTabs0; bar.querySelectorAll("[data-t]").forEach(b => { b.textContent = t()[b.dataset.t]; }); $("jFind").classList.remove("on"); $("reader").className = "reader"; $("planX").textContent = "×";
    }
    $("lkBtn").hidden = !looksOn; $("lkBtn").innerHTML = li("menu"); $("lkBtn").setAttribute("aria-label", x.menu); root.classList.toggle("lk0", looksOn && !L);
    // In the current design the same menu button opens the account menu, with the looks at its top.
    const back = $("lkBack"); back.hidden = !!L || !looksOn; back.innerHTML = back.hidden ? "" : `<span class="label">${esc(x.look)}</span>${lookPicks()}`;
    if (!L) return;
    root.classList.toggle("vj", view === "journal" && !planOpen);
    // The setup sentence reads as one sentence, and "My plan" goes back instead of closing.
    $("h1b").textContent = x.h1b; $("h1c").textContent = x.h1c; $("begin").textContent = t().beginGo.replace(/\s*[→←]\s*$/, ""); $("planH").textContent = x.plan; $("planX").innerHTML = fwdIc(false); $("planX").setAttribute("aria-label", x.back);
    document.querySelectorAll(".lkf").forEach(d => { d.querySelector("summary span").textContent = x.folds[d.dataset.lk]; });
    bar.innerHTML = [["today", t().vToday], ["journal", t().vJournal], ["plan", x.plan]].map(([v, l]) => `<button type="button" data-v="${v}">${li(v)}<span>${esc(l)}</span></button>`).join("");
    lookMenuDraw();
  }
  document.addEventListener("toggle", e => { if (!e.target.matches || !e.target.matches('[data-lk="days"]') || !e.target.open) return; dbd = true; scrollTo = pos().kind === "before" ? 0 : Math.min(51, Math.max(0, pos().w)); renderTabs(); renderWeeks(); }, true);

  // ---------- the menu ----------
  // How my words are used is said on the privacy page only, one tap from the menu (Kamel, 26 Dec 2026: no grey text under the box).
  const privAt = () => `/privacy/?plan${lang === "ar" ? "=ar" : ""}`;
  // G2 (Kamel, 29 Dec 2026): a short menu; my account, the reminder, the backup and the look each open their own page inside it.
  let lkPg = ""; // "" is the menu itself; "me", "rmd", "gdr" and "look" are its pages
  const lkIn = pg => $("lkSheet").open && lkPg === pg;
  function lookMenu() {
    const d = $("lkSheet"), a = $("acctPop"); lkPg = ""; if (!d.open) d.showModal();
    lookMenuDraw(); $("lkAcct").append(a); a.hidden = false; $("signin").dataset.lang = ""; renderSync(); d.focus({ preventScroll: true }); d.scrollTop = 0;
  }
  function lkGo(pg) {
    const d = $("lkSheet"), from = lkPg; lkPg = pg; lookMenuDraw(); lookMe(); rmDraw(); gdDraw(); d.scrollTop = 0;
    const f = pg ? $("lkBk") : d.querySelector(`button[data-pg="${from}"]`); if (f) f.focus({ preventScroll: true });
    d.classList.remove("go"); void d.offsetWidth; d.classList.add("go");
  }
  const lookPicks = () => `<div class="lkp" role="group" aria-label="${esc(lk().look)}">${[1, 2, 3, 0].map(n => `<button type="button" data-look="${n}" aria-pressed="${n === look()}">${n ? `<b>D${n}</b>` : ""}<span>${esc(lk().names[n])}</span></button>`).join("")}</div>`;
  const lkChev = () => `<i class="lkc">${li(lang === "ar" ? "prev" : "next", 18)}</i>`;
  const lkRow = (ic, l, end, sub) => `${li(ic, 22)}<span class="lkt">${esc(l)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>${end}`;
  const lkTo = (pg, ic, l, v, on, sub) => `<button type="button" class="lkr" data-pg="${pg}">${lkRow(ic, l, `<span class="lkv${on ? " on" : ""}">${esc(v)}</span>${lkChev()}`, sub)}</button>`;
  // The top of a page in the menu: a ring with its picture, one line, and one quieter line under it.
  const lkHero = (ic, h, p, on) => `<div class="lkh${on ? " on" : ""}" role="status"><span class="lko">${li(ic, 38)}</span><b>${esc(h)}</b>${p ? `<small>${esc(p)}</small>` : ""}</div>`;
  // The reminder and the backup, each with how it stands now. Drawn again whenever one of them changes.
  function lkDayDraw() {
    const b = $("lkDay"); if (!b || !$("lkSheet").open) return;
    const h = [rmRow(), gdRow()].filter(Boolean).join(""); if (b.dataset.h === h) return; b.dataset.h = h; b.innerHTML = h; b.hidden = !h;
  }
  function lookMenuDraw() {
    const d = $("lkSheet"), x = lk(), tx = t(); if (!d.open) return; if (lkPg && !token) lkPg = "";
    d.dataset.pg = lkPg; d.dataset.in = token ? "1" : "";
    const seg = (k, ic, l, os) => `<div class="lkr">${lkRow(ic, l, `<span class="lks" role="group" aria-label="${esc(l)}">${os.map(([v, n, on]) => `<button type="button" data-${k}="${v}" aria-pressed="${on}">${esc(n)}</button>`).join("")}</span>`)}</div>`;
    const title = { me: x.acct, rmd: RMT[lang].l, gdr: GDT[lang].l, look: x.lookH }[lkPg] || x.menu;
    const top = `<div class="sh-top">${lkPg ? `<button type="button" class="shx" id="lkBk" aria-label="${esc(x.back)}">${li(lang === "ar" ? "next" : "prev", 20)}</button>` : `<button type="button" class="shx" id="lkX" aria-label="${esc(tx.close)}">✕</button>`}<h2 id="lkH">${esc(title)}</h2><span class="shx-sp"></span></div>`;
    const days = look() === 3 ? seg("lkd", "days", x.days, x.day2.map((n, k) => [k + 1, n, dayWay === k + 1])) : "", wr = look() && phone.matches ? seg("lkw", "pen", x.write, x.write2.map((n, k) => [k + 1, n, wrWay === k + 1])) : "", pw = look() ? seg("lkp", "pic", x.pics, x.pics2.map((n, k) => [k + 1, n, picWay === k + 1])) : "";
    $("lkTop").innerHTML = top + (lkPg === "look" ? `<div class="lkgs">${lookPicks()}${days || wr || pw ? `<div class="lkg">${days}${wr}${pw}</div>` : ""}</div>` : lkPg ? "" : `<div class="lkgs"><div class="lkg" id="lkDay" hidden></div>
      <div class="lkg">${lkTo("look", "cols", x.lookH, x.names[look()])}${seg("lkl", "globe", x.lang, [["en", "English", lang === "en"], ["ar", "عربي", lang === "ar"]])}${seg("lkt", "moon", x.theme, [["dark", tx.dark, theme === "dark"], ["light", tx.light, theme === "light"]])}<div class="lkr">${lkRow("size", vt().size, sizer())}</div></div>
      <div class="lkg">${state.on && journalDays("all").length ? `<button type="button" class="lkr" id="lkExp">${lkRow("out", tx.exBtn, lkChev())}</button>` : ""}<a class="lkr" href="/">${lkRow("book", x.studies, lkChev())}</a><a class="lkr" href="${privAt()}">${lkRow("lock", x.priv, lkChev())}</a></div></div>`);
    lkDayDraw();
  }
  // Who is signed in; what that gives them and Sign out are on its own page. Signed out: the same promise, above Google's own button.
  function lookMe() {
    if (!$("lkSheet").open) return;
    const x = lk().me, tx = t(), bad = syncMsg === "syncErr" || syncMsg === "syncAgain", nm = whoFull || who.split("@")[0], full = lkPg === "me";
    const why = `<ul>${[["save", x.keep], ["sync", x.all], ["lock", x.mine]].map(([i, l]) => `<li>${li(i, 20)}<span>${esc(l)}</span></li>`).join("")}</ul>`;
    const pic = whoPic ? `<img src="${esc(whoPic)}" alt="" referrerpolicy="no-referrer">` : `<span class="ini">${esc((nm[0] || "?").toUpperCase())}</span>`;
    const card = `<span class="mep">${pic}<i>${li("tick", 14)}</i></span><span class="mex"><b dir="auto">${esc(nm)}</b><bdi>${esc(who)}</bdi><span class="mes${bad ? " bad" : ""}" role="status">${esc(bad ? tx.syncErr : syncMsg === "syncBusy" ? tx.syncBusy : x.ok)}</span></span>`;
    const h = !GOOGLE_CLIENT_ID ? "" : !token ? `<b class="meq">${esc(x.out)}</b>${syncMsg === "syncAgain" ? `<p class="mes bad">${esc(tx.syncAgain)}</p>` : ""}${why}`
      : full ? `<div class="meh">${card}</div>${why}<button type="button" class="ghost" id="lkOut">${esc(tx.signout)}</button>` : `<button type="button" class="meh" data-pg="me">${card}${lkChev()}</button>`;
    const b = $("lkMe"); if (b.innerHTML !== h && b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
  }
  $("lkMe").addEventListener("click", e => { if (e.target.closest("#lkOut")) $("signout").click(); });
  function lookSet(n) { lookPick = n; jf = "all"; jAll = false; store.set(LOOK, n); stripMove = "center"; entering = true; render(); window.scrollTo(0, 0); toast((n ? "D" + n + " · " : "") + lk().names[n]); }
  $("lkBtn").onclick = e => { if (look()) return lookMenu(); e.stopPropagation(); acct($("acctPop").hidden); };
  $("lkBack").addEventListener("click", e => { const p = e.target.closest("button[data-look]"); if (p) { acct(false); lookSet(+p.dataset.look); } });
  $("lkSheet").addEventListener("close", () => { lkPg = ""; $("acctPop").hidden = true; document.querySelector(".acct").append($("acctPop")); rmDraw(); gdDraw(); });
  $("lkSheet").addEventListener("cancel", e => { if (e.target === $("lkSheet") && lkPg) { e.preventDefault(); lkGo(""); } }); // back on Android
  $("lkSheet").addEventListener("keydown", e => { if (e.key === "Escape" && lkPg) { e.preventDefault(); e.stopPropagation(); lkGo(""); } }); // Escape goes back one step
  $("lkSheet").addEventListener("click", e => {
    const d = $("lkSheet"); if (e.target === d || e.target.closest("#lkX")) { d.close(); return; }
    if (e.target.closest("#lkBk")) return lkGo(""); const to = e.target.closest("button[data-pg]"); if (to) return lkGo(to.dataset.pg);
    if (e.target.closest("#lkExp")) { d.close(); $("expBtn").click(); return; }
    const p = e.target.closest("button[data-look]"); if (p) { d.close(); lookSet(+p.dataset.look); return; }
    const dw = e.target.closest("[data-lkd]"); if (dw) { dayWay = +dw.dataset.lkd; store.set(DAYWAY, dayWay); cardShape(); d.close(); render(); window.scrollTo(0, 0); return; }
    const ww = e.target.closest("[data-lkw]"); if (ww) { wrWay = +ww.dataset.lkw; store.set(WRWAY, wrWay); wrShape(); lookMenuDraw(); return; }
    const pw = e.target.closest("[data-lkp]"); if (pw) { picWay = +pw.dataset.lkp; store.set(PICWAY, picWay); lookMenuDraw(); if (view === "journal") renderJournal(); return; }
    const l = e.target.closest("[data-lkl]"); if (l && l.dataset.lkl !== lang) { $("lang").click(); return; }
    const h = e.target.closest("[data-lkt]"); if (h && h.dataset.lkt !== theme) $("theme").click();
  });

  // ---------- Today ----------
  // Look 3: the two cards side by side (Kamel, 25 Dec).
  // The card in front is the Old Testament until it is read, then the New, unless the reader brings the other one forward.
  let kPick = null;
  // The chapters stand in two columns (C1, Kamel, 26 Dec 2026). A name too long for half a card becomes "Chapter 15": the title already says the book.
  const long = (l, chs) => chs.some(([b, c]) => (bname(l, b) + " " + c).length > 11);
  const frontOf = i => kPick && kPick.i === i ? kPick.l : partDone(i, "o") ? "n" : "o";
  const cardDay = () => { const b = document.querySelector(".kbooks"); return b ? +b.dataset.i : -1; };
  function cardFront(l) { const bk = document.querySelector(".kbooks"), g = bk && bk.querySelector(".kgood"); if (!bk) return; document.querySelectorAll(".kdots i").forEach((d, k) => d.classList.toggle("on", (k ? "n" : "o") === l)); if (g) bk.querySelector(`.ks[data-l="${l}"] .ksh`).append(g); }
  function cardShow(smooth) { // side by side: bring the front card to the start of the row
    const bk = document.querySelector(".kbooks"); if (!bk) return; const l = frontOf(+bk.dataset.i), c = bk.querySelector(`.ks[data-l="${l}"]`), a = c.getBoundingClientRect(), b = bk.getBoundingClientRect(), gap = parseFloat(getComputedStyle(bk).paddingInlineStart);
    bk.scrollBy({ left: lang === "ar" ? a.right - (b.right - gap) : a.left - (b.left + gap), behavior: smooth && !calm ? "smooth" : "instant" }); cardFront(l);
  }
  // A reading just finished: its tick is seen first, then the other card comes forward.
  function cardDone(i, l) {
    if (look() !== 3) return; const held = kPick = { i, l };
    setTimeout(() => { if (kPick !== held) return; kPick = null; if (partDone(i, "o") && partDone(i, "n")) kPick = { i, l }; if (cardDay() !== i || view !== "today" || frontOf(i) === l || isNote(document.activeElement)) return; cardShow(true); }, calm ? 0 : 1100);
  }
  let kScroll = 0;
  document.addEventListener("scroll", e => { const bk = e.target; if (!bk.classList || !bk.classList.contains("kbooks")) return; clearTimeout(kScroll);
    kScroll = setTimeout(() => { if (!bk.isConnected) return; const l = Math.abs(bk.scrollLeft) > (bk.scrollWidth - bk.clientWidth) / 2 ? "n" : "o", i = +bk.dataset.i; if (l !== frontOf(i)) kPick = { i, l }; cardFront(l); }, 90); }, true);
  const chunks = chs => chs.reduce((a, [b, c]) => { const z = a[a.length - 1]; if (z && z.b === b) z.to = c; else a.push({ b, from: c, to: c }); return a; }, []);
  // The days: look 1 shows a week at a time as five circles, looks 2 and 3 five numbered days. All slide to the other days.
  // Look 3 is a path of rings or squares, both to try (Kamel, 25 Dec): a read day is filled with a tick, the others fill along
  // their edge with each chapter read, a missed day is dashed orange.
  // The selected day is the one whose edge is thick (Kamel, 25 Dec): the progress is its border, so a read day opens into a full edge.
  const DAYWAY = "five-day-plan-day-shape"; let dayWay = store.get(DAYWAY) === 2 ? 2 : 1; const dayWas = new Map();
  const WRWAY = "five-day-plan-write"; let wrWay = store.get(WRWAY) === 2 ? 2 : 1; const wrShape = () => { document.documentElement.dataset.write = wrWay; }; wrShape(); // writing on a phone: P1 full page, P2 floating box
  // Photos in the Journal's cards (Kamel, 30 Dec 2026, picked P2): a paperclip, "so that I make the UI clean from any clutter", or the
  // big photo. The look without this menu keeps the big photo.
  const PICWAY = "five-day-plan-card-photos"; let picWay = store.get(PICWAY) === 1 ? 1 : 2; const picBig = () => !look() || picWay === 1;
  const cardShape = () => { document.documentElement.dataset.shape = dayWay === 2 ? "square" : "round"; }; cardShape(); // the cards' corners follow the days
  const daysRead = j => { const q = ["o", "n"].map(l => [chRead(j, l).length, chsOf(j, l).length]); return (q[0][0] + q[1][0]) / (q[0][1] + q[1][1]); };
  // The square's corner looks like the cards' 6px (Kamel, 25 Dec: "Let the radius be the same in all").
  const DAYEDGE = ["M23 2.5a20.5 20.5 0 1 1 0 41a20.5 20.5 0 1 1 0-41Z", "M23 2.5H39a4.5 4.5 0 0 1 4.5 4.5V39a4.5 4.5 0 0 1-4.5 4.5H7a4.5 4.5 0 0 1-4.5-4.5V7a4.5 4.5 0 0 1 4.5-4.5Z"];
  const dayMark = (j, dn) => { if (dn) { dayWas.delete(j); const e = DAYEDGE[dayWay - 1]; return `<b>${CHECK}<svg viewBox="0 0 46 46" fill="none" aria-hidden="true"><path class="dp" d="${e}"/></svg></b>`; }
    const v = Math.round(daysRead(j) * 100), was = dayWas.has(j) ? dayWas.get(j) : v, e = DAYEDGE[dayWay - 1]; dayWas.set(j, v);
    return `<b><span class="dm"><i class="num">${dateOf(j).getDate()}</i><i class="mo${dateOf(j).getMonth() === 7 ? " w" : ""}">${esc(fmt(dateOf(j), { month: "short" }))}</i></span><svg viewBox="0 0 46 46" fill="none" aria-hidden="true"><path class="de" d="${e}"/>${v || was ? `<path class="dp" d="${e}" pathLength="100" stroke-dasharray="${was} 200" data-v="${v}"/>` : ""}</svg></b>`; };
  // The edge grows from what it showed before to what is read now.
  function daysGrow() { const ps = [...document.querySelectorAll("#strip .dp[data-v]")].filter(e => parseInt(e.getAttribute("stroke-dasharray")) !== +e.dataset.v); if (!ps.length) return; void ps[0].getBoundingClientRect(); ps.forEach(e => { e.style.strokeDasharray = e.dataset.v + " 200"; }); }
  function lookStrip(L, i, it, p) {
    const tx = t(), x = lk();
    const one = j => { const d = dateOf(j), dn = isDone(j), hf = !dn && half(j), me = j === it && p.kind === "read", late = L === 3 && !dn && p.kind !== "before" && j < it;
      return `<button type="button" class="sd${dn ? " on" : ""}${j === i ? " sel" : ""}${me ? " now" : ""}${late ? " late" : L === 3 && !dn && !me ? " next" : ""}" data-j="${j}" aria-label="${esc(tx.dayRow(j + 1) + ", " + dayName(j) + " " + fmtShort(d) + ": " + (dn ? tx.readDone : hf ? tx.readHalf : tx.readNot))}"${j === i ? ' aria-current="date"' : ""}>${L === 1 ? (dn && j !== i ? `<i class="tk">${CHECK}</i>` : `<b>${x.letters[d.getDay()]}</b>`) : L === 3 ? `<small>${esc(shortDay(j))}</small>${dayMark(j, dn)}` : `<b class="num">${j + 1}</b><small>${esc(shortDay(j))}</small>`}</button>`; };
    const all = Array.from({ length: DAYS }, (_, j) => j);
    return `<div class="strip${L === 3 ? " d" + dayWay : ""}" id="strip">${L === 3 ? '<svg class="dgr" width="0" height="0" aria-hidden="true"><linearGradient id="dgrad" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7AF5E6"/><stop offset=".6" stop-color="#2EA8F5"/><stop offset="1" stop-color="#3D6CF2"/></linearGradient></svg>' : ""}${L !== 2 ? Array.from({ length: WK() }, (_, w) => { const wd = wkDays(w), no = n => `<i class="sd sdx" aria-hidden="true">${L === 3 ? `<small>${esc(shortDow(n))}</small><b></b>` : ""}</i>`; return `<div class="wkp">${w ? "" : [0, 1, 2, 3, 4].slice(0, 5 - wd.length).map(no).join("")}${wd.map(one).join("")}${w ? [0, 1, 2, 3, 4].slice(wd.length).map(no).join("") : ""}</div>`; }).join("") : all.map(one).join("")}</div>`;
  }
  const shortDow = n => lang === "ar" ? t().days[n] : fmt(new Date(2023, 0, 1 + n), { weekday: "short" }); // 1 Jan 2023 was a Sunday
  const shortOf = d => lang === "ar" ? t().days[d.getDay()] : fmt(d, { weekday: "short" }), shortDay = j => shortOf(dateOf(j)), dayMonth = d => fmt(d, { weekday: "long", day: "numeric", month: "long" });
  // Where a reflection starts: the invitation, a pencil and a microphone. The writing box opens from it.
  const lookSay = (i, L) => { const x = lk(), pen = `<button type="button" class="kpen" data-kpen="${i}" aria-label="${esc(x.write)}">${PENCIL}</button>`, mic = GOOGLE_CLIENT_ID ? `<button type="button" class="kmic" data-kmic="${i}" aria-label="${esc(x.mic)}">${VMIC}</button>` : "";
    if (refs(i).length >= F.REFL_MAX) return "";
    return L === 2 ? `<div class="ksay"><span class="label">${esc(x.reflect)}</span><p>${esc(x.say)}</p><span class="kro">${mic}${pen}</span></div>` : `<div class="kbarw"><button type="button" class="kbart" data-kpen="${i}" tabindex="-1" aria-hidden="true">${esc(L === 3 && i === Math.min(pos().idx, DAYS - 1) && pos().kind === "read" ? x.sayDay : x.say)}</button>${pen}${L === 3 ? mic : ""}</div>`; };
  // The day's reflections: finished ones as closed notes, then the invitation; the full box only while one is being written.
  function lookRefl(i, L, refl) {
    const ek = editKey(i), open = edit.has(i) || vRec && dayOf(vRec.i) === i || ek !== null && (rawOf(ek) || vJobs.has(ek));
    return open ? refl : `<div class="trefl" id="refl" data-day="${i}">${refs(i).filter(k => rawOf(k) || snOf(k)).map(k => cardHtml(k, "t")).join("")}${phOf(i).length ? photoBar(i) : ""}${lookSay(i, L)}</div>`;
  }
  function lookToday({ i, it, p, n, parts, nx, catching, restCatch, readBtn, tick, refl, run, chips }) {
    const L = look(), tx = t(), x = lk(), day = tx.dayN(i + 1), big = day.replace(/\s*<span class="of">.*$/, ""), of = (/<span class="of">(.*?)<\/span>/.exec(day) || ["", ""])[1], arr = lang === "ar" ? "←" : "→";
    const read = (label, arrow) => readBtn.replace(/>[^<]*<span aria-hidden="true">.*$/, `>${esc(label)}${arrow ? ` <span aria-hidden="true">${arr}</span>` : ""}</a>`), href = ([l]) => bibleUrl(run(l)), begun = l => !partDone(i, l) && chRead(i, l).length > 0; // reading goes on at the first chapter not read yet
    const miss = n ? `<button type="button" class="kmiss" id="planBtn" aria-haspopup="dialog">${esc(tx.missedN(n))}</button>` : "", dot = ' <span aria-hidden="true">·</span> ';
    const back = i !== it ? `<button type="button" class="kmiss" id="backToday">${esc(p.kind === "read" ? tx.backToday : tx.backNext)}</button>` : "";
    const when = i !== it || p.kind === "read" ? esc(dayMonth(i !== it ? dateOf(i) : new Date())) : esc(p.kind === "rest" ? tx.restSub(dayMonth(dateOf(i))) : tx.beforeSub(dayMonth(dateOf(0))));
    const ps = [...parts].sort((a, b) => partDone(i, b[0]) - partDone(i, a[0])), next = nx < 0 ? null : parts[nx][0], box = lookRefl(i, L, refl); // what's read comes first, so the line runs on
    if (L === 1) return `<div class="k1"><div class="ktop">${lookStrip(1, i, it, p)}</div><div class="khero"><p class="klab">${when}</p><h2>${big}</h2><p class="kof">${of}${back || miss ? dot : ""}${back || miss}</p></div>${catching}${restCatch}
      <ul class="chl">${ps.map(q => `<li>${tick(q)}${chips(q[0])}</li>`).join("")}</ul><div class="kdock">${read(nx < 0 ? tx.openBible : tx.readP(run(parts[nx][0]).txt))}${GOOGLE_CLIENT_ID ? `<button type="button" class="kmic" data-kmic="${i}" aria-label="${esc(x.mic)}">${VMIC}</button>` : ""}</div></div>${box}`;
    if (L === 2) { const wrote = refs(i).some(k => rawOf(k) || snOf(k));
      return `<div class="khd"><h2>${day}</h2><p class="ksub">${when}${back || miss ? dot : ""}${back || miss}</p></div><div class="ktop">${lookStrip(2, i, it, p)}</div>${catching}${restCatch}
      <ol class="krail">${ps.map(q => { const on = partDone(i, q[0]), nxt = q[0] === next; return `<li class="${on ? "on" : nxt ? "nx" : ""}">${tick(q, "")}<a class="klink" href="${href(q)}" target="_blank" rel="noopener"><span class="label">${esc(q[0] === "o" ? tx.ot : tx.nt)}</span><b>${esc(q[2])}</b></a>${chips(q[0])}${nxt ? read(begun(q[0]) ? tx.readP(run(q[0]).txt) : x.read, true) : ""}</li>`; }).join("")}<li class="krefl${wrote ? " on" : ""}"><span class="ck${wrote ? " on" : ""}" aria-hidden="true">${wrote ? CHECK : ""}</span>${box}</li></ol>`; }
    // Look 3, from Kamel's sketch: the day, the week's five days, whether I'm on track, then for each Testament a slim card and its chapters.
    const on3 = i !== it ? esc(fmtDay(dateOf(i))) : p.kind === "read" ? esc(fmtDay(new Date())) : esc(p.kind === "rest" ? tx.restSub(fmtDay(dateOf(i))) : tx.beforeSub(fmtDay(dateOf(0))));
    const track = cq || p.kind === "before" ? "" : n ? `<div class="klate"><p><b>${esc(x.missH(n))}</b><span>${esc(x.missP(p.kind === "rest"))}</span></p><button type="button" class="ghost" id="restCq">${esc(x.catchUp)}</button></div>` : "";
    const good = !cq && !n && p.kind !== "before" ? `<button type="button" class="kgood" id="planBtn" aria-haspopup="dialog">${esc(x.onTrack)}</button>` : "";
    const front = frontOf(i);
    return `<div class="khd"><h2>${day}</h2><p class="ksub">${on3}${back ? dot + back : ""}</p></div><div class="ktop">${lookStrip(3, i, it, p)}</div>${catching}${track}
      <div class="kbooks" data-i="${i}">${parts.map((q, k) => { const [l] = q, on = partDone(i, l), cs = chunks(chsOf(i, l)), all = l === "o" ? F.OT : F.NT, z = cs[0], len = all[z.b][2], chs = chsOf(i, l), rd = chRead(i, l), one = cs.length === 1;
        const label = !begun(l) ? x.read : tx.readP(run(l).txt.replace(/^.*?(?=\u2066?\d+(–\d+)?\u2069?$)/, ""));
        return `<section class="ks" data-l="${l}"><div class="ksh"><h3>${esc(l === "o" ? tx.ot : tx.nt)}</h3>${k ? "" : good}</div>
          <div class="kb ${l}${on ? " on" : ""}"><b class="kname">${cs.map(c => esc(bname(l, c.b))).join(" · ")}</b>${on ? "" : `<a class="kread" href="${href(q)}" target="_blank" rel="noopener" aria-label="${esc(tx.readP(run(l).txt) + " (" + tx.newTab + ")")}">${esc(label)} <span aria-hidden="true">${arr}</span></a>`}
          ${one ? `<span class="kbar" aria-hidden="true"><i style="width:${(100 * (z.from - 1 + rd.length) / len).toFixed(1)}%"></i></span>` : ""}<span class="kfoot">${esc(one ? x.ch(z.from, z.to, len) : q[2])}</span>${tick(q, on ? `<span class="kdone">${CHECK}</span><span class="kun">${esc(x.unmark)}</span>` : `<span class="kmark">${esc(chs.length > 1 ? x.markAll : x.mark)}</span>`)}
          <ul${on ? " inert" : ""} class="kchs${chs.length > 1 && (one || !long(l, chs)) ? " two" : ""}">${chs.map((c, m) => { const r = rd.includes(c); return `<li><button type="button" class="chn${r ? " on" : ""}" data-i="${i}" data-l="${l}" data-k="${m}" role="checkbox" aria-checked="${r}"><span class="ck${r ? " on" : ""}" aria-hidden="true">${r ? CHECK : ""}</span><span>${esc(one && long(l, chs) && chs.length > 1 ? x.chap : bname(l, c[0]))} <span class="num">${c[1]}</span></span></button></li>`; }).join("")}</ul></div></section>`; }).join("")}</div><div class="kdots" aria-hidden="true"><i class="${front === "o" ? "on" : ""}"></i><i class="${front === "n" ? "on" : ""}"></i></div>${box}`;
  }
  document.addEventListener("click", e => {
    const pk = e.target.closest(".kbooks .ks"); if (pk && !e.target.closest("a,button") && pk.dataset.l !== frontOf(cardDay())) { kPick = { i: cardDay(), l: pk.dataset.l }; cardShow(true); return; } // a tap on the card that peeks in
    const w = e.target.closest("[data-kpen]"); if (w) { const i = +w.dataset.kpen, ek = editKey(i), k = ek !== null ? ek : slotFree(i); if (k !== undefined) openEdit(k); return; }
    // The round microphone: starts a recording in the open box, or in a new one when the day's reflections are finished.
    const m = e.target.closest("[data-kmic]"); if (!m) return;
    const i = +m.dataset.kmic, show = () => { const r = $("refl"); if (r) r.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); };
    if (vRec) return show();
    let k = editKey(i); if (k === null) k = slotFree(i);
    if (k === undefined) { toast(lk().full); return; }
    if (vBusy(k)) return show();
    if (needSignIn(() => { const b = document.querySelector("[data-kmic]"); if (b) b.click(); })) return;
    edit.set(i, k); renderToday(); show(); vStart(k);
  });

  // ---------- Journal: one row per reflection ----------
  let jMonth = "", calOn = false, jAll = false; // jAll: every book, in look 3
  // The line to reread first: the Kingdom Principle without its opening words, or what it meant "for me".
  const keyLine = n => { if (!n) return ""; const s = n.study && n.study.principle ? n.study.principle.replace(/^(As an? [^,]{3,40} of God|كرجل لله|عشان أنا من أولاد الله)[,،]\s*/i, "") : n.me[0] || n.saw[0] || ""; return s.charAt(0).toUpperCase() + s.slice(1); };
  // The books a reflection is about: from its verses and chapters, or the day's readings when it has no notes.
  function reflBooks(k) {
    if (isMine(k)) return [];
    const n = vnOf(k), codes = n ? [...n.verses.filter(Boolean).map(v => v.code), ...n.chapters.map(c => c.split(" ")[0])] : [];
    const bs = [...new Set(codes)].map(c => USFM.indexOf(c)).filter(q => q >= 0).map(q => q < 39 ? "o:" + q : "n:" + (q - 39)); return bs.length ? bs : jBooks(dayOf(k));
  }
  const lookKeys = (what = "all") => byDate(journalDays(what).flatMap(keysOf), whenOf).filter(k => what !== "pin" || pinned(k)); // the latest one of a day first too (Kamel, 30 Dec 2026: "genesis 9 first then 8")
  function lookItem(k) {
    if (isMine(k)) return mineItem(k);
    const i = dayOf(k), n = nOf(k), raw = F.mdPlain(noteNow(k)).trim().replace(/\s+/g, " "), line = keyLine(n), title = n && n.title || F.noStop(raw.slice(0, 200)) || (phOf(i).length && !refs(i).length ? lk().photos : vt().fresh);
    return { k, i, line, title, own: !(n && n.title), where: n && n.passage || `${otP(i)} · ${ntP(i)}`, d: whenOf(k) };
  }
  const lookText = k => (F.mdPlain(noteOf(k)) + " " + vnText(k) + " " + otP(dayOf(k)) + " " + ntP(dayOf(k)) + " " + fmtLong(whenOf(k))).toLowerCase();
  const lookMatch = k => (jf === "all" || (jf === "ph" ? phOf(dayOf(k)).length > 0 : reflBooks(k).includes(jf))) && (!jq.trim() || lookText(k).includes(jq.trim().toLowerCase()));
  const ym = d => d.getFullYear() * 12 + d.getMonth(), ymDate = m => new Date(Math.floor(m / 12), m % 12, 1), ymName = m => fmt(ymDate(m), { month: "long", year: "numeric" });
  function lookCal(keys, m, lo, hi) {
    const first = ymDate(m), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), on = new Map(), now = new Date(); keys.forEach(k => { const d = whenOf(k); if (ym(d) === m && !on.has(d.getDate())) on.set(d.getDate(), k); });
    const nav = (d, l) => `<button type="button" class="kstep" data-jm="${m + d}" aria-label="${esc(l)}"${m + d < lo || m + d > hi ? " disabled" : ""}>${fwdIc(d > 0)}</button>`;
    return `<section class="kcal"><div class="kcalh"><h3>${esc(ymName(m))}</h3>${lo < hi ? nav(-1, t().calPrev) + nav(1, t().calNext) : ""}</div><div class="kgrid">${lk().wd.map(d => `<small aria-hidden="true">${d}</small>`).join("")}${"<span></span>".repeat(first.getDay())}${Array.from({ length: days }, (_, q) => { const n = q + 1, k = on.get(n), today = ym(now) === m && now.getDate() === n ? " now" : "";
      return k === undefined ? `<span class="num${today}">${n}</span>` : `<button type="button" class="num${today}" data-rk="${k}" aria-label="${esc(t().rOpen + ": " + fmtLong(whenOf(k)))}">${n}</button>`; }).join("")}</div></section>`;
  }
  const lng = s => s.length > 130 ? " xl" : s.length > 80 ? " lng" : ""; // long lines are set smaller, so a page never holds only one
  let lkList = []; // the reflections on the screen, in order: what Earlier and Later walk through
  function lookJournal() {
    const L = look(), tx = t(), x = lk(), all = lookKeys(jFold), bible = jFold === "bible", q = $("jq"), find = $("jFind").classList.contains("on"), ico = (id, n, l, on) => `<button type="button" class="kico" id="${id}" aria-label="${esc(l)}"${on === undefined ? "" : ` aria-pressed="${on}"`}>${li(n)}</button>`;
    $("journalH").textContent = tx.vJournal; $("journalN").textContent = all.length ? countOf(all) : "";
    $("jSz").innerHTML = all.length ? ico("kFind", "search", x.search, find) + (L === 1 && bible ? ico("kCal", "cal", x.cal, calOn) : "") : "";
    $("expBtn").innerHTML = li("out"); $("expBtn").setAttribute("aria-label", tx.exBtn); $("expBtn").hidden = !all.length; $("jFind").hidden = !all.length || !find;
    q.placeholder = jFold === "bible" ? tx.jSearch : mt().find; q.setAttribute("aria-label", q.placeholder);
    if (!all.length && jFold === "mine") { $("journal").innerHTML = mineEmpty(); return; }
    if (!all.length && jFold === "pin") { $("journal").innerHTML = pinEmpty(); return; }
    if (!all.length) { // the same invitation as in the current design
      const p = lookPick; lookPick = 0; drawJournal(); lookPick = p; $("journalH").textContent = tx.vJournal; $("jSz").innerHTML = ""; return; }
    if (!bible) { $("jChips").innerHTML = ""; return drawCards(all.filter(lookMatch)); }
    const cnt = new Map(); all.forEach(k => reflBooks(k).forEach(b => cnt.set(b, (cnt.get(b) || 0) + 1)));
    if (jf.includes(":") && !cnt.has(jf)) jf = "all";
    if (L === 3 && !bible) jf = "all"; else if (L === 3 && jf === "all" && !jAll) { const cur = ["o", "n"].map(l => l + ":" + curBook(l)).find(k => cnt.has(k)); jf = cur || [...cnt.keys()][0] || "all"; } // opens on the book you are in
    const chip = (k, l) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${jf === k}">${esc(l)}</button>`, ph = all.some(k => phOf(dayOf(k)).length);
    $("jChips").setAttribute("aria-label", tx.jFilter);
    $("jChips").innerHTML = L === 3 || jFold === "mine" ? "" : chip("all", tx.jAll) + [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => chip(k, bname(k[0], +k.slice(2)))).join("") + (ph ? chip("ph", tx.jPhotos) : "");
    let keys = all.filter(lookMatch), h = ""; const top = keys.filter(pinned), shown = keys; if (L !== 3) keys = keys.filter(k => !pinned(k)); // pinned ones stand above the list, as cards
    const ms = all.map(k => ym(whenOf(k))), lo = Math.min(...ms), hi = Math.max(...ms), free = jf === "all" && !jq.trim();
    if (jMonth === "" || jMonth < lo || jMonth > hi) jMonth = hi;
    if (L === 2 && free) { h += lookCal(all, jMonth, lo, hi); keys = keys.filter(k => ym(whenOf(k)) === jMonth); }
    if (L === 1 && calOn) h += lookCal(all, jMonth, lo, hi);
    if (L === 3 && bible) { // the shelf: every book you've reflected on, in Bible order
      const ord = [...cnt].sort((a, b) => (a[0][0] === b[0][0] ? a[0].slice(2) - b[0].slice(2) : a[0][0] === "o" ? -1 : 1)), tile = (k, l, n, c) => `<button type="button" class="ktile ${c}" data-jb="${k}" aria-pressed="${jf === k}" style="--n:${Math.max(...l.split(" ").map(w => w.length))}"><b lang="${lang}">${esc(l)}</b><strong class="num">${n}</strong></button>`;
      // The books you are reading now are in colour; the others are quiet. Tapping the chosen one again shows every book.
      h += `<div class="kshelf" id="kShelf">${ord.map(([k, n]) => tile(k, bname(k[0], +k.slice(2)), n, +k.slice(2) === curBook(k[0]) ? k[0] : "c")).join("")}${ph ? tile("ph", tx.jPhotos, all.filter(k => phOf(dayOf(k)).length).length, "c") : ""}</div>`;
      h += `<h3 class="kin">${esc(jf.includes(":") ? x.inBook(keys.length, bname(jf[0], +jf.slice(2))) : jf === "ph" ? tx.jPhotos : x.all)}</h3>`;
    }
    if (L !== 3 && top.length) h += `<div class="jcs jtop">${top.map(cardOne).join("")}</div>`;
    lkList = L === 3 ? keys : shown.filter(k => pinned(k) || keys.includes(k));
    if (!keys.length && (L === 3 || !top.length)) h += `<p class="sub jnone">${esc(free ? x.none : tx.jNone)}</p>`;
    let mon = ""; // By book: the same cards as under All and Personal (Kamel, 30 Dec 2026: "The new card layout needs to apply here also")
    if (L === 3) h += keys.length ? `<div class="jcs">${pinTop(keys).map(cardOne).join("")}</div>` : ""; else keys.forEach((k, n) => {
      const o = lookItem(k), m = ymName(ym(o.d)), pics = refs(o.i)[0] === k || !refs(o.i).length ? phOf(o.i).length : 0, day = shortOf(o.d);
      if (m !== mon) { if (!(L === 2 && free) && (mon || L !== 1)) h += `<h3 class="mon">${esc(m)}</h3>`; mon = m; }
      const pic = pics ? `<span class="phs jph">${phOf(o.i).slice(0, 3).map(id => `<span class="ph"><img data-pid="${id}" alt=""></span>`).join("")}</span>` : "", ttl = `dir="${dirOf(L === 1 && o.line || o.title)}" class="kt${o.own ? " own" : ""}${lng(L === 1 && o.line || o.title)}"`;
      h += L === 1 ? `<button type="button" class="kq${n ? "" : " first"}" data-rk="${k}"><span class="kl">${esc(day)} <span class="num">${o.d.getDate()}</span> · <bdi>${esc(o.where)}</bdi></span><b ${ttl}>${esc(o.line || o.title)}</b>${o.line ? `<span class="ks" dir="${dirOf(o.title)}">${esc(o.title)}</span>` : ""}${pic}</button>`
        : `<button type="button" class="ke" data-rk="${k}"><span class="kd"><small>${esc(day)}</small><b class="num">${o.d.getDate()}</b></span><span class="kx"><span class="kl" dir="${dirOf(o.where)}">${esc(o.where)}</span><b ${ttl}>${esc(o.title)}</b>${o.line ? `<span class="ks" dir="${dirOf(o.line)}">${esc(o.line)}</span>` : ""}${pic}</span></button>`;
    });
    if (L === 2 && free) { const older = Math.max(...ms.filter(m => m < jMonth)); if (older > 0) h += `<button type="button" class="ghost kolder" data-jm="${older}">${esc(ymName(older))}</button>`; }
    const sh = $("kShelf"), keep = sh ? sh.scrollLeft : 0; $("journal").innerHTML = h;
    if ($("kShelf")) { const s2 = $("kShelf"), on = s2.querySelector('[aria-pressed="true"]'); s2.scrollLeft = keep; if (on) { const a = on.getBoundingClientRect(), b = s2.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) s2.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2; } }
    hydratePhotos();
  }
  $("v-journal").addEventListener("click", e => {
    if (!look()) return;
    if (e.target.closest("#kFind")) { const f = $("jFind"), on = f.classList.toggle("on"); if (!on) jq = $("jq").value = ""; jf = "all"; jAll = on; /* search looks in every book */ renderJournal(); (on ? $("jq") : $("kFind")).focus(); return; }
    if (e.target.closest("#kCal")) { calOn = !calOn; renderJournal(); $("kCal").focus(); return; }
    const m = e.target.closest("[data-jm]"); if (m) { const older = m.classList.contains("kolder"); jMonth = +m.dataset.jm; renderJournal(); if (older) window.scrollTo(0, 0); else { const b = document.querySelectorAll(".kcal .kstep"), at = m.nextElementSibling ? 0 : 1; if (b[at]) b[at].focus({ preventScroll: true }); } return; }
    const b = e.target.closest("[data-jb]"); if (b) { const was = jf === b.dataset.jb; jf = was ? "all" : b.dataset.jb; jAll = was; renderJournal(); const n = document.querySelector(`[data-jb="${b.dataset.jb}"]`); if (n) n.focus({ preventScroll: true }); return; }
    const r = e.target.closest("[data-rk]"); if (r) { const k = +r.dataset.rk; rIds = lkList.includes(k) ? lkList.slice() : lookKeys(); rAt = rIds.indexOf(k); const d = $("reader"); if (!d.open) d.showModal(); renderReader(); }
  });

  // ---------- one reflection, full screen ----------
  let lkSeg = "study";
  function lookReader() {
    const L = look(), tx = t(), x = lk(), d = $("reader"), cur = rIds[rAt], full = lookKeys();
    rIds = rIds.filter(k => full.includes(k)); if (!rIds.length) { d.close(); return; }
    rAt = rIds.includes(cur) ? rIds.indexOf(cur) : Math.min(rAt, rIds.length - 1);
    const k = rIds[rAt], i = dayOf(k), n = nOf(k), o = lookItem(k), raw = noteOf(k).trim(), has = refs(i).includes(k), v = vnOf(k), tr = v ? v.tr : trRaw(k), trName = tr && trOn(k) ? vt().orig : tr ? vt().trans : trLang(k) === "ar" ? vt().toEn : vt().toAr;
    const day = `${esc(dayMonth(o.d))} · ${esc(isMine(k) ? mineWhen(k) : tx.dayRow(i + 1))}`, h1 = n && n.title ? `<h2 dir="${dirOf(n.title)}" class="${lng(n.title)}">${esc(n.title)}</h2>` : "", pics = phOf(i).length ? `<div class="phs rph">${thumbs(i, false)}</div>` : "";
    const bar = trBar(k), busy = trJobs.has(k), lab = l => `<span class="label">${esc(l)}</span>`, refl = n ? reflPart(n, "l" + k) + ownWords(k, "l" + k) : "", notes = n && n.study ? studyPart(n, "l" + k) : "";
    let body = n ? "" : raw ? rawHtml(k) : "";
    if (isMine(k)) body = `<div class="${n ? "mread" : ""}">${partsHtml(k, "l" + k, true, true)}</div>`;
    else if (n && L === 1) body = notes ? fold("l" + k + "|study", false, "part pstudy", lab(vt().notes), notes) + `<section class="part prefl">${lab(vt().refl)}${refl}</section>` : refl;
    if (n && L === 2 && !isMine(k)) body = (notes ? fold("l" + k + "|study", false, "part pstudy", `<span class="kpv">${lab(vt().notes)}<span class="kp1" ${vDir(n.study.lang)}>${esc(n.study.principle)}</span></span>`, notes) : "") + `<section class="part prefl">${lab(vt().refl)}${refl}</section>`;
    if (n && L === 3 && !isMine(k)) { // one part at a time, the Study Notes first
      const segs = [notes && ["study", vt().notes], ["refl", vt().refl]].filter(Boolean), at = segs.some(s => s[0] === lkSeg) ? lkSeg : "refl"; if (at === "study") vSeen(k);
      body = `<div class="lks kseg" role="group">${segs.map(([s, l]) => `<button type="button" data-kseg="${s}" aria-pressed="${s === at}">${esc(l)}</button>`).join("")}</div><div class="part ${at === "study" ? "pstudy" : "prefl"}">${at === "study" ? notes : refl}</div>`;
    } else if (L === 3 && body && !isMine(k)) body = `<div class="part prefl">${body}</div>`;
    if (L === 3 && body && !isMine(k)) body = `<div class="card lit">${body}</div>`; // E2 Light, as on Today's cards
    d.setAttribute("aria-label", tx.vJournal);
    const nav = `<div class="rnav"><button type="button" id="rPrev"${rAt >= rIds.length - 1 ? " disabled" : ""}>${fwdIc(false)}<span>${esc(tx.rEarlier)}</span></button><span class="small num" role="status" aria-label="${esc(tx.rOf(rAt + 1, rIds.length))}">${rAt + 1} / ${rIds.length}</span><button type="button" id="rNext"${rAt <= 0 ? " disabled" : ""}><span>${esc(tx.rLater)}</span>${fwdIc(true)}</button></div>`;
    d.innerHTML = `<div class="rtop"><button type="button" class="kico" id="rX" aria-label="${esc(x.back)}">${fwdIc(false)}</button><span class="rtr">${has && GOOGLE_CLIENT_ID ? `<button type="button" class="kico" data-tr="${k}" aria-label="${esc(trName)}" title="${esc(trName)}" aria-pressed="${!!tr && trOn(k)}">${GLOBE}</button>` : ""}${n || raw ? copyBtn(k, "kico") : ""}<button type="button" class="kico kaa" id="kAa" aria-label="${esc(vt().size)}" aria-expanded="${d.classList.contains("sz")}">Aa</button><button type="button" class="kico" data-edit="${k}" aria-label="${esc(tx.rEdit)}">${PENCIL}</button></span></div><div class="kszr">${sizer()}</div>
      <article class="rbody">${L === 2 ? `<div class="ke khead"><span class="kd"><small>${esc(shortOf(o.d))}</small><b class="num">${o.d.getDate()}</b></span><div class="kx"><span class="kl">${isMine(k) ? esc(mt().name) : esc(otP(i)) + " · " + esc(ntP(i))}</span>${h1}</div></div>` : `<span class="kl klab${L === 3 ? " ac" : ""}"><bdi>${L === 3 ? esc(isMine(k) ? mt().name : o.where) : day}</bdi></span>${h1}`}${busy ? bar : ""}${body}${isMine(k) ? mineBar(k) : ""}${pics}${tagBar(k)}${busy || isMine(k) ? "" : bar}${isMine(k) ? cardBody(k, "r") : ""}${L === 1 ? "" : `<p class="ks kend">${day}</p>`}${L === 2 ? nav : ""}</article>
      ${L === 2 ? `<nav class="tabbar ktabs">${$("tabbar").innerHTML}</nav>` : nav}`;
    d.scrollTop = 0; hydratePhotos();
  }
  // "My reflections" at the end of a card: to the Journal, with that reflection open on my own points; back lands on it in the list.
  function toRefl(k) {
    foldSet("all"); if (view !== "journal") go("journal"); else renderJournal(); lkSeg = "refl"; zFrom = k;
    if (look()) { rIds = lookKeys(); rAt = rIds.indexOf(k); if (!$("reader").open) $("reader").showModal(); renderReader(); const r = cardOf(k); if (r) r.scrollIntoView({ block: "center" }); }
    else openReader(dayOf(k));
    const d = $("reader"), p = look() === 3 ? null : [...d.querySelectorAll(".prefl")][look() ? 0 : Math.max(0, refs(dayOf(k)).indexOf(k))]; if (p) d.scrollTop += p.getBoundingClientRect().top - d.getBoundingClientRect().top - 70;
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-torefl]"); if (b) toRefl(+b.dataset.torefl); });
  $("reader").addEventListener("close", () => { lkSeg = "study"; });
  $("reader").addEventListener("click", e => {
    const v = e.target.closest(".ktabs [data-v]"); if (v) { $("reader").close(); document.querySelector(`#tabbar [data-v="${v.dataset.v}"]`).click(); return; }
    const s = e.target.closest("[data-kseg]"); if (s) { lkSeg = s.dataset.kseg; const y = $("reader").scrollTop; renderReader(); $("reader").scrollTop = y; document.querySelector(`[data-kseg="${lkSeg}"]`).focus({ preventScroll: true }); return; }
    if (e.target.closest("#kAa")) { const on = $("reader").classList.toggle("sz"); $("kAa").setAttribute("aria-expanded", on); }
  });
