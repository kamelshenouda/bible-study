  // ---------- three looks to live with before choosing one: 1 big and quiet, 2 timeline, 3 by book ----------
  // Same plan, ticks and reflections in every look; only how they are drawn changes. 0 is the design everyone else sees.
  // The sync API says who may switch (Kamel's own accounts). Once he chooses, keep that look and remove the others.
  const LK = {
    en: { menu: "Menu", look: "Look", names: ["Current", "Big and quiet", "Timeline", "By book"], lang: "Language", theme: "Theme", studies: "All studies", plan: "My plan", search: "Search", cal: "Calendar", back: "Back", mic: "Record a reflection", reflect: "Reflect", read: "Read", prevDay: "Previous day", nextDay: "Next day",
      ch: (a, b, n) => a === b ? `Chapter ${a} of ${n}` : `Chapters ${a}–${b} of ${n}`, folds: { books: "Books and moments", life: "Until you're 80", week: "Your week", year: "The year at a glance", days: "Day by day" }, photos: "Photos", inBook: (n, b) => `${n === 1 ? "1 reflection" : n + " reflections"} in ${b}`, none: "No reflections this month.", full: "This day already has 6 reflections.", letters: ["S", "M", "T", "W", "T", "F", "S"] },
    ar: { menu: "القايمة", look: "الشكل", names: ["الحالي", "كبير وهادي", "خط زمني", "بالسفر"], lang: "اللغة", theme: "الألوان", studies: "كل الدراسات", plan: "خطتي", search: "دوّر", cal: "التقويم", back: "ارجع", mic: "سجّل تأمل", reflect: "تأمل", read: "اقرا", prevDay: "اليوم اللي قبله", nextDay: "اليوم اللي بعده",
      ch: (a, b, n) => a === b ? `أصحاح ${a} من ${n}` : `أصحاحات ${a}–${b} من ${n}`, folds: { books: "الأسفار واللحظات", life: "لحد ما تبقى 80 سنة", week: "أسبوعك", year: "السنة كلها في نظرة", days: "يوم بيوم" }, photos: "صور", inBook: (n, b) => `${b}: ${n === 1 ? "تأمل واحد" : n === 2 ? "تأملين" : n <= 10 ? n + " تأملات" : n + " تأمل"}`, none: "مفيش تأملات في الشهر ده.", full: "اليوم ده فيه 6 تأملات خلاص.", letters: ["ح", "ن", "ت", "ر", "خ", "ج", "س"] },
  };
  const lk = () => LK[lang], LOOK = "five-day-plan-look", LOOKS = "five-day-plan-looks";
  let looksOn = store.get(LOOKS) === true, lookPick = store.get(LOOK);
  if (![0, 1, 2, 3].includes(lookPick)) lookPick = 1;
  const look = () => looksOn ? lookPick : 0;
  // Remembered on the device, so the page opens in the right look before the quiet sign-in finishes. → did it change?
  function looksAllowed(on) { on = on === true; if (on === looksOn) return false; looksOn = on; store.set(LOOKS, on); return true; }
  const LI = { menu: '<path d="M4 8h16M4 16h10"/>', today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.600L7 7M17 17l1.4 1.400M5.6 18.400L7 17M17 7l1.4-1.4"/>', journal: '<path d="M12 6c-2-1.6-5-2-8-1.500V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V4.500C17 4 14 4.4 12 6zM12 6v13.5"/>', plan: '<path d="M5 20V10M12 20V4M19 20v-7"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', out: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>', prev: '<path d="M14.5 5l-7 7 7 7"/>', next: '<path d="M9.5 5l7 7-7 7"/>' };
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
      bar.innerHTML = lkTabs0; bar.querySelectorAll("[data-t]").forEach(b => { b.textContent = t()[b.dataset.t]; }); $("jFind").classList.remove("on"); $("reader").className = "reader";
    }
    $("lkBtn").hidden = !L;
    // In the current design the way back to the looks is in the account menu.
    const back = $("lkBack"); back.hidden = !!L || !looksOn; back.innerHTML = back.hidden ? "" : `<span class="label">${esc(x.look)}</span>${lookPicks()}`;
    if (!L) return;
    $("lkBtn").innerHTML = li("menu"); $("lkBtn").setAttribute("aria-label", x.menu);
    document.querySelectorAll(".lkf").forEach(d => { d.querySelector("summary span").textContent = x.folds[d.dataset.lk]; });
    bar.innerHTML = [["today", t().vToday], ["journal", t().vJournal], ["plan", x.plan]].map(([v, l]) => `<button type="button" data-v="${v}">${li(v)}<span>${esc(l)}</span></button>`).join("");
    lookMenuDraw();
  }
  document.addEventListener("toggle", e => { if (!e.target.matches || !e.target.matches('[data-lk="days"]') || !e.target.open) return; dbd = true; scrollTo = pos().kind === "before" ? 0 : Math.min(51, Math.max(0, pos().w)); renderTabs(); renderWeeks(); }, true);

  // ---------- the menu ----------
  function lookMenu() {
    const d = $("lkSheet"), a = $("acctPop"); if (!d.open) d.showModal();
    lookMenuDraw(); $("lkAcct").append(a); a.hidden = false; $("signin").dataset.lang = ""; renderSync(); $("lkX").focus();
  }
  const lookPicks = () => `<div class="lkp" role="group" aria-label="${esc(lk().look)}">${[1, 2, 3, 0].map(n => `<button type="button" data-look="${n}" aria-pressed="${n === look()}">${n ? `<b>D${n}</b>` : ""}<span>${esc(lk().names[n])}</span></button>`).join("")}</div>`;
  function lookMenuDraw() {
    const d = $("lkSheet"), x = lk(), tx = t(); if (!d.open) return;
    const seg = (k, l, os) => `<div class="lkr"><span>${esc(l)}</span><span class="lks" role="group" aria-label="${esc(l)}">${os.map(([v, n, on]) => `<button type="button" data-${k}="${v}" aria-pressed="${on}">${esc(n)}</button>`).join("")}</span></div>`;
    $("lkTop").innerHTML = `<div class="sh-top"><button type="button" class="shx" id="lkX" aria-label="${esc(tx.close)}">✕</button><h2 id="lkH">${esc(x.menu)}</h2><span class="shx-sp"></span></div><div class="expad">
      <span class="label">${esc(x.look)}</span>${lookPicks()}
      ${seg("lkl", x.lang, [["en", "English", lang === "en"], ["ar", "عربي", lang === "ar"]])}${seg("lkt", x.theme, [["dark", tx.dark, theme === "dark"], ["light", tx.light, theme === "light"]])}
      <div class="lkr"><span>${esc(vt().size)}</span>${sizer()}</div><a class="lkr" href="/"><span>${esc(x.studies)}</span>${fwdIc(true)}</a></div>`;
  }
  function lookSet(n) { lookPick = n; store.set(LOOK, n); stripMove = "center"; entering = true; render(); window.scrollTo(0, 0); toast((n ? "D" + n + " · " : "") + lk().names[n]); }
  $("lkBtn").onclick = lookMenu;
  $("lkBack").addEventListener("click", e => { const p = e.target.closest("button[data-look]"); if (p) { acct(false); lookSet(+p.dataset.look); } });
  $("lkSheet").addEventListener("close", () => { $("acctPop").hidden = true; document.querySelector(".acct").append($("acctPop")); });
  $("lkSheet").addEventListener("click", e => {
    const d = $("lkSheet"); if (e.target === d || e.target.closest("#lkX")) { d.close(); return; }
    const p = e.target.closest("button[data-look]"); if (p) { d.close(); lookSet(+p.dataset.look); return; }
    const l = e.target.closest("[data-lkl]"); if (l && l.dataset.lkl !== lang) { $("lang").click(); return; }
    const h = e.target.closest("[data-lkt]"); if (h && h.dataset.lkt !== theme) $("theme").click();
  });

  // ---------- Today ----------
  const chunks = chs => chs.reduce((a, [b, c]) => { const z = a[a.length - 1]; if (z && z.b === b) z.to = c; else a.push({ b, from: c, to: c }); return a; }, []);
  // The strip of all 260 days: round weekday letters in look 1, the day's number in look 2.
  function lookStrip(L, i, it, p) {
    const tx = t(), x = lk();
    return `<div class="strip" id="strip">${Array.from({ length: DAYS }, (_, j) => { const d = dateOf(j), dn = isDone(j), hf = !dn && half(j), me = j === it && p.kind === "read";
      return `<button type="button" class="sd${dn ? " on" : hf ? " half" : j < it ? " miss" : ""}${j === i ? " sel" : ""}${me ? " now" : ""}" data-j="${j}" aria-label="${esc(tx.dayRow(j + 1) + ", " + dayName(j) + " " + fmtShort(d) + ": " + (dn ? tx.readDone : hf ? tx.readHalf : tx.readNot))}"${j === i ? ' aria-current="date"' : ""}>${L === 1 ? `<b>${x.letters[d.getDay()]}</b><small class="num">${d.getDate()}</small>` : `<b class="num">${j + 1}</b><small>${esc(lang === "ar" ? dayName(j) : fmt(d, { weekday: "short" }))}</small>`}${dn ? `<i class="tk">${CHECK}</i>` : ""}</button>`; }).join("")}</div>`;
  }
  function lookToday({ i, it, p, sub, parts, nx, catching, restCatch, planPill, readBtn, tick, refl }) {
    const L = look(), tx = t(), x = lk(), open = ([l, [b, c], txt], cls) => `<a class="${cls}" href="${bibleUrl({ l, b, c })}" target="_blank" rel="noopener" aria-label="${esc(tx.readP(txt) + " (" + tx.newTab + ")")}">${esc(x.read)} <span aria-hidden="true">${lang === "ar" ? "←" : "→"}</span></a>`;
    const mic = GOOGLE_CLIENT_ID ? `<button type="button" class="kmic" data-kmic="${i}" aria-label="${esc(x.mic)}">${VMIC}</button>` : "";
    if (L === 1) return `<div class="k1"><div class="ktop">${lookStrip(1, i, it, p)}</div><div class="khero"><p class="ksub">${sub}</p><h2>${tx.dayN(i + 1)}</h2>${planPill}</div>${catching}${restCatch}
      <ul class="chl">${parts.map(q => `<li>${tick(q)}</li>`).join("")}</ul><div class="kdock">${readBtn}${mic}</div></div>${refl}`;
    const head = `<div class="khd"><h2>${tx.dayN(i + 1)}</h2><p class="ksub">${sub}</p></div>`;
    if (L === 2) return `${head}<div class="ktop">${lookStrip(2, i, it, p)}</div><div class="kpl">${planPill}</div>${catching}${restCatch}
      <ol class="krail">${parts.map((q, n) => `<li class="${partDone(i, q[0]) ? "on" : n === nx ? "nx" : ""}">${tick(q)}${n === nx ? readBtn : open(q, "kopen")}</li>`).join("")}<li class="krefl${refs(i).length ? " on" : ""}"><span class="ck${refs(i).length ? " on" : ""}" aria-hidden="true">${refs(i).length ? CHECK : ""}</span>${refl}</li></ol>`;
    const step = (d, l) => `<button type="button" class="kstep" data-kday="${i + d}" aria-label="${esc(l)}"${i + d < 0 || i + d >= DAYS ? " disabled" : ""}>${fwdIc(d > 0)}</button>`;
    return `<div class="khd k3h">${step(-1, x.prevDay)}<div><h2>${tx.dayN(i + 1)}</h2><p class="ksub">${sub}</p></div>${step(1, x.nextDay)}</div><div class="kpl">${planPill}</div>${catching}${restCatch}
      <div class="kbooks">${parts.map(q => { const [l] = q, on = partDone(i, l), cs = chunks(l === "o" ? F.otDay(i, state.ot) : F.ntDay(i, state.nt)), all = l === "o" ? F.OT : F.NT, z = cs[0], n = all[z.b][2];
        return `<section class="kb ${l}${on ? " on" : ""}"><span class="label">${esc(l === "o" ? tx.ot : tx.nt)}</span>${cs.map(c => `<p class="${cs.length > 1 ? "two" : ""}"><b>${esc(bname(l, c.b))}</b><strong class="num">${c.from}${c.to > c.from ? "–" + c.to : ""}</strong></p>`).join("")}
        <span class="kbar" aria-hidden="true"><i style="width:${Math.max(3, 100 * z.to / n).toFixed(1)}%"></i></span><span class="kfoot">${cs.length > 1 ? "" : esc(x.ch(z.from, z.to, n))}</span>${tick(q, "")}${open(q, "kread")}</section>`; }).join("")}</div>${refl}`;
  }
  document.addEventListener("click", e => {
    const s = e.target.closest("[data-kday]"); if (s) { const j = +s.dataset.kday, d = s.nextElementSibling ? 0 : 1; selDay = j === Math.min(pos().idx, DAYS - 1) ? null : j; renderToday(); const b = document.querySelectorAll(".kstep")[d]; if (b) b.focus({ preventScroll: true }); return; }
    // The round microphone: starts a recording in the open box, or in a new one when the day's reflections are finished.
    const m = e.target.closest("[data-kmic]"); if (!m) return;
    const i = +m.dataset.kmic, show = () => { const r = $("refl"); if (r) r.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); };
    if (vRec) return show();
    let k = editKey(i); if (k === null) { const used = refs(i); k = Array.from({ length: F.REFL_MAX }, (_, n) => keyOf(i, n)).find(q => !used.includes(q)); }
    if (k === undefined) { toast(lk().full); return; }
    if (vBusy(k)) return show();
    if (needSignIn(() => { const b = document.querySelector("[data-kmic]"); if (b) b.click(); })) return;
    edit.set(i, k); renderToday(); show(); vStart(k);
  });

  // ---------- Journal: one row per reflection ----------
  let jMonth = "", calOn = false;
  // The line to reread first: the Kingdom Principle without its opening words, or what it meant "for me".
  const keyLine = n => { if (!n) return ""; const s = n.study ? n.study.principle.replace(/^(As an? [^,]{3,40} of God|كرجل لله|عشان أنا من أولاد الله)[,،]\s*/i, "") : n.me[0] || ""; return s.charAt(0).toUpperCase() + s.slice(1); };
  // The books a reflection is about: from its verses and chapters, or the day's readings when it has no notes.
  function reflBooks(k) {
    const n = vnOf(k), codes = n ? [...n.verses.filter(Boolean).map(v => v.code), ...n.chapters.map(c => c.split(" ")[0])] : [];
    const bs = [...new Set(codes)].map(c => USFM.indexOf(c)).filter(q => q >= 0).map(q => q < 39 ? "o:" + q : "n:" + (q - 39)); return bs.length ? bs : jBooks(dayOf(k));
  }
  const lookKeys = () => jIds().flatMap(i => refs(i).length ? refs(i) : [i]);
  function lookItem(k) {
    const i = dayOf(k), n = nOf(k), raw = F.mdPlain(noteNow(k)).trim().replace(/\s+/g, " "), line = keyLine(n), title = n && n.title || raw.slice(0, 200) || (phOf(i).length && !refs(i).length ? lk().photos : vt().fresh);
    return { k, i, line, title, own: !(n && n.title), where: n && n.passage || `${otP(i)} · ${ntP(i)}`, d: dateOf(i) };
  }
  const lookText = k => (F.mdPlain(noteOf(k)) + " " + vnText(k) + " " + otP(dayOf(k)) + " " + ntP(dayOf(k)) + " " + fmtLong(dateOf(dayOf(k)))).toLowerCase();
  const lookMatch = k => (jf === "all" || (jf === "ph" ? phOf(dayOf(k)).length > 0 : reflBooks(k).includes(jf))) && (!jq.trim() || lookText(k).includes(jq.trim().toLowerCase()));
  const ym = d => d.getFullYear() * 12 + d.getMonth(), ymDate = m => new Date(Math.floor(m / 12), m % 12, 1), ymName = m => fmt(ymDate(m), { month: "long", year: "numeric" });
  function lookCal(keys, m, lo, hi) {
    const first = ymDate(m), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), on = new Map(), now = new Date(); keys.forEach(k => { const d = dateOf(dayOf(k)); if (ym(d) === m && !on.has(d.getDate())) on.set(d.getDate(), k); });
    const nav = (d, l) => `<button type="button" class="kstep" data-jm="${m + d}" aria-label="${esc(l)}"${m + d < lo || m + d > hi ? " disabled" : ""}>${fwdIc(d > 0)}</button>`;
    return `<section class="kcal"><div class="kcalh"><h3>${esc(ymName(m))}</h3>${nav(-1, t().calPrev)}${nav(1, t().calNext)}</div><div class="kgrid">${lk().letters.map(d => `<small aria-hidden="true">${d}</small>`).join("")}${"<span></span>".repeat(first.getDay())}${Array.from({ length: days }, (_, q) => { const n = q + 1, k = on.get(n), today = ym(now) === m && now.getDate() === n ? " now" : "";
      return k === undefined ? `<span class="num${today}">${n}</span>` : `<button type="button" class="num${today}" data-rk="${k}" aria-label="${esc(t().rOpen + ": " + fmtLong(dateOf(dayOf(k))))}">${n}</button>`; }).join("")}</div></section>`;
  }
  let lkList = []; // the reflections on the screen, in order: what Earlier and Later walk through
  function lookJournal() {
    const L = look(), tx = t(), x = lk(), all = lookKeys(), q = $("jq"), find = $("jFind").classList.contains("on"), ico = (id, n, l, on) => `<button type="button" class="kico" id="${id}" aria-label="${esc(l)}"${on === undefined ? "" : ` aria-pressed="${on}"`}>${li(n)}</button>`;
    $("journalH").textContent = tx.vJournal; $("journalN").textContent = all.length ? tx.journalH(all.length) : "";
    $("jSz").innerHTML = all.length ? ico("kFind", "search", x.search, find) + (L === 1 ? ico("kCal", "cal", x.cal, calOn) : "") : "";
    $("expBtn").innerHTML = li("out"); $("expBtn").setAttribute("aria-label", tx.exBtn); $("expBtn").hidden = !all.length; $("jFind").hidden = !all.length || !find;
    q.placeholder = tx.jSearch; q.setAttribute("aria-label", tx.jSearch);
    if (!all.length) { // the same invitation as in the current design
      const p = lookPick; lookPick = 0; renderJournal(); lookPick = p; $("journalH").textContent = tx.vJournal; $("jSz").innerHTML = ""; return; }
    const cnt = new Map(); all.forEach(k => reflBooks(k).forEach(b => cnt.set(b, (cnt.get(b) || 0) + 1)));
    if (jf.includes(":") && !cnt.has(jf)) jf = "all";
    const chip = (k, l) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${jf === k}">${esc(l)}</button>`, ph = all.some(k => phOf(dayOf(k)).length);
    $("jChips").setAttribute("aria-label", tx.jFilter);
    $("jChips").innerHTML = L === 3 ? "" : chip("all", tx.jAll) + [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => chip(k, bname(k[0], +k.slice(2)))).join("") + (ph ? chip("ph", tx.jPhotos) : "");
    let keys = all.filter(lookMatch), h = "";
    const ms = all.map(k => ym(dateOf(dayOf(k)))), lo = Math.min(...ms), hi = Math.max(...ms), free = jf === "all" && !jq.trim();
    if (jMonth === "" || jMonth < lo || jMonth > hi) jMonth = hi;
    if (L === 2 && free) { h += lookCal(all, jMonth, lo, hi); keys = keys.filter(k => ym(dateOf(dayOf(k))) === jMonth); }
    if (L === 1 && calOn) h += lookCal(all, jMonth, lo, hi);
    if (L === 3) { // the shelf: every book you've reflected on, in Bible order
      const ord = [...cnt].sort((a, b) => (a[0][0] === b[0][0] ? a[0].slice(2) - b[0].slice(2) : a[0][0] === "o" ? -1 : 1)), tile = (k, l, n, c) => `<button type="button" class="ktile ${c}" data-jb="${k}" aria-pressed="${jf === k}"><b>${esc(l)}</b><strong class="num">${n}</strong></button>`;
      h += `<div class="kshelf" id="kShelf">${tile("all", tx.jAll, all.length, "a")}${ord.map(([k, n]) => tile(k, bname(k[0], +k.slice(2)), n, k[0])).join("")}${ph ? tile("ph", tx.jPhotos, all.filter(k => phOf(dayOf(k)).length).length, "a") : ""}</div>`;
      if (jf.includes(":")) h += `<h3 class="kin">${esc(x.inBook(keys.length, bname(jf[0], +jf.slice(2))))}</h3>`;
    }
    lkList = keys;
    if (!keys.length) h += `<p class="sub jnone">${esc(free ? x.none : tx.jNone)}</p>`;
    let mon = "";
    keys.forEach((k, n) => {
      const o = lookItem(k), m = ymName(ym(o.d)), pics = refs(o.i)[0] === k || !refs(o.i).length ? phOf(o.i).length : 0, day = fmt(o.d, { weekday: "short" });
      if (m !== mon) { if (!(L === 2 && free) && (mon || L !== 1)) h += `<h3 class="mon">${esc(m)}</h3>`; mon = m; }
      const pic = pics ? `<span class="phs jph">${phOf(o.i).slice(0, 3).map(id => `<span class="ph"><img data-pid="${id}" alt=""></span>`).join("")}</span>` : "", ttl = `dir="auto" class="kt${o.own ? " own" : ""}"`;
      h += L === 1 ? `<button type="button" class="kq${n ? "" : " first"}" data-rk="${k}"><span class="kl">${esc(fmt(o.d, { weekday: "short", day: "numeric", month: "short" }))} · <bdi>${esc(o.where)}</bdi></span><b ${ttl}>${esc(o.line || o.title)}</b>${o.line ? `<span class="ks" dir="auto">${esc(o.title)}</span>` : ""}${pic}</button>`
        : L === 2 ? `<button type="button" class="ke" data-rk="${k}"><span class="kd"><small>${esc(day)}</small><b class="num">${o.d.getDate()}</b></span><span class="kx"><span class="kl" dir="auto">${esc(o.where)}</span><b ${ttl}>${esc(o.title)}</b>${o.line ? `<span class="ks" dir="auto">${esc(o.line)}</span>` : ""}${pic}</span></button>`
        : `<button type="button" class="kr" data-rk="${k}"><span class="kl" dir="auto">${esc(o.where)}</span><b ${ttl}>${esc(o.title)}</b><span class="ks">${esc(fmt(o.d, { weekday: "short", day: "numeric", month: "long" }))}</span>${pic}</button>`;
    });
    if (L === 2 && free) { const older = Math.max(...ms.filter(m => m < jMonth)); if (older > 0) h += `<button type="button" class="ghost kolder" data-jm="${older}">${esc(ymName(older))}</button>`; }
    const sh = $("kShelf"), keep = sh ? sh.scrollLeft : 0; $("journal").innerHTML = h; if ($("kShelf")) $("kShelf").scrollLeft = keep;
    hydratePhotos();
  }
  $("v-journal").addEventListener("click", e => {
    if (!look()) return;
    if (e.target.closest("#kFind")) { const f = $("jFind"), on = f.classList.toggle("on"); if (!on) { jq = $("jq").value = ""; if (look() !== 3) jf = "all"; } renderJournal(); (on ? $("jq") : $("kFind")).focus(); return; }
    if (e.target.closest("#kCal")) { calOn = !calOn; renderJournal(); $("kCal").focus(); return; }
    const m = e.target.closest("[data-jm]"); if (m) { const older = m.classList.contains("kolder"); jMonth = +m.dataset.jm; renderJournal(); if (older) window.scrollTo(0, 0); else { const b = document.querySelectorAll(".kcal .kstep"), at = m.nextElementSibling ? 0 : 1; if (b[at]) b[at].focus({ preventScroll: true }); } return; }
    const b = e.target.closest("[data-jb]"); if (b) { jf = b.dataset.jb; renderJournal(); const n = document.querySelector(`[data-jb="${jf}"]`); if (n) n.focus({ preventScroll: true }); return; }
    const r = e.target.closest("[data-rk]"); if (r) { const k = +r.dataset.rk; rIds = lkList.includes(k) ? lkList.slice() : lookKeys(); rAt = rIds.indexOf(k); const d = $("reader"); if (!d.open) d.showModal(); renderReader(); }
  });

  // ---------- one reflection, full screen ----------
  let lkSeg = "refl";
  function lookReader() {
    const L = look(), tx = t(), x = lk(), d = $("reader"), cur = rIds[rAt], full = lookKeys();
    rIds = rIds.filter(k => full.includes(k)); if (!rIds.length) { d.close(); return; }
    rAt = rIds.includes(cur) ? rIds.indexOf(cur) : Math.min(rAt, rIds.length - 1);
    const k = rIds[rAt], i = dayOf(k), n = nOf(k), o = lookItem(k), raw = noteOf(k).trim(), has = refs(i).includes(k), v = vnOf(k), tr = v ? v.tr : trRaw(k), trName = tr && trOn(k) ? vt().orig : tr ? vt().trans : trLang(k) === "ar" ? vt().toEn : vt().toAr;
    const day = `${esc(fmtLong(o.d))} · ${esc(tx.dayRow(i + 1))}`, h1 = n && n.title ? `<h2 dir="auto">${esc(n.title)}</h2>` : "", pics = phOf(i).length ? `<div class="phs rph">${thumbs(i, false)}</div>` : "";
    let body = partsHtml(k, "l" + k, true);
    if (L === 3 && n) { // one part at a time
      const segs = [raw && ["raw", vt().raw], ["refl", vt().refl], n.study && ["study", vt().notes]].filter(Boolean), at = segs.some(s => s[0] === lkSeg) ? lkSeg : "refl";
      body = trBar(k) + `<div class="lks kseg" role="group">${segs.map(([s, l]) => `<button type="button" data-kseg="${s}" aria-pressed="${s === at}">${esc(l)}</button>`).join("")}</div>${at === "raw" ? rawHtml(k) : at === "study" ? studyPart(n, "l" + k) : reflPart(n)}`;
    }
    d.setAttribute("aria-label", tx.vJournal);
    d.innerHTML = `<div class="rtop"><button type="button" class="kico" id="rX" aria-label="${esc(x.back)}">${fwdIc(false)}</button><span class="rtr">${has && GOOGLE_CLIENT_ID ? `<button type="button" class="kico" data-tr="${k}" aria-label="${esc(trName)}" title="${esc(trName)}" aria-pressed="${!!tr && trOn(k)}">${GLOBE}</button>` : ""}<button type="button" class="kico kaa" id="kAa" aria-label="${esc(vt().size)}" aria-expanded="${d.classList.contains("sz")}">Aa</button><button type="button" class="kico" data-edit="${k}" aria-label="${esc(tx.rEdit)}">${PENCIL}</button></span></div><div class="kszr">${sizer()}</div>
      <article class="rbody">${L === 2 ? `<div class="ke khead"><span class="kd"><small>${esc(fmt(o.d, { weekday: "short" }))}</small><b class="num">${o.d.getDate()}</b></span><div class="kx"><span class="kl" dir="auto">${esc(o.where)}</span>${h1}<span class="ks">${day}</span></div></div>` : `<span class="kl"><bdi>${L === 3 ? esc(o.where) : day}</bdi></span>${h1}<p class="ks">${L === 3 ? day : `<bdi>${esc(o.where)}</bdi>`}</p>`}${body}${pics}</article>
      <div class="rnav"><button type="button" id="rPrev"${rAt >= rIds.length - 1 ? " disabled" : ""}>${fwdIc(false)}<span>${esc(tx.rEarlier)}</span></button><span class="small num" role="status" aria-label="${esc(tx.rOf(rAt + 1, rIds.length))}">${rAt + 1} / ${rIds.length}</span><button type="button" id="rNext"${rAt <= 0 ? " disabled" : ""}><span>${esc(tx.rLater)}</span>${fwdIc(true)}</button></div>`;
    d.scrollTop = 0; hydratePhotos();
  }
  $("reader").addEventListener("click", e => {
    const s = e.target.closest("[data-kseg]"); if (s) { lkSeg = s.dataset.kseg; const y = $("reader").scrollTop; renderReader(); $("reader").scrollTop = y; document.querySelector(`[data-kseg="${lkSeg}"]`).focus({ preventScroll: true }); return; }
    if (e.target.closest("#kAa")) { const on = $("reader").classList.toggle("sz"); $("kAa").setAttribute("aria-expanded", on); }
  });
