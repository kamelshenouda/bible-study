  // ---------- the personal journal ----------
  // Kamel (28 Dec 2026): a plus in the Journal for a personal entry, spoken or written in the same box as a reflection. Not Study
  // Notes: "organizing everything I have said in points and paragraphs with title in case needed". Two folders, and one view with both.
  // An entry lives in state.mine, under the moment it was begun; what it was organized into is a saved note, like a reflection's.
  const MT = {
    en: { folds: { all: "All", bible: "Bible", mine: "Personal" }, which: "Which journal", find: "Search my journal…", add: "New personal entry", name: "Personal", ph: "What's on my mind?", fresh: "New entry", empty: "What's on my mind today?", first: "Write or record",
      n: n => n === 1 ? "1 entry" : `${n} entries`, exH: "Export my journal", exMine: "My personal journal", exAll: "My journal", more2: "More for this entry", make: "Organize my words", again: "Organize my words again", askQ: "Organize my words now?", askYes: "Yes, organize them",
      copy: "Copy this entry", myRefl: "My organized words", qFew: w => `Only a few words were heard: “${w}” Should I keep them?`, changed: "I changed my words after they were organized.", shape: "Organizing my words…", recOnI: "Listening. I can open another app and come back. Tap Stop to finish.", wait: "This is taking longer than usual. It goes on by itself.", off: "I'm offline. My words are saved, and they'll be organized when I'm back online.",
      ePay: "This month's free AI credit has run out. My words are saved, so I can organize them later.", eBusy: "Many people are using this right now. My words are saved. Try again in a minute.", eLimit: "That's today's limit. My words are saved, so I can organize them tomorrow.", wPay: "This month's free AI credit has run out. My words are saved, and they'll be organized when it's back.", wLimit: "That's today's limit. My words are saved, and they'll be organized tomorrow.",
      toBible: "Make it a Bible reflection", toMine: "Make it personal", kDay: "Which reading is it about?", kMine: "Make this personal?", kLose: "My words stay. The Study Notes made from them are removed.", kNo: "Not now", kDone: n => `It's a reflection on Day ${n} now.`, kDoneMine: "It's in my personal journal now.", kConnect: "Connected to my personal journal", kOpen: "Open that entry", exPick: "Which journal?", soH: "And my personal journal?", soKeep: "Keep it", soDel: "Delete it too",
      phAdd: "Add a photo", phRead: "Read my photo", read: "Reading my photo…", phMax: "Up to 6 photos in one entry.", phOnly: "Photo", phNone: "No words were found in this photo. The photo stays here.", phCheck: l => `I need to check: ${l}`, phOr: (a, b) => b ? `“${a}” (or “${b}”?)` : `“${a}”`,
      ePhoto: "This photo couldn't be opened.", ePhNet: "That didn't go through. My photo is still here.", ePhPay: "This month's AI credit has run out. My photo is saved, so I can read it later.", ePhLimit: "That's today's limit. My photo is saved, so I can read it tomorrow." },
    ar: { folds: { all: "الكل", bible: "الكتاب المقدس", mine: "شخصي" }, which: "أنهي يوميات", find: "دوّر في يومياتي…", add: "يوميات شخصية جديدة", name: "شخصي", ph: "إيه اللي في بالي؟", fresh: "يوميات جديدة", empty: "إيه اللي في بالي النهارده؟", first: "أكتب أو أسجّل",
      n: n => n === 1 ? "مرة واحدة" : n === 2 ? "مرتين" : n < 11 ? `${n} مرات` : `${n} مرة`, exH: "تصدير يومياتي", exMine: "يومياتي الشخصية", exAll: "يومياتي", more2: "حاجات تانية", make: "رتّب كلامي", again: "رتّب كلامي تاني", askQ: "أرتّب كلامي دلوقتي؟", askYes: "أيوه، رتّبه",
      copy: "انسخ الكلام", myRefl: "كلامي بعد الترتيب", qFew: w => `اتسمع كلام قليل بس: «${w}» أحتفظ بيه؟`, changed: "غيّرت كلامي بعد ما اترتّب.", shape: "بنرتّب كلامي…", recOnI: "التسجيل شغال. أقدر أفتح تطبيق تاني وأرجع. دوس وقّف علشان تخلّص.", wait: "واخدة وقت أكتر من العادي. بتكمّل لوحدها.", off: "مافيش إنترنت. كلامي محفوظ، وهيترتّب لما النت يرجع.",
      ePay: "الرصيد المجاني للشهر ده خلص. كلامي محفوظ، وأقدر أرتّبه بعدين.", eBusy: "ناس كتير بتستخدمها دلوقتي. كلامي محفوظ. جرّب تاني بعد دقيقة.", eLimit: "وصلت لحد النهارده. كلامي محفوظ، وأقدر أرتّبه بكرة.", wPay: "الرصيد المجاني للشهر ده خلص. كلامي محفوظ، وهيترتّب لما يرجع.", wLimit: "وصلت لحد النهارده. كلامي محفوظ، وهيترتّب بكرة.",
      toBible: "خلّيه تأمل في الكتاب", toMine: "خلّيه شخصي", kDay: "عن أنهي قراية؟", kMine: "أخلّيه شخصي؟", kLose: "كلامي هيفضل. الـ Study Notes اللي اتعملت منه هتتمسح.", kNo: "مش دلوقتي", kDone: n => `بقى تأمل في يوم ${n}.`, kDoneMine: "بقى في يومياتي الشخصية.", kConnect: "مرتبط بيومياتي الشخصية", kOpen: "افتح اليوميات دي", exPick: "أنهي يوميات؟", soH: "ويومياتي الشخصية؟", soKeep: "أحتفظ بيها", soDel: "امسحها هي كمان",
      phAdd: "ضيف صورة", phRead: "اقرا الصورة", read: "بنقرا الصورة…", phMax: "لحد 6 صور في المرة الواحدة.", phOnly: "صورة", phNone: "مالقيناش كلام في الصورة دي. الصورة محفوظة هنا.", phCheck: l => `محتاج أراجع: ${l}`, phOr: (a, b) => b ? `«${a}» (ولا «${b}»؟)` : `«${a}»`,
      ePhoto: "الصورة دي ما اتفتحتش.", ePhNet: "ما وصلش. الصورة لسه هنا.", ePhPay: "رصيد الشهر ده خلص. الصورة محفوظة، وأقدر أقراها بعدين.", ePhLimit: "وصلت لحد النهارده. الصورة محفوظة، وأقدر أقراها بكرة." },
  };
  const mt = () => MT[lang], vtOf = k => isMine(k) ? { ...vt(), ...mt() } : vt();
  const makeWord = k => vtOf(k)[snOf(k) ? "again" : "make"];
  const mineWhen = k => fmt(new Date(k), { hour: lang === "ar" ? "numeric" : "2-digit", minute: "2-digit" });

  // ---------- the two folders, or both together ----------
  const FOLDS = ["all", "bible", "mine"];
  let jFold = "all"; // the Journal always opens on All (Kamel, 29 Dec 2026)
  function foldSet(f) { if (f !== jFold) { jf = "all"; jAll = false; } jFold = f; }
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
    hydratePhotos();
  }
  function mineOpen(k, quiet) { // quiet: a recording that came back, so the keyboard stays away
    if ($("reader").open) $("reader").close();
    for (const j of [...edit.keys()]) if (isMine(j) && j !== k) edit.delete(j);
    edit.set(k, k); if (jFold === "bible") foldSet("all");
    if (view !== "journal") go("journal"); else renderJournal();
    const n = $("mineNote"); if (!n) return; n.scrollIntoView({ block: "center" }); if (quiet) return;
    if (document.activeElement === n) n.blur(); // the cursor was left in it with the keyboard away: focusing it again would do nothing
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
    zFrom = k; if (!look()) return openReader(k);
    rIds = lookKeys(jFold); if (!rIds.includes(k)) rIds = lookKeys("mine"); rAt = rIds.indexOf(k); r.showModal(); renderReader();
  }
  const mineBar = k => GOOGLE_CLIENT_ID ? `<div class="vx" data-i="${k}">${voiceBar(k, true)}</div>` : "";
  document.addEventListener("click", e => {
    if (e.target.closest("[data-mine-new]")) return mineNew();
    const f = e.target.closest("[data-fd]"); if (f) { foldSet(f.dataset.fd); renderJournal(); document.querySelector(`[data-fd="${jFold}"]`).focus({ preventScroll: true }); }
  });

  // ---------- a photo of a written page ----------
  // Kamel (29 Dec 2026): "allow adding a photo, and read this photo … transform all its text into text". The photo stays with the
  // entry, and its words are organized by themselves as soon as they are read (Kamel, the same evening: "I had to generate the notes
  // my self"). "Edit my words" opens them line by line as on the page. pics: the photos of one go, { file, id (once it is saved), done (once it is read) }.
  function vPic(k) {
    if (needSignIn(() => {})) return; const x = document.createElement("input"); x.type = "file"; x.accept = "image/*"; x.multiple = true; x.hidden = true; x.id = "minePic"; const old = $("minePic"); if (old) old.remove();
    x.onchange = () => { const fs = [...x.files]; x.remove(); if (fs.length) vPhotos(k, fs.map(file => ({ file }))); }; document.body.append(x); x.click();
  }
  const vLook = k => vPhotos(k, phOf(k).map(id => ({ id }))); // saved, but its words never came (the page was closed)
  async function vPhotos(k, pics) {
    const room = F.PHOTO_MAX - phOf(k).length, fresh = pics.filter(p => !p.id); if (fresh.length > room) { toast(mt().phMax); pics = pics.filter(p => p.id || fresh.indexOf(p) < room); } if (!pics.length) return;
    const gen = vGen, me = { pics }, gone = () => gen !== vGen || vTakes.get(k) !== me, unsure = []; let words = false; vTakes.set(k, me); noteCommit(k); edit.set(k, k); job(k, { st: "read" });
    const sent = async f => { for (let n = 0; ; n++) try { return await f(); } catch (e) { if (gone() || n > 3 || e.say && !["eNet", "eBusy"].includes(e.say)) throw e; await vNap(pause(n)); if (gone()) throw e; } }; // a lost connection is tried again
    try {
      for (const p of pics) {
        if (!p.id) {
          const small = await shrink(p.file, 1400, 260000).catch(() => null); if (gone()) return; if (!small) throw { say: "ePhoto" };
          const { id } = await sent(() => phApi("POST", null, { data: small, mine: true })); if (gone()) { phApi("DELETE", { id }).catch(() => {}); return; }
          p.id = id; phKeep(id, small); vPatch(k, { ph: [...phOf(k), id] }); mineDraw(k);
        }
        if (p.done) continue;
        const photo = p.file ? await shrink(p.file, 2200, 2500000) : await getPhoto(p.id); if (!photo) throw { say: "ePhoto" };
        const r = await sent(() => vApi("POST", null, { photo })); if (gone()) return; p.done = true;
        if (r.text) { words = true; const old = noteOf(k).trim(), all = (old ? old + "\n\n" : "") + r.text; delete drafts[k]; vPatch(k, { note: all.slice(0, F.NOTE_MAX) }); if (all.length > F.NOTE_MAX) toast(vt().eFull); unsure.push(...r.unsure); mineDraw(k); }
      }
      vTakes.delete(k); const x = mt(), say = !words ? x.phNone : unsure.length ? x.phCheck(unsure.map(u => x.phOr(u.word, u.maybe)).join(lang === "ar" ? "، " : ", ")) : ""; job(k); if (words && vCanMake(k) && !fewWords(k)) vMake(k, true); else if (say) job(k, { idle: true, say });
    } catch (e) { if (gone()) return; const say = { ePay: "ePhPay", eLimit: "ePhLimit", ePhoto: "ePhoto", eLong: "ePhoto" }[e.say] || "ePhNet", left = pics.filter(p => !p.done); vTakes.delete(k); job(k, { err: say, pics: say === "ePhoto" ? null : left }); }
  }
  // Cancelled while reading: the photos that were just added go too.
  function phUndo(k) { const m = vTakes.get(k); if (!m || !m.pics) return; vTakes.delete(k); m.pics.filter(p => p.file && p.id && !p.done).forEach(p => { vPatch(k, { ph: phOf(k).filter(x => x !== p.id) }); phDrop(p.id); phApi("DELETE", { id: p.id }).catch(() => {}); }); }

  // ---------- the organized entry: paragraphs and points, with headings when it has several subjects ----------
  // Like every saved note, only trusted to be text. The empty lists let the reflections' code read it too.
  function mineClean(n, S, deep) {
    const parts = (Array.isArray(n.parts) ? n.parts : []).filter(Boolean).map(o => ({ h: S(o.h), items: (Array.isArray(o.items) ? o.items : []).filter(x => x && S(x.s)).map(x => ({ k: x.k === "b" ? "b" : "p", s: x.s })) })).filter(o => o.items.length);
    return { kind: "mine", src: S(n.src), making: "", ...(n.stopped === true ? { stopped: true } : {}), lang: n.lang === "ar" ? "ar" : "en", title: S(n.title), passage: "", saw: [], me: [], groups: null, verses: [], added: [], chapters: [], checked: n.checked === true, eg: n.eg === true, parts, tr: !deep && n.tr ? mineClean(n.tr, S, true) : null, study: null };
  }
  const mineSlots = n => (n.parts || []).flatMap(o => [[o, "h"], ...o.items.map(x => [x, "s"])]);
  // Points that follow each other are one list.
  const mineRuns = o => o.items.reduce((a, x) => { const l = a[a.length - 1]; if (x.k === "b" && l && l.k === "b") l.s.push(x.s); else a.push({ k: x.k, s: [x.s] }); return a; }, []);
  // On a photographed page, what I underlined is bold and what I drew a box around has one here too.
  const mineLine = s => esc(s).replace(/\[\*\*(.+?)\*\*\]/g, "<mark>$1</mark>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"), unmark = s => F.mdPlain(s.replace(/\[(\*\*.+?\*\*)\]/g, "$1"));
  const wayOf = (s, n) => { const w = dirOf(s), own = n.lang === "ar" ? "rtl" : "ltr"; return w && w !== own ? ` dir="${w}"` : ""; }; // an English line on an Arabic page reads from the left
  const mineHtml = n => `<div class="vnote mnote" ${vDir(n.lang)}>${n.parts.map(o => `<section>${o.h ? `<h4${wayOf(o.h, n)}>${esc(o.h)}</h4>` : ""}${mineRuns(o).map(r => r.k === "b" ? `<ul${wayOf(r.s.join(" "), n)}>${r.s.map(s => `<li>${mineLine(s)}</li>`).join("")}</ul>` : `<p${wayOf(r.s[0], n)}>${mineLine(r.s[0])}</p>`).join("")}</section>`).join("")}</div>`;
  const mineMd = n => [...(n.title ? [`### ${n.title}`, ""] : []), ...n.parts.flatMap(o => [...(o.h ? [`**${o.h}**`, ""] : []), ...mineRuns(o).flatMap(r => [...r.s.map(s => r.k === "b" ? `- ${s}` : s), ""])])];
  function mineItem(k) { // one line of the list
    const n = nOf(k), all = F.mdPlain(noteNow(k)).trim(), raw = all.replace(/\s+/g, " "), title = n && n.title, first = phOf(k).length && all.split("\n").find(l => /\p{L}/u.test(l)); // a photographed page: its own title, not its date
    const body = n && n.parts.length ? unmark(n.parts[0].items[0].s) : first || raw || (phOf(k).length ? mt().phOnly : "");
    return { k, i: k, line: title && look() !== 1 ? body : "", title: title || body.slice(0, 200) || mt().fresh, own: !title, where: jFold === "mine" ? mineWhen(k) : mt().name, d: dateOf(k) };
  }
