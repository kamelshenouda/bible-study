  // ---------- the personal journal ----------
  // Kamel (28 Dec 2026): a plus in the Journal for a personal entry, spoken or written in the same box as a reflection. Not Study
  // Notes: "organizing everything I have said in points and paragraphs with title in case needed". Two folders, and one view with both.
  // An entry lives in state.mine, under the moment it was begun; what it was organized into is a saved note, like a reflection's.
  const MT = {
    en: { folds: { all: "All", bible: "Bible", mine: "Personal" }, which: "Which journal", find: "Search my journal…", add: "New personal entry", name: "Personal", ph: "What's on my mind?", fresh: "New entry", empty: "What's on my mind today?", first: "Write or record",
      n: n => n === 1 ? "1 entry" : `${n} entries`, exH: "Export my journal", exMine: "My personal journal", exAll: "My journal", more2: "More for this entry", make: "Organize my words", again: "Organize my words again", askQ: "Organize my words now?", askYes: "Yes, organize them",
      copy: "Copy this entry", myRefl: "My organized words", qFew: w => `Only a few words were heard: “${w}” Should I keep them?`, changed: "I changed my words after they were organized.", shape: "Organizing my words…", recOnI: "Listening. I can open another app and come back. Tap Stop to finish.", wait: "This is taking longer than usual. It goes on by itself.", off: "I'm offline. My words are saved, and they'll be organized when I'm back online.",
      ePay: "This month's free AI credit has run out. My words are saved, so I can organize them later.", eBusy: "Many people are using this right now. My words are saved. Try again in a minute.", eLimit: "That's today's limit. My words are saved, so I can organize them tomorrow.", wPay: "This month's free AI credit has run out. My words are saved, and they'll be organized when it's back.", wLimit: "That's today's limit. My words are saved, and they'll be organized tomorrow." },
    ar: { folds: { all: "الكل", bible: "الكتاب المقدس", mine: "شخصي" }, which: "أنهي يوميات", find: "دوّر في يومياتي…", add: "يوميات شخصية جديدة", name: "شخصي", ph: "إيه اللي في بالي؟", fresh: "يوميات جديدة", empty: "إيه اللي في بالي النهارده؟", first: "أكتب أو أسجّل",
      n: n => n === 1 ? "مرة واحدة" : n === 2 ? "مرتين" : n < 11 ? `${n} مرات` : `${n} مرة`, exH: "تصدير يومياتي", exMine: "يومياتي الشخصية", exAll: "يومياتي", more2: "حاجات تانية", make: "رتّب كلامي", again: "رتّب كلامي تاني", askQ: "أرتّب كلامي دلوقتي؟", askYes: "أيوه، رتّبه",
      copy: "انسخ الكلام", myRefl: "كلامي بعد الترتيب", qFew: w => `اتسمع كلام قليل بس: «${w}» أحتفظ بيه؟`, changed: "غيّرت كلامي بعد ما اترتّب.", shape: "بنرتّب كلامي…", recOnI: "التسجيل شغال. أقدر أفتح تطبيق تاني وأرجع. دوس وقّف علشان تخلّص.", wait: "واخدة وقت أكتر من العادي. بتكمّل لوحدها.", off: "مافيش إنترنت. كلامي محفوظ، وهيترتّب لما النت يرجع.",
      ePay: "الرصيد المجاني للشهر ده خلص. كلامي محفوظ، وأقدر أرتّبه بعدين.", eBusy: "ناس كتير بتستخدمها دلوقتي. كلامي محفوظ. جرّب تاني بعد دقيقة.", eLimit: "وصلت لحد النهارده. كلامي محفوظ، وأقدر أرتّبه بكرة.", wPay: "الرصيد المجاني للشهر ده خلص. كلامي محفوظ، وهيترتّب لما يرجع.", wLimit: "وصلت لحد النهارده. كلامي محفوظ، وهيترتّب بكرة." },
  };
  const mt = () => MT[lang], vtOf = k => isMine(k) ? { ...vt(), ...mt() } : vt();
  const makeWord = k => vtOf(k)[snOf(k) ? "again" : "make"];
  const mineWhen = k => fmt(new Date(k), { hour: lang === "ar" ? "numeric" : "2-digit", minute: "2-digit" });

  // ---------- the two folders, or both together ----------
  const FOLD = "five-day-plan-fold", FOLDS = ["all", "bible", "mine"];
  let jFold = FOLDS.includes(store.get(FOLD)) ? store.get(FOLD) : "bible";
  function foldSet(f) { if (f !== jFold) { jf = "all"; jAll = false; } jFold = f; store.set(FOLD, f); }
  // Newest first. In one view a personal entry stands by its date among the reading days. The one in the writing box isn't listed.
  const journalDays = (what = jFold) => { const m = what === "bible" ? [] : mineIds().filter(k => k !== mineAt()), b = what === "mine" ? [] : jIds();
    return m.length && b.length ? [...m, ...b].sort((x, y) => F.iso(dateOf(x)) < F.iso(dateOf(y)) ? 1 : F.iso(dateOf(x)) > F.iso(dateOf(y)) ? -1 : y - x) : [...m, ...b]; };
  const countOf = ids => ids.some(isMine) ? mt().n(ids.length) : t().journalH(ids.length);
  const exTitle = ids => !ids.some(isMine) ? t().exTitle : ids.every(isMine) ? mt().exMine : mt().exAll;
  const PLUS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg>';
  function drawFolders() {
    const x = mt(), h = `<button type="button" class="jplus" data-mine-new aria-label="${esc(x.add)}" title="${esc(x.add)}">${PLUS}</button><div class="jfs" role="group" aria-label="${esc(x.which)}">${FOLDS.map(f => `<button type="button" data-fd="${f}" aria-pressed="${jFold === f}">${esc(x.folds[f])}</button>`).join("")}</div>`, e = $("jFold");
    if (e.jh !== h) e.innerHTML = e.jh = h; // left alone when nothing changed, so the focus stays
    mineBox();
  }
  const mineEmpty = () => mineAt() ? "" : `<div class="mempty"><h3>${esc(mt().empty)}</h3><button type="button" class="solid" data-mine-new>${esc(mt().first)}</button></div>`;

  // ---------- writing or recording one ----------
  const mineAt = () => [...edit.values()].find(isMine) || [...vJobs].filter(([k, j]) => isMine(k) && j.kept).map(([k]) => k)[0]; // the entry in the box
  function mineBox() { // never while someone is typing in it
    const box = $("jNew"), k = mineAt(); if (box.contains(document.activeElement) && isNote(document.activeElement)) return;
    box.innerHTML = k ? editor(k, "mineNote", `<div class="vx" id="vx" data-i="${k}">${GOOGLE_CLIENT_ID ? voiceBar(k) : `<div class="vrow">${doneBtn(k, !!rawOf(k))}</div>`}</div>`) : "";
  }
  function mineOpen(k, quiet) { // quiet: a recording that came back, so the keyboard stays away
    if ($("reader").open) $("reader").close();
    for (const j of [...edit.keys()]) if (isMine(j) && j !== k) edit.delete(j);
    edit.set(k, k); if (jFold === "bible") foldSet("mine");
    if (view !== "journal") go("journal"); else renderJournal();
    const n = $("mineNote"); if (!n) return; n.scrollIntoView({ block: "center" }); if (quiet) return;
    n.focus({ preventScroll: true }); getSelection().selectAllChildren(n); getSelection().collapseToEnd();
  }
  function mineNew() {
    if (vRec) return; // one recording at a time
    const open = mineAt(); if (open && !rawOf(open)) return mineOpen(open);
    let k = Date.now(); while ((state.mine || {})[k]) k++; mineOpen(k);
  }
  // Redraws an entry wherever it shows: the box, the list and the reader.
  function mineDraw(k) {
    if (view === "journal") renderJournal();
    const r = $("reader"); if (r.open && rIds[rAt] === k) { const y = r.scrollTop; renderReader(); r.scrollTop = y; }
  }
  // While its words are being organized an entry is open full screen, and turns into the organized one there.
  function mineRead(k) {
    if (view !== "journal") return; const r = $("reader"); if (r.open) return mineDraw(k);
    if (!look()) return openReader(k);
    rIds = lookKeys(jFold); if (!rIds.includes(k)) rIds = lookKeys("mine"); rAt = rIds.indexOf(k); r.showModal(); renderReader();
  }
  const mineBar = k => GOOGLE_CLIENT_ID ? `<div class="vx" data-i="${k}">${voiceBar(k, true)}</div>` : "";
  document.addEventListener("click", e => {
    if (e.target.closest("[data-mine-new]")) return mineNew();
    const f = e.target.closest("[data-fd]"); if (f) { foldSet(f.dataset.fd); renderJournal(); document.querySelector(`[data-fd="${jFold}"]`).focus({ preventScroll: true }); }
  });

  // ---------- the organized entry: paragraphs and points, with headings when it has several subjects ----------
  // Like every saved note, only trusted to be text. The empty lists let the reflections' code read it too.
  function mineClean(n, S, deep) {
    const parts = (Array.isArray(n.parts) ? n.parts : []).filter(Boolean).map(o => ({ h: S(o.h), items: (Array.isArray(o.items) ? o.items : []).filter(x => x && S(x.s)).map(x => ({ k: x.k === "b" ? "b" : "p", s: x.s })) })).filter(o => o.items.length);
    return { kind: "mine", src: S(n.src), making: "", ...(n.stopped === true ? { stopped: true } : {}), lang: n.lang === "ar" ? "ar" : "en", title: S(n.title), passage: "", saw: [], me: [], groups: null, verses: [], added: [], chapters: [], checked: n.checked === true, eg: n.eg === true, parts, tr: !deep && n.tr ? mineClean(n.tr, S, true) : null, study: null };
  }
  const mineSlots = n => (n.parts || []).flatMap(o => [[o, "h"], ...o.items.map(x => [x, "s"])]);
  // Points that follow each other are one list.
  const mineRuns = o => o.items.reduce((a, x) => { const l = a[a.length - 1]; if (x.k === "b" && l && l.k === "b") l.s.push(x.s); else a.push({ k: x.k, s: [x.s] }); return a; }, []);
  const mineHtml = n => `<div class="vnote mnote" ${vDir(n.lang)}>${n.parts.map(o => `<section>${o.h ? `<h4>${esc(o.h)}</h4>` : ""}${mineRuns(o).map(r => r.k === "b" ? `<ul>${r.s.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : `<p>${esc(r.s[0])}</p>`).join("")}</section>`).join("")}</div>`;
  const mineMd = n => [...(n.title ? [`### ${n.title}`, ""] : []), ...n.parts.flatMap(o => [...(o.h ? [`**${o.h}**`, ""] : []), ...mineRuns(o).flatMap(r => [...r.s.map(s => r.k === "b" ? `- ${s}` : s), ""])])];
  function mineItem(k) { // one line of the list
    const n = nOf(k), raw = F.mdPlain(noteNow(k)).trim().replace(/\s+/g, " "), title = n && n.title, body = n && n.parts.length ? n.parts[0].items[0].s : raw;
    return { k, i: k, line: title && look() !== 1 ? body : "", title: title || body.slice(0, 200) || mt().fresh, own: !title, where: jFold === "mine" ? mineWhen(k) : mt().name, d: dateOf(k) };
  }
