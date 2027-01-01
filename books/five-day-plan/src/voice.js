  // ---------- speak or write a reflection → tidied reflection + Study Notes (/api/five-day-plan-voice) ----------
  // The writing box keeps the raw words (typed, or written down from the recording). What is made from them is one
  // saved note per day: state.days[i].sn is its id. Open to everyone; making notes asks for sign-in first.
  const VT = {
    en: { rec: "Record", stop: "Stop", file: "Voice memo", other: "Another way to add my voice", edWords: "Edit my words", more2: "More for this reflection", make: "Make my Study Notes", again: "Make my Study Notes again", edit: "Edit", done: "Done", rm: "Remove", rm2: "Tap again to remove", add: "Add another reflection", nth: n => `Reflection ${n}`, fresh: "New reflection", openAll: "Open all", closeAll: "Close all", size: "Text size", smaller: "Smaller text", bigger: "Bigger text", copy: "Copy this reflection", copied: "Copied", cpQ: "What do I want to copy?", cpStudy: "My Study Notes", cpAll: "All of them", noCopy: "Couldn't copy", toAr: "Translate to Arabic", toEn: "Translate to English", mTr: "Translated", mOr: "Original", orig: "View original", trans: "View translation", trBusy: "Translating…", retry: "Try again", study: "Write Study Notes", cancel: "Cancel", yes: "Yes, go on", recAgain: "Record again", qShort: "That recording was very short. Should I use it?", qFew: w => `Only a few words were heard: “${w}” Should I make notes from them?`, askQ: "Make my Study Notes now?", askFew: "That’s only a few words. A full sentence gives better notes.", askYes: "Yes, make them", askEd: "They are made new, so what I changed by hand in them is replaced.", more: "Continue editing",
      recOn: "Listening. Tap Stop to finish.", recOnI: "Listening. I can open my Bible app and come back. Tap Stop to finish.", recOnH: "Listening. If I open another app, recording pauses, and goes on when I come back. Tap Stop to finish.", toSafari: "Record in Safari, where it goes on in other apps", recOnA: "Listening. This phone may turn the microphone off when I leave this page. Tap Stop to finish.",
      kBack: c => `My recording of ${c} is still here. Its words aren't written down yet.`, kCut: c => `The phone turned the microphone off. My ${c} so far is saved.`, goOn: "Continue recording", muted: "The phone paused the microphone. What I say now isn't recorded.", gap: c => `The microphone was off for ${c} while I was away. If I said something then, I need to say it again.`, prep: "Preparing my recording…", hear: "Writing down what I said…", shape: "Gathering my words into clear points. I can also close the page.", studying: "Writing my Study Notes, then checking them. A few minutes. I can close this page…",
      raw: "My own words", refl: "Reflections", myRefl: "My reflections", notes: "Study Notes", unchecked: "The second check didn't run this time, so it needs one careful read.", foot: "Study Notes open up my ideas, so not every word here is mine. Weigh them against Scripture.", changed: "I changed my words after these notes were made.", day: n => `Open Day ${n}`,
      eMic: "The microphone is blocked. Allow it in the browser settings, or write instead.", eNone: "No speech was heard in that recording.", eLong: "That recording is longer than 10 minutes. Please try a shorter one.", eRead: "This audio file couldn't be opened.", ePay: "This month's free AI credit has run out. My words are saved, so I can make the notes later.", eBusy: "Many people are making notes right now. My words are saved. Try again in a minute.", eLimit: "That's today's limit for making notes. My words are saved, so I can go on tomorrow.", eFull: "This day's box is full, so the end of the recording didn't fit.", eNet: "That didn't go through. My words are still here.", eStudy: "The Study Notes didn't come through. My reflection is saved.",
      sReady: "My reflections are ready. I can read them while my Study Notes are being written.", sWrite: "Writing my Study Notes", sTime: "A few minutes. I can also close the page.", nNew: "Ready", parts: ["Kingdom Principle", "What the passage says", "In my life", "A question to think about"],
      wait: "This is taking longer than usual. It goes on by itself, now or when I come back.", off: "I'm offline. My words are saved, and my notes go on by themselves when I'm back online.", wHear: "The connection is slow. Still trying by itself. Keep this page open…", wPay: "This month's free AI credit has run out. My words are saved, and the notes will be made by themselves when it's back.", wLimit: "That's today's limit for making notes. My words are saved, and the notes will be made by themselves tomorrow." },
    ar: { rec: "سجّل", stop: "وقّف", file: "تسجيل من عندي", other: "طريقة تانية أضيف بيها صوتي", edWords: "عدّل كلامي", more2: "حاجات تانية للتأمل ده", make: "اعمل الـ Study Notes", again: "اعمل الـ Study Notes تاني", edit: "عدّل", done: "تمام", rm: "امسح", rm2: "دوس تاني علشان تمسح", add: "ضيف تأمل تاني", nth: n => `تأمل ${n}`, fresh: "تأمل جديد", openAll: "افتح الكل", closeAll: "اقفل الكل", size: "حجم الخط", smaller: "صغّر الخط", bigger: "كبّر الخط", copy: "انسخ التأمل", copied: "اتنسخ", cpQ: "عايز أنسخ إيه؟", cpStudy: "الـ Study Notes بتاعتي", cpAll: "كله", noCopy: "ماعرفتش أنسخ", toAr: "ترجم للعربي", toEn: "ترجم للإنجليزي", mTr: "مترجم", mOr: "الأصل", orig: "شوف الأصل", trans: "شوف الترجمة", trBusy: "بنترجم…", retry: "جرّب تاني", study: "اكتب الـ Study Notes", cancel: "إلغاء", yes: "أيوه، كمّل", recAgain: "سجّل تاني", qShort: "التسجيل ده قصير أوي. أستخدمه؟", qFew: w => `اتسمع كلام قليل بس: «${w}» أعمل منه ملاحظات؟`, askQ: "أعمل الـ Study Notes دلوقتي؟", askFew: "دول كام كلمة بس. جملة كاملة هتطلّع ملاحظات أحسن.", askYes: "أيوه، اعملها", askEd: "هتتعمل من جديد، فاللي عدّلته فيها بإيدي هيتغيّر.", more: "أكمّل كتابة",
      recOn: "التسجيل شغال. دوس وقّف علشان تخلّص.", recOnI: "التسجيل شغال. أقدر أفتح تطبيق الكتاب المقدس وأرجع. دوس وقّف علشان تخلّص.", recOnH: "التسجيل شغال. لو فتحت تطبيق تاني هيقف شوية، ويكمّل لما أرجع. دوس وقّف علشان تخلّص.", toSafari: "أسجّل من Safari، هناك مش بيقف", recOnA: "التسجيل شغال. التليفون ده ممكن يقفل المايك لو سبت الصفحة. دوس وقّف علشان تخلّص.",
      kBack: c => `تسجيلي (${c}) لسه هنا، وكلامه لسه ما اتكتبش.`, kCut: c => `التليفون قفل المايك. اللي سجّلته (${c}) محفوظ.`, goOn: "كمّل التسجيل", muted: "التليفون وقّف المايك. اللي بقوله دلوقتي مش بيتسجّل.", gap: c => `المايك كان مقفول ${c} وأنا برّه الصفحة. لو قلت حاجة ساعتها، محتاج أقولها تاني.`, prep: "بنجهّز التسجيل…", hear: "بنكتب اللي قلته…", shape: "بنجمّع كلامي في نقط واضحة. وممكن أقفل الصفحة كمان.", studying: "بنكتب الـ Study Notes ونراجعها. كام دقيقة، وممكن أقفل الصفحة…",
      raw: "كلامي زي ما هو", refl: "التأملات", myRefl: "تأملاتي", notes: "Study Notes", unchecked: "المراجعة التانية ما اشتغلتش المرة دي، فمحتاج يتقرا مرة بتركيز.", foot: "الـ Study Notes بتوسّع أفكاري، فمش كل كلمة هنا كلامي. راجعها على الكتاب المقدس.", changed: "غيّرت كلامي بعد ما الملاحظات دي اتعملت.", day: n => `افتح يوم ${n}`,
      eMic: "المايك مقفول. اسمح بيه من إعدادات المتصفح، أو اكتب بدل ما تسجّل.", eNone: "مفيش كلام مسموع في التسجيل ده.", eLong: "التسجيل أطول من 10 دقايق. جرّب واحد أقصر.", eRead: "ملف الصوت ده ما اتفتحش.", ePay: "الرصيد المجاني للشهر ده خلص. كلامي محفوظ، وأقدر أعمل الملاحظات بعدين.", eBusy: "ناس كتير بتعمل ملاحظات دلوقتي. كلامي محفوظ. جرّب تاني بعد دقيقة.", eLimit: "وصلت لحد النهارده في عمل الملاحظات. كلامي محفوظ، وأقدر أكمّل بكرة.", eFull: "مربع اليوم ده اتملى، فآخر التسجيل ما دخلش.", eNet: "ما وصلش. كلامي لسه هنا.", eStudy: "الـ Study Notes ما وصلتش. تأملي محفوظ.",
      sReady: "تأملاتي جاهزة. أقدر أقراها لحد ما الـ Study Notes تتكتب.", sWrite: "بنكتب الـ Study Notes", sTime: "كام دقيقة، وممكن أقفل الصفحة كمان.", nNew: "جاهزة", parts: ["مبدأ الملكوت", "النص بيقول إيه", "تطبيقه على حياتي", "سؤال أفكر فيه"],
      wait: "واخدة وقت أكتر من العادي. بتكمّل لوحدها، دلوقتي أو لما أرجع.", off: "مافيش إنترنت. كلامي محفوظ، والملاحظات هتكمّل لوحدها لما النت يرجع.", wHear: "النت بطيء. بنجرّب تاني لوحدنا. أسيب الصفحة مفتوحة…", wPay: "الرصيد المجاني للشهر ده خلص. كلامي محفوظ، والملاحظات هتتعمل لوحدها لما يرجع.", wLimit: "وصلت لحد النهارده في عمل الملاحظات. كلامي محفوظ، والملاحظات هتتعمل لوحدها بكرة." } };
  // Labels inside the notes follow the language of the reflection, not the page's.
  const NL = { en: { sawIn: "What I saw in", saw: "What I saw", me: "For me", principle: "Kingdom Principle", apply: "In my life:", connect: n => `Connected to Day ${n}`, live: "I need God's help to live this out", question: "A question to think about", ww: "Warren Wiersbe on my points", wwPlus: "He also saw, and I didn't mention", wwView: "This is his view. Churches read it differently.", wwFoot: "A summary of his commentary, not his words. Only what stands in quotation marks is his, word for word.", wwAsk: "Add what Wiersbe says", wwBusy: "Reading Wiersbe's commentary. It can take a few minutes.", wwNo: "Wiersbe doesn't speak about what I reflected on here, so I added nothing." },
    ar: { sawIn: "اللي شفته في", saw: "اللي شفته", me: "ليا أنا", principle: "مبدأ الملكوت (Kingdom Principle)", apply: "تطبيقه على حياتي:", connect: n => `مرتبط بتأمل يوم ${n}`, live: "محتاج ربنا يساعدني أعيش الكلام ده", question: "سؤال أفكر فيه", ww: "وارن ويرزبي عن النقط بتاعتي", wwPlus: "حاجات تانية شافها وأنا ماقلتهاش", wwView: "ده رأيه هو. الكنايس بتفهمها بطرق مختلفة.", wwFoot: "ده ملخص لتفسيره، مش كلامه بالنص. اللي بين علامات التنصيص بس هو كلامه بالحرف.", wwAsk: "ضيف اللي ويرزبي قاله", wwBusy: "بنقرا تفسير ويرزبي. ممكن ياخد كام دقيقة.", wwNo: "ويرزبي مابيتكلمش عن اللي أنا اتأملت فيه هنا، فماضفتش حاجة." } };
  const VMIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  const VSTOP = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
  const vt = () => VT[lang], VMAX = 600, vnKey = id => "five-day-plan-sn-" + id;
  let vGen = 0, vRec = null; // vRec: the running recording { i, mr, t0 }. Here i is a reflection's key
  const vJobs = new Map(), vnCache = new Map(), vnTried = new Set(); // day → { st, err, mp3 }; id → note
  const snOf = k => recOf(k).sn || "";
  const strs = x => (Array.isArray(x) ? x : []).filter(s => typeof s === "string" && s);
  // A saved note is only trusted to be text: anything of another shape is dropped here.
  // Which points belong to one idea: places in the two lists, trusted only when every point is there exactly once.
  const groupsOf = (g, saw, me) => { if (!Array.isArray(g)) return null; const all = k => g.flatMap(x => x && Array.isArray(x[k]) ? x[k] : [NaN]).sort((a, b) => a - b), ok = (l, n) => l.length === n && l.every((x, i) => x === i); return ok(all("saw"), saw.length) && ok(all("me"), me.length) ? g.map(x => ({ saw: x.saw, me: x.me })) : null; };
  function wwClean(w, S) { // what Wiersbe's commentary says about my points; none: he doesn't speak of them, so nothing is shown
    if (!w || typeof w !== "object") return null; if (w.none === true) return { none: true };
    const src = o => o && typeof o === "object" ? { h: S(o.h), ref: S(o.ref), code: S(o.code), ch: o.ch | 0, en: S(o.en), ar: S(o.ar) } : null, one = o => ({ say: S(o.say), quote: S(o.quote), mean: S(o.mean), view: o.view === true, src: src(o.src) }), rows = x => (Array.isArray(x) ? x : []).filter(o => o && typeof o === "object");
    const points = rows(w.points).map(o => ({ on: F.noStop(S(o.on)), ...one(o) })).filter(o => o.on && o.say), plus = rows(w.plus).map(o => ({ word: F.noStop(S(o.word)), ...one(o) })).filter(o => o.say);
    return points.length + plus.length ? { points, plus } : { none: true };
  }
  // ed: I changed something in it by hand. kept: the words it still belongs to, though it was made from others. todo: the lines
  // (places in trSlots) of the original (o) and of the translation (t) that still have to follow what I changed in the other one.
  const edMarks = (n, deep) => { if (deep) return {}; const at = x => (Array.isArray(x) ? x : []).filter(i => Number.isInteger(i) && i >= 0), td = n.tr && n.todo ? { o: at(n.todo.o), t: at(n.todo.t) } : null; return { ...(n.ed === true ? { ed: true } : {}), ...(typeof n.kept === "string" && n.kept ? { kept: n.kept } : {}), ...(td && td.o.length + td.t.length ? { todo: td } : {}) }; };
  function vnClean(n, deep) {
    if (!n || typeof n !== "object") return null;
    const S = x => typeof x === "string" ? x : "", ver = v => v && typeof v === "object" && /^[1-3]?[A-Z]{2,3}$/.test(v.code) && Number.isInteger(v.ch) ? { code: v.code, ch: v.ch, from: v.from | 0, to: v.to | 0, en: S(v.en), ar: S(v.ar), text: S(v.text) } : null;
    if (n.kind === "mine") return mineClean(n, S, deep);
    const s = n.study && typeof n.study === "object" ? n.study : null, saw = strs(n.saw), me = strs(n.me);
    return { ...(!deep && F.cleanTags(n.tags) ? { tags: F.cleanTags(n.tags), mine: n.mine === true } : {}), src: S(n.src), making: /^[a-f0-9]{24}$/.test(n.making) ? n.making : "", ...edMarks(n, deep), ...(n.stopped === true ? { stopped: true } : {}), lang: n.lang === "ar" ? "ar" : "en", title: F.noStop(S(n.title)), passage: S(n.passage), saw, me, groups: groupsOf(n.groups, saw, me), verses: saw.map((_, k) => ver((n.verses || [])[k])), added: strs(n.added), eg: n.eg === true, chapters: strs(n.chapters), checked: n.checked === true,
      tr: !deep && n.tr ? vnClean({ ...n.tr, verses: n.verses, groups: n.groups }, true) : null, // the same note in the other language
      study: s && (S(s.principle) || s.question || [s.sections, s.live].some(l => Array.isArray(l) && l.length)) ? { lang: s.lang === "ar" ? "ar" : "en", title: F.noStop(S(s.title)), principle: S(s.principle), question: S(s.question), checked: s.checked === true, eg: s.eg === true, lv: s.lv === 1 ? 1 : 0,
        sections: (Array.isArray(s.sections) ? s.sections : []).filter(Boolean).map(o => ({ heading: F.noStop(S(o.heading)), verse: ver(o.verse), observation: S(o.observation), points: strs(o.points), apply: S(o.apply) })),
        live: (Array.isArray(s.live) ? s.live : []).filter(Boolean).map(o => ({ word: S(o.word).replace(/[\s.:،,؛]+$/, ""), text: S(o.text) })), connect: s.connect && Number.isInteger(s.connect.day) && S(s.connect.text) ? { day: s.connect.day, text: s.connect.text, ...(F.isMine(s.connect.at) ? { at: s.connect.at } : {}) } : null, ...(s.wq === 1 ? { wq: 1 } : {}), ww: wwClean(s.ww, S) } : null };
  }
  const vnAll = i => { const id = snOf(i); if (!id) return null; if (!vnCache.has(id)) { const n = vnClean(store.get(vnKey(id))); if (n) vnCache.set(id, n); } return vnCache.get(id) || null; };
  // A personal entry whose words I changed shows my words as I wrote them, until I ask to have them organized again: only a recording
  // or a photo is organized by itself (Kamel, 30 Dec 2026). The organized one is kept, and is back when the words are the same again.
  const vnOf = i => { const n = vnAll(i); return n && isMine(i) && rawOf(i) && ![n.src, n.kept].includes(vHash(rawOf(i))) ? null : n; };
  // What is on the screen follows the page's language: English page, English reflection; Arabic page, Arabic reflection.
  // trPick holds what they chose for one reflection with the globe (true: the other language), until the page's language changes or they leave the page: the Journal
  // is always in the app's language (Kamel, 30 Dec 2026: "always display the reflection cards in the language of the app"), photographed pages too.
  const trPick = new Map(), trOn = k => trPick.has(k) ? trPick.get(k) : trLang(k) !== lang, nOf = k => { const n = vnOf(k); return n && n.tr && trOn(k) ? n.tr : n; };
  const vnKeep = (id, n) => { vnCache.set(id, vnClean(n)); store.set(vnKey(id), n); };
  const vnDrop = id => { vnCache.delete(id); try { localStorage.removeItem(vnKey(id)); } catch (e) {} };
  const rawOf = i => F.mdPlain(noteOf(i)).trim();
  const vError = (status, j) => Object.assign(new Error(j.error || "HTTP " + status), { status, say: status === 402 ? "ePay" : j.error === "daily limit" ? "eLimit" : status === 429 ? "eBusy" : status === 422 ? "eNone" : status === 413 ? "eLong" : "eNet" });
  const vHash = F.wordsId;

  const vFetch = (method, q, body, sent = token) => fetch("/api/five-day-plan-voice" + (q ? "?" + new URLSearchParams(q) : ""), {
    method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined,
  }).then(async r => {
    if (r.status === 204) return null;
    if (r.ok) return r.json(); // cut off halfway: an error without a status, like any lost connection
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { signedOutHere(sent); renderSync(); }
    throw vError(r.status, j);
  });
  // Making notes can take minutes. A phone gives up on a quiet request after 60 seconds (Safari) or when the screen locks,
  // while the server carries on. So each request has a name, and when the connection is lost the page asks for its answer.
  async function vApi(method, q, body) {
    if (method !== "POST" || body.note) return vFetch(method, q, body);
    const id = jobId();
    try { return await vFetch(method, q, { ...body, job: id }); } catch (e) {
      if (e.status) throw e;
      for (let lost = 0, none = 0; ;) {
        await new Promise(r => setTimeout(r, 3000)); let j;
        try { j = (await vFetch("GET", { job: id })).job; lost = 0; } catch (x) { if (x.status || ++lost > 9) throw e; continue; }
        if (!j) { if (++none > 1) throw e; } // it never arrived
        else if (!j.running) { if (j.status === 200) return j.body; throw vError(j.status, j.body || {}); }
      }
    }
  }
  // Notes made on another device: fetched once, kept on this one.
  async function loadNotes(days) {
    const ids = days.filter(i => snOf(i) && !vnAll(i)).map(snOf).filter(id => !vnTried.has(id)); if (!ids.length || !token) return;
    ids.forEach(id => vnTried.add(id)); let got = 0;
    for (let k = 0; k < ids.length; k += 40) {
      try { const { notes } = await vApi("GET", { ids: ids.slice(k, k + 40).join(",") }); for (const id of Object.keys(notes)) { vnKeep(id, notes[id]); got++; } }
      catch (e) { ids.slice(k, k + 40).forEach(id => vnTried.delete(id)); break; }
    }
    if (got) isNote(document.activeElement) ? renderCards() : render();
  }

  // ---------- showing the notes ----------
  function verseHtml(v, ar, print) {
    const span = v.from ? v.from + (v.to > v.from ? "-" + v.to : "") : "", nums = `<bdi dir="ltr">${v.ch}${span && ":" + span}</bdi>`;
    const url = avd => `https://www.bible.com/bible/${avd ? 13 : 116}/${v.code}.${v.ch}${span && "." + span}.${avd ? "AVD" : "NLT"}`, A = (avd, cls, x) => `<a${cls} href="${esc(url(avd))}" target="_blank" rel="noopener">${x}</a>`;
    if (print) return `<p class="vref">${esc(ar ? v.ar : v.en)} ${nums}${ar && v.text ? ` «${esc(v.text)}»` : ""}</p>`;
    // Arabic opens the Van Dyke text here; English only links out, because the NLT is copyrighted.
    if (!ar || !v.text) return A(ar, ' class="vref"', `${esc(ar ? v.ar : v.en)} ${nums}`);
    return `<details class="verse"><summary class="vref">${esc(v.ar)} ${nums}</summary><p>«${esc(v.text)}» ${A(true, "", "AVD")} · ${A(false, "", "NLT")}</p></details>`;
  }
  // Which way a text reads is decided by the text itself, not by its first word or by the page's language: Arabic with
  // some English words in it is still right to left. Text without letters follows the page.
  const dirOf = s => { const n = r => (String(s).match(r) || []).length, a = n(/[\u0600-\u06ff]/g), e = n(/[a-z]/gi); return a || e ? (a * 2 >= e ? "rtl" : "ltr") : lang === "ar" ? "rtl" : "ltr"; };
  const vDir = l => `lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}"`;
  // A point's short line: my own first words, up to where the sentence pauses, never new ones. The rest of the sentence shows when it opens.
  function leadOf(s) {
    for (const m of s.matchAll(/[,،;؛:.!?؟](?=\s|$)/g)) { const a = s.slice(0, m.index); if (a.length > 60) break; if (a.length >= 14 && a.split(/\s+/).length > 2) return /[^\s\p{P}]/u.test(s.slice(m.index)) ? [a, s.slice(m.index)] : [s, ""]; }
    if (s.length <= 60) return [s, ""];
    const at = s.lastIndexOf(" ", 50); return at > 0 ? [s.slice(0, at), s.slice(at), "cut"] : [s, ""];
  }
  function reflHtml(n, print, bare, fid) {
    const ar = n.lang === "ar", L = NL[n.lang], ul = (at, items, vs) => at.length ? `<ul>${at.map(k => `<li>${esc(items[k])}${vs && vs[k] ? verseHtml(vs[k], ar, print) : ""}</li>`).join("")}</ul>` : "";
    // Each idea with what it means for me right under it. Without groups (nothing said about me, or not sorted yet): two lists.
    const mine = at => at.length ? `<div class="forme"><h4 class="me">${esc(L.me)}</h4>${ul(at, n.me)}</div>` : "", all = l => l.map((_, k) => k);
    // On the page every idea is one short line that opens, like the points of the Study Notes (Kamel, 25 Dec 2026).
    const list = n.groups || [...n.saw.map((_, k) => ({ saw: [k], me: [] })), ...(n.me.length ? [{ saw: [], me: all(n.me) }] : [])], opened = list.length === 1 || /^j/.test(fid) && !!jq.trim();
    const point = (g, c) => {
      const own = !g.saw.length, k = own ? g.me[0] : g.saw[0], [a, rest, cut] = leadOf((own ? n.me : n.saw)[k]);
      const head = `<h5${cut ? ` class="cut"` : ""}>${own ? `<span class="pme">${esc(L.me)}</span>` : ""}${esc(a)}${rest ? `<span class="more">${esc(rest)}</span>` : ""}</h5>`;
      const body = own ? ul(g.me.slice(1), n.me) : (n.verses[k] ? verseHtml(n.verses[k], ar) : "") + ul(g.saw.slice(1), n.saw, n.verses) + mine(g.me);
      return rest || body ? fold(`${fid}|i${c}`, opened, "pt idea", head, body) : `<div class="pt idea one">${head}</div>`;
    };
    const ideas = !print ? list.filter(g => g.saw.length + g.me.length).map(point).join("") : n.groups ? n.groups.map(g => `<div class="idea">${ul(g.saw, n.saw, n.verses)}${mine(g.me)}</div>`).join("") : ul(all(n.saw), n.saw, n.verses) + mine(all(n.me));
    const h4 = n.saw.length ? `<h4>${esc(n.passage ? L.sawIn + " " + n.passage : L.saw)}</h4>` : "", head = print || list.length < 2 ? h4 : `<div class="vhead">${h4}<button type="button" class="link vall" data-all="${esc(fid)}" ${vDir(lang)}>${esc(vt().openAll)}</button></div>`;
    return `<div class="vnote" ${vDir(n.lang)}>${n.title && !bare ? `<h3>${esc(n.title)}</h3>` : ""}${head}${ideas}</div>`;
  }
  // Kamel (30 Dec 2026): a section only from Warren Wiersbe's commentary, on the points I reflected on, and then what he saw that I didn't mention.
  const wwRef = (o, l) => o.src ? `${l === "ar" ? "ويرزبي" : "Wiersbe"} · ${l === "ar" ? o.src.ar : o.src.en} ${o.src.ref || o.src.ch}` : "", wwLines = w => w && !w.none ? [...w.points.map(o => [o, "on"]), ...w.plus.map(o => [o, "word"])].flatMap(([o, k]) => [[o, k], [o, "say"], [o, "mean"]]) : [];
  function wwHtml(s) {
    const L = NL[s.lang], w = s.ww, one = (o, head) => `<div class="wwi"><h6>${esc(head)}</h6><p>${esc(o.say)}</p>${o.quote ? `<blockquote><p lang="en" dir="ltr">“${esc(o.quote)}”</p>${s.lang === "ar" && o.mean ? `<p>${esc(o.mean)}</p>` : ""}</blockquote>` : ""}${o.src ? `<p class="wws"><bdi>${esc(wwRef(o, s.lang)).replace(/\d[\d:;,–—a-f -]*$/, m => `<bdi dir="ltr">${m}</bdi>`)}</bdi>${o.src.h ? ` · <bdi lang="en">${esc(o.src.h)}</bdi>` : ""}</p>` : ""}${o.view ? `<p class="wws">${esc(L.wwView)}</p>` : ""}</div>`;
    return w.points.map(o => one(o, o.on)).join("") + (w.plus.length ? `<h4 class="me">${esc(L.wwPlus)}</h4>${w.plus.map(o => one(o, o.word)).join("")}` : "") + `<p class="small vfoot">${esc(L.wwFoot)}</p>`;
  }
  function wwBar(fid, l) { // while it is made, or to ask for it: only for notes that don't have it
    const k = parseFloat(String(fid).slice(1)), n = Number.isFinite(k) && vnOf(k), L = NL[l], j = wwJobs.get(k); if (n && j === "none") return `<p class="small wwb" role="status">${esc(L.wwNo)}</p>`; if (!GOOGLE_CLIENT_ID || !n || !n.study || n.study.ww || n.src !== vHash(rawOf(k))) return "";
    if (j === "busy" || wwNeeds(k) && token) return `<p class="small vmsg wwb" role="status"><i class="vspin" aria-hidden="true"></i><span>${esc(L.wwBusy)}</span></p>`;
    return `<div class="wwb">${j ? `<p class="small bad" role="status">${esc(vt()[j])}</p>` : ""}<button type="button" class="ghost" data-ww="${k}">${PAGEIC}<span>${esc(L.wwAsk)}</span></button></div>`;
  }
  function studyHtml(s, print, fid, bare) { // bare: the card already has a title
    const ar = s.lang === "ar", L = NL[s.lang]; let c = 0;
    // On the page every point opens and closes by itself; in print they are all there.
    const pt = (h, body) => print ? `<section><h5>${h}</h5>${body}</section>` : fold(`${fid}|p${c++}`, false, "pt", `<h5>${h}</h5>`, body);
    return `<div class="vnote study" ${vDir(s.lang)}>${s.title && !bare ? `<h3>${esc(s.title)}</h3>` : ""}${s.principle ? `<div class="principle"><h4 class="me">${esc(L.principle)}</h4><p>${esc(s.principle)}</p></div>` : ""}
      ${print ? "" : `<button type="button" class="link vall" data-all="${esc(fid)}" ${vDir(lang)}>${esc(vt().openAll)}</button>`}
      ${s.sections.map((o, k) => pt(`${k + 1}. ${esc(o.heading)}`, `${o.verse ? verseHtml(o.verse, ar, print) : ""}${o.observation ? `<p>${esc(o.observation)}</p>` : ""}${o.points.length ? `<ul>${o.points.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${o.apply ? `<p><b>${esc(L.apply)}</b> ${esc(o.apply)}</p>` : ""}`)).join("")}
      ${s.ww && !s.ww.none ? pt(esc(L.ww), wwHtml(s)) : print ? "" : wwBar(fid, s.lang)}
      ${s.connect ? pt(esc(s.connect.at ? MT[s.lang].kConnect : L.connect(s.connect.day)), `<p>${esc(s.connect.text)}</p>${print ? "" : s.connect.at ? noteOf(s.connect.at).trim() ? `<button type="button" class="vref" data-gomine="${s.connect.at}" ${vDir(lang)}>${esc(mt().kOpen)}</button>` : "" : `<button type="button" class="vref" data-goday="${s.connect.day - 1}" ${vDir(lang)}>${esc(vt().day(s.connect.day))}</button>`}`) : ""}
      ${s.live.length ? pt(esc(L.live), `<ul>${s.live.map(x => `<li>${x.word ? `<b>${esc(x.word)}:</b> ` : ""}${esc(x.text)}</li>`).join("")}</ul>`) : ""}
      ${s.question ? pt(esc(L.question), `<p>${esc(s.question)}</p>`) : ""}</div>`;
  }
  // ---------- things that open and close ----------
  // What someone opened or closed is remembered until the page is left, so redrawing never moves it.
  const folds = new Map(), CHEV = '<svg class="chev" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const fold = (id, open, cls, head, body, dir) => `<details class="fold ${cls}" data-fold="${esc(id)}"${(folds.has(id) ? folds.get(id) : open) ? " open" : ""}><summary${dir ? ` dir="${dir}"` : ""}>${head}${CHEV}</summary><div class="fb">${body}</div></details>`;
  const rawHtml = k => { const s = vnOf(k) ? noteOf(k) : noteNow(k); return `<div class="rtext md" dir="${dirOf(s)}">${F.mdToHtml(s)}</div>`; };
  const reflPart = (n, fid) => `${reflHtml(n, false, true, fid + "|refl")}${n.checked ? "" : `<p class="small vfoot">${esc(vt().unchecked)}</p>`}`;
  const studyPart = (n, fid) => `${studyHtml(n.study, false, fid + "|study")}<p class="small vfoot">${esc(vt().foot + (n.study.checked ? "" : " " + vt().unchecked))}</p>`;
  // The words as they were said or typed: one closed line at the foot of the reflection made from them (Kamel, 24 Dec 2026).
  const ownWords = (k, fid) => noteOf(k).trim() ? fold(fid + "|raw", false, "vraw", `<span class="label">${esc(vt().raw)}</span>`, rawHtml(k)) : "";
  // One reflection's parts, each opening by itself: the Study Notes first, then the reflections (Kamel, 25 Dec 2026). Without notes, just the words.
  function partsHtml(k, fid, studyOpen, foot) { // foot: the translate button is at the foot of the card instead
   
    const n = nOf(k), x = vt(), raw = noteOf(k).trim(), fresh = !studyOpen && vIsNew(k), lab = h => `<span class="label">${esc(h)}</span>`; bar = foot ? "" : trBar(k); if (!n) return raw ? bar + rawHtml(k) : ""; if (n.parts) return bar + mineHtml(n) + ownWords(k, fid);
    // In a card an opened reflection is its Study Notes, straight away; the reflections are one quiet line at the end
    // that opens them in the Journal (N1, Kamel, 26 Dec 2026).
    // Notes that arrive while I read stay one marked line until I open them, so my place never moves.
    if (foot && n.study && !fresh) return `<div class="pstudy sn1" tabindex="-1">${studyHtml(n.study, false, fid + "|study", true)}${n.study.checked ? "" : `<p class="small vfoot">${esc(x.unchecked)}</p>`}</div>`
      + `<button type="button" class="rf1" data-torefl="${k}">${PENCIL}<span>${esc(x.myRefl)}</span>${fwdIc(true)}</button>`;
    return bar + (n.study ? fold(fid + "|study", !!studyOpen, "part pstudy" + (fresh ? " vnew" : ""), lab(x.notes) + (fresh ? `<span class="vtag">${esc(x.nNew)}</span>` : ""), studyPart(n, fid)) : "")
      + fold(fid + "|refl", true, "part prefl", lab(x.refl), reflPart(n, fid) + ownWords(k, fid)) + (foot ? "" : tagBar(k));
  }
  // A finished reflection as a closed note: its title, then everything inside. `at` says where it is shown: t (Today) or j (Journal).
  // Its inside is drawn only when it opens, so a long Journal stays quick.
  const ICO = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const TAGIC = ICO("M4 5v6.5l8.5 8.5 7-7L11 4.5H4.5zM8.2 8.7h.01"), DOTS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>', BIN = ICO("M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7");
  const PAGEIC = ICO("M7 3.5h7l4 4V20.5H7zM14 3.5v4h4M10 12.5h5M10 16h5");
  let dots = null; // the card whose three dots are open
  function cardBody(k, at) {
    // One quiet line: the topics, copy, and three dots with everything else (K2, Kamel, 26 Dec 2026). Copy is only in the
    // open card: on every closed one it "looked noisy".
    const x = vtOf(k), tg = tagWord(k), top = at === "r", /* the full-screen entry has the globe and the pencil on top */ t0 = (at === "t" || isMine(k)) && !vBusy(k), tr = trNow(k), item = (attr, ic, s) => `<button type="button" ${attr}="${k}">${ic}<span>${esc(s)}</span></button>`;
    const items = (t0 && vCanMake(k) && !(vJobs.get(k) || {}).err ? item("data-mk", PAGEIC, makeWord(k)) : "") + (t0 && !vBusy(k) && phLeft(k).length ? item("data-phr", PAGEIC, mt().phText) : "") + (tr.word && !top ? item("data-tr", GLOBE, tr.word) : "") + (t0 && !top ? item("data-edit", PENCIL, vnOf(k) ? x.edit : x.edWords) : "") + (t0 ? item("data-date", CALIC, mt().dateW) : "") + (tg ? item("data-tge", TAGIC, tg) : "") + (t0 ? item("data-kind", SWAP, isMine(k) ? mt().toBible : mt().toMine) : "") + (t0 ? item("data-rm", BIN, rmArm === k ? x.rm2 : x.rm) : "");
    if (top) return (tr.note.includes("bad") ? tr.note : "") + (items && `<div class="cfoot mfoot"><details class="pop cmore" data-dots="r${k}"${dots === "r" + k ? " open" : ""}><summary aria-label="${esc(x.more2)}" title="${esc(x.more2)}">${DOTS}</summary><div class="popm">${items}</div></details></div>`);
    const more = items && !(tagsOn(k) && tagEdit === k) ? `<details class="pop cmore" data-dots="${at + k}"${dots === at + k ? " open" : ""}><summary aria-label="${esc(x.more2)}" title="${esc(x.more2)}">${DOTS}</summary><div class="popm">${items}</div></details>` : "", foot = tagBar(k, true) + (tagsOn(k) && tagEdit === k ? "" : copyBtn(k, "cpy") + more);
    return (at === "t" ? vTop(k) : "") + partsHtml(k, at + k, false, true) + (foot ? `<div class="cfoot" dir="${lang === "ar" ? "rtl" : "ltr"}">${foot}</div>` : "") + tr.note;
  }
  function cardHtml(k, at) {
    const n = nOf(k), x = vtOf(k), plain = F.mdPlain(noteNow(k)).trim().replace(/\s+/g, " "), title = (n && n.title) || F.noStop(plain.slice(0, 160)) || x.fresh, id = at + k, open = folds.has(id) ? folds.get(id) : at === "j" && !!jq.trim(), dir = n ? (n.lang === "ar" ? "rtl" : "ltr") : dirOf(title);
    const head = `<span class="ch"><b class="${n && n.title ? "" : "pl"}">${esc(title)}</b><span class="small">${[at === "j" && esc(ownDate(k, true)), n && esc(n.passage || ""), n && n.study ? `<span class="${vIsNew(k) ? "vnew" : ""}">${esc(x.notes)}</span>` : ""].filter(Boolean).join(" · ")}${trMark(k)}</span></span>`;
    return `<div class="rcard" data-k="${k}" data-at="${at}">${fold(id, open, "card", head, open ? cardBody(k, at) : "", dir)}${(at === "t" || isMine(k)) && GOOGLE_CLIENT_ID ? `<div class="vx" data-i="${k}">${voiceBar(k, true)}</div>` : ""}</div>`;
  }
  // Its own date, where it stands under another one: beside the other reflections of its reading day.
  const ownDate = (k, bare) => { const d = whenOf(k); return +d === +dayWhen(dayOf(k)) ? "" : (bare ? "" : " · ") + fmtLong(d); };
  const readHtml = i => refs(i).map((k, _, a) => { const n = nOf(k); vSeen(k); // the reader shows the Study Notes open
    return `<section class="rone card lit">${n || noteNow(k).trim() ? copyBtn(k, "cpy") : ""}${ownDate(k) ? `<span class="label">${esc(ownDate(k, true))}</span>` : ""}${n && n.title ? `<h3 class="rtt" dir="${dirOf(n.title)}">${esc(n.title)}</h3>` : ""}${partsHtml(k, "r" + k, true)}${isMine(k) ? mineBar(k) : ""}${a.length > 1 ? `<div class="ctools"><button type="button" class="ghost" data-edit="${k}">${esc(vt().edit)}</button></div>` : ""}</section>`; }).join("");
  const listHtml = i => refs(i).reverse().map(k => cardHtml(k, "j")).join("");
  document.addEventListener("click", e => {
    const s = e.target.closest("[data-fold] > summary"); if (s) {
      const d = s.parentNode, b = d.querySelector(".fb"), c = d.closest(".rcard"), k = c && parseFloat(c.dataset.k), fresh = c && !d.open && vIsNew(k); /* a day's second reflection is 20.1 */
      const draw = () => { vSeen(k); c.querySelector(".card > .fb").innerHTML = cardBody(k, c.dataset.at); };
      // The marked line of new Study Notes: opening it turns the card into the notes.
      if (fresh && d.classList.contains("pstudy")) { e.preventDefault(); folds.delete(d.dataset.fold); draw(); c.querySelector(".sn1").focus({ preventScroll: true }); return; }
      folds.set(d.dataset.fold, !d.open); d.classList.toggle("op", !d.open);
      if (c && !d.open && d.classList.contains("card") && (fresh || !b.firstChild)) draw(); return; }
    const all = e.target.closest("[data-all]"); if (all) { const ps = [...all.closest(".vnote").querySelectorAll("details.pt")], open = ps.some(d => !d.open); ps.forEach(d => { d.classList.toggle("op", open); d.open = open; folds.set(d.dataset.fold, open); }); all.textContent = open ? vt().closeAll : vt().openAll; }
  });
  // ---------- the same reflection in the other language ----------
  // Every line of a note, with how to put its translation back. Bible verses are not translated: each language shows its own.
  const trSlots = (n, all) => { // all: the empty ones too, so a line has the same place in both languages
     const s = n.study; return [[n, "title"], [n, "passage"], ...n.saw.map((_, k) => [n.saw, k]), ...n.me.map((_, k) => [n.me, k]), ...mineSlots(n),
    ...(s ? [[s, "title"], [s, "principle"], [s, "question"], ...s.sections.flatMap(o => [[o, "heading"], [o, "observation"], ...o.points.map((_, k) => [o.points, k]), [o, "apply"]]), ...s.live.flatMap(o => [[o, "word"], [o, "text"]]), ...(s.connect ? [[s.connect, "text"]] : []), ...wwLines(s.ww)] : [])].filter(([o, k]) => all || o[k]); };
  // A reflection without notes keeps its translation on this device, tied to the exact words it was made from.
  const TRK = "five-day-plan-tr", trAll = () => store.get(TRK) || {}, trRaw = k => trAll()[vHash(noteOf(k))] || "", trJobs = new Map();
  const noteNow = k => !vnOf(k) && trOn(k) && trRaw(k) || noteOf(k); // the words as shown: translated when they have no notes
  const trLang = k => { const n = vnOf(k); if (n) return n.lang; return F.langOf(noteOf(k)); };
  const GLOBE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/></svg>';
  const trNow = k => { // the word that translates it (none while it runs), and what to say about it
    if (!GOOGLE_CLIENT_ID || vBusy(k)) return { word: "", note: "" };
    const x = vt(), n = vnOf(k), has = n ? n.tr : trRaw(k), on = !!has && trOn(k), j = trJobs.get(k);
    if (j === "busy") return { word: "", note: `<div class="trbar"><p class="small vmsg" role="status"><i class="vspin" aria-hidden="true"></i><span>${esc(x.trBusy)}</span></p></div>` };
    return { word: on ? x.orig : has ? x.trans : trLang(k) === "ar" ? x.toEn : x.toAr, note: j ? `<p class="small trn bad" role="status">${esc(x[j])}</p>` : "" };
  };
  // On every card: is this text the original, or a translation of it? (Kamel, 30 Dec 2026)
  const TRIC = ICO("M4 5.5h9M8.5 3.5v2M6 5.5c.8 3.4 3.2 5.9 6 7M11 5.5c-.8 3.4-3.6 6-7 7.5M12.5 20.5l4-9.5 4 9.5M13.8 17.5h5.4"), ORIC = ICO("M9.5 6.5c-3 1-4.5 3.2-4.5 6.3v4.2h5v-5H7.3M19 6.5c-3 1-4.5 3.2-4.5 6.3v4.2h5v-5h-2.7");
  const trMark = k => { const n = vnOf(k); if (!GOOGLE_CLIENT_ID || !n && !rawOf(k)) return ""; const on = n ? nOf(k) !== n : noteNow(k) !== noteOf(k), s = on ? vt().mTr : vt().mOr; return `<span class="tmk${on ? " on" : ""}" role="img" aria-label="${esc(s)}" title="${esc(s)}">${on ? TRIC : ORIC}</span>`; };
  function trBar(k) { const r = trNow(k); return r.word ? `<div class="trbar"><button type="button" class="ghost" data-tr="${k}">${GLOBE}${esc(r.word)}</button>${r.note.replace(/^<p/, "<span").replace(/p>$/, "span>")}</div>` : r.note; }
  // Redraws a reflection wherever it is open: the day, the Journal's list and the reader.
  const trShow = k => { if (view === "journal") renderJournal(); document.querySelectorAll(`.rcard[data-k="${k}"]`).forEach(e => { e.outerHTML = cardHtml(k, e.dataset.at); }); const r = $("reader"); if (r.open) { const y = r.scrollTop; renderReader(); r.scrollTop = y; } };
  // auto: made by the page itself (see trAuto), so what they chose with the globe is left alone. → the error's name, if any
  async function vTranslate(k, auto) {
    const n = vnOf(k), raw = noteOf(k), gen = vGen;
    if (n ? n.tr : trRaw(k)) { trJobs.delete(k); trPick.set(k, !trOn(k)); return trShow(k); }
    if (needSignIn(() => vTranslate(k))) return;
    const to = trLang(k) === "ar" ? "en" : "ar", copy = n && JSON.parse(JSON.stringify(n)), slots = n ? trSlots(copy) : [], src = n ? slots.map(([o, f]) => o[f]) : raw.split("\n");
    trJobs.set(k, "busy"); trShow(k);
    try {
      const { lines } = await vApi("POST", null, { translate: { lines: src, to } }); if (gen !== vGen) return;
      // Edited or remade meanwhile: this translation belongs to words that are gone.
      if (n ? vnOf(k) !== n : noteOf(k) !== raw) { trJobs.delete(k); return trShow(k); }
      if (n) {
        slots.forEach(([o, f], q) => { o[f] = lines[q]; });
        const { tr, verses, groups, ...rest } = copy; rest.lang = to; rest.added = []; rest.checked = true; rest.eg = true; if (rest.study) { rest.study.lang = to; rest.study.checked = true; rest.study.eg = true; }
        if (!await vnSave(k, { ...n, tr: rest }, gen)) return;
      } else store.set(TRK, { ...trAll(), [vHash(raw)]: lines.map((l, q) => /^-{3,}$/.test(src[q]) ? src[q] : l).join("\n") });
      if (!auto) trPick.set(k, true); trJobs.delete(k);
    } catch (e) {
      if (gen !== vGen) return; const err = ["ePay", "eLimit", "eBusy"].includes(e.say) ? e.say : "eNet";
      if (auto) { trJobs.delete(k); trShow(k); return err; } // nobody asked for it, so nobody is told: it is tried again later
      trJobs.set(k, err);
    }
    trShow(k); return trJobs.get(k);
  }
  // Reflections written in the other language are translated by themselves, one at a time, newest first, and each only once.
  // Starts after the first sync, so another device's translation is used instead of paying for a new one.
  const TRF = "five-day-plan-trf", trId = k => (vnOf(k) ? snOf(k) : vHash(noteOf(k))) + "@" + F.iso(new Date()) /* a new day, a new try */, trFails = k => (store.get(TRF) || {})[trId(k)] || 0;
  let trReady = false, trRun = false, trStop = false, trWait = null, trBusyN = 0;
  const trNeeds = k => trLang(k) !== lang && !(vnOf(k) ? vnOf(k).tr : trRaw(k)) && !(snOf(k) && !vnAll(k)) && !vBusy(k) && !trJobs.has(k) && !(k in drafts) && edit.get(dayOf(k)) !== k && /[a-z\u0600-\u06ff]/i.test(noteOf(k)) && trFails(k) < 6;
  // Arabic notes from before 29 Dec 2026 (or whose last step failed) are put into simple Egyptian once, by themselves: the
  // reflection, the Study Notes and a translation. Kamel (26 Dec 2026) still found formal lines in "My reflections".
  const egOf = n => n && (n.lang === "ar" ? n : n.tr), egId = k => "eg-" + snOf(k), egNeeds = k => { const a = egOf(vnOf(k)); return !!(a && (!a.eg || a.study && !a.study.eg)) && !vBusy(k) && !trJobs.has(k) && !(k in drafts) && edit.get(dayOf(k)) !== k && ((store.get(TRF) || {})[egId(k)] || 0) < 2; };
  let egStop = false;
  async function vEgyptian(k) {
    const n = vnOf(k), gen = vGen, copy = JSON.parse(JSON.stringify(n)), a = egOf(copy);
    const slots = trSlots(a).filter(([o, f]) => f !== "passage" && (a.parts || o === a || o === a.saw || o === a.me ? !a.eg : !a.study.eg));
    try {
      const { lines } = await vApi("POST", null, { egyptian: { lines: slots.map(([o, f]) => o[f]) } }); if (gen !== vGen || vnOf(k) !== n) return;
      slots.forEach(([o, f], q) => { o[f] = lines[q]; }); a.eg = true; if (a.study) a.study.eg = true;
      if (await vnSave(k, copy, gen)) trShow(k);
    } catch (e) { return e.say || "eNet"; }
  }
  // "I need God's help to live this out" from before it covered everything I said is made once more, from the same words.
  const lvId = k => "lv-" + snOf(k), lvNeeds = k => { const n = vnOf(k); return !!(n && n.study && !n.study.lv && n.src === vHash(rawOf(k))) && !vBusy(k) && !trJobs.has(k) && !(k in drafts) && edit.get(dayOf(k)) !== k && ((store.get(TRF) || {})[lvId(k)] || 0) < 2; };
  async function vLive(k) {
    const n = vnOf(k), gen = vGen, flat = l => l.flatMap(o => [o.word, o.text]);
    try {
      const { live } = await vApi("POST", null, { live: { transcript: rawOf(k), saw: n.saw, me: n.me } }); if (gen !== vGen || vnOf(k) !== n) return;
      let tr = n.tr;
      if (tr && tr.study) { const { lines } = await vApi("POST", null, { translate: { lines: flat(live), to: tr.lang } }); if (gen !== vGen || vnOf(k) !== n) return; tr = { ...tr, study: { ...tr.study, live: live.map((_, q) => ({ word: lines[2 * q], text: lines[2 * q + 1] })) } }; }
      if (await vnSave(k, { ...n, study: { ...n.study, live, lv: 1 }, tr }, gen)) trShow(k);
    } catch (e) { return e.say || "eNet"; }
  }
  // Wiersbe on my points: by itself for new notes (wq), after them so they never wait for it; older ones have a button, because
  // the free credit is shared. It is made from my own notes and put into the translation too.
  const wwJobs = new Map(), wwId = k => "ww-" + snOf(k), wwFree = k => !vBusy(k) && !trJobs.has(k) && !(k in drafts) && edit.get(dayOf(k)) !== k;
  const wwNeeds = k => { const n = vnOf(k); return !!(n && n.study && n.study.wq && !n.study.ww && n.src === vHash(rawOf(k))) && !wwJobs.has(k) && wwFree(k) && !egStop && ((store.get(TRF) || {})[wwId(k)] || 0) < 2; };
  async function vWiersbe(k, asked) {
    const n = vnOf(k), gen = vGen; if (!n || !n.study || n.study.ww || wwJobs.get(k) === "busy") return; if (needSignIn(() => vWiersbe(k, asked))) return;
    const s = n.study, at = s.sections.map(o => o.verse).filter(Boolean).map(v => `${v.code} ${v.ch}`), often = [...new Set(at)].sort((a, b) => at.filter(x => x === b).length - at.filter(x => x === a).length);
    wwJobs.set(k, "busy"); trShow(k);
    try {
      const { wiersbe } = await vApi("POST", null, { wiersbe: { points: s.sections.map(o => o.heading), saw: n.saw, me: n.me, chapters: [...new Set([...often, ...n.chapters])], lang: s.lang } }); if (gen !== vGen) return;
      if (vnOf(k) !== n) { wwJobs.delete(k); return trShow(k); } // changed meanwhile: asked again for the new notes
      const ww = wiersbe && wiersbe.points.length ? { points: wiersbe.points, plus: wiersbe.plus } : { none: true }; let eg = true, tr = n.tr;
      if (s.lang === "ar" && !ww.none) { // in simple Egyptian, like every Arabic line; my own headings already are
        const at3 = wwLines(ww).filter(([o, f]) => f !== "on" && o[f]); await vApi("POST", null, { egyptian: { lines: at3.map(([o, f]) => o[f]) } }).then(({ lines }) => at3.forEach(([o, f], q) => { o[f] = lines[q]; }), () => { eg = false; });
        if (gen !== vGen) return; if (vnOf(k) !== n) { wwJobs.delete(k); return trShow(k); }
      }
      if (tr && tr.study) { const copy = JSON.parse(JSON.stringify(ww)), at2 = wwLines(copy).filter(([o, f]) => o[f]); if (at2.length) { const { lines } = await vApi("POST", null, { translate: { lines: at2.map(([o, f]) => o[f]), to: tr.lang } }); if (gen !== vGen) return; if (vnOf(k) !== n) { wwJobs.delete(k); return trShow(k); } at2.forEach(([o, f], q) => { o[f] = lines[q]; }); } tr = { ...tr, study: { ...tr.study, ww: copy } }; }
      const ok = await vnSave(k, { ...n, study: { ...s, ww, ...(eg ? {} : { eg: false }) }, tr }, gen); if (ok && ww.none && asked) wwJobs.set(k, "none"); else wwJobs.delete(k); if (ok) trShow(k); // whoever pressed the button is told, once
    } catch (e) { if (gen !== vGen) return; const err = e.say || "eNet"; wwJobs.set(k, err); trShow(k); return err; }
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-ww]"); if (b) vWiersbe(+b.dataset.ww, true); });
  // A reflection from before its points were sorted into ideas gets that once too, with a clear title. No point changes a word.
  const grId = k => "gr-" + snOf(k), grNeeds = k => { const n = vnOf(k); return !!(n && !n.groups && n.saw.length + n.me.length) && !vBusy(k) && !trJobs.has(k) && !(k in drafts) && edit.get(dayOf(k)) !== k && ((store.get(TRF) || {})[grId(k)] || 0) < 2; };
  async function vGroup(k) {
    const n = vnOf(k), gen = vGen;
    try {
      const { title, groups } = await vApi("POST", null, { group: { saw: n.saw, me: n.me, title: n.title } }); if (gen !== vGen || vnOf(k) !== n) return;
      if (!groupsOf(groups, n.saw, n.me)) return "eNet";
      let tr = n.tr; // a new title is new in the translation too
      if (tr && title !== n.title) { const { lines } = await vApi("POST", null, { translate: { lines: [title], to: tr.lang } }); if (gen !== vGen || vnOf(k) !== n) return; tr = { ...tr, title: lines[0] }; }
      if (await vnSave(k, { ...n, title, groups, tr }, gen)) trShow(k);
    } catch (e) { return e.say || "eNet"; }
  }
  const trSoon = (ms = 500) => { if (!trReady || trRun || trStop) return; clearTimeout(trWait); trWait = setTimeout(trAuto, ms); };
  async function trAuto() {
    if (trRun || trStop || !token) return; trRun = true; let wait = 0;
    while (token) {
      // Only 5 requests a minute are free: what someone is waiting for goes first.
      if ([...vJobs.values()].some(j => !j.err && !j.idle)) { wait = 5000; break; }
      const k = allRefs().filter(trNeeds).sort((a, b) => trFails(a) - trFails(b) || b - a)[0];
      if (k === undefined) {
        const g = egStop ? undefined : allRefs().filter(q => edNeeds(q) || grNeeds(q) || egNeeds(q) || lvNeeds(q) || tgNeeds(q) || wwNeeds(q)).sort((a, b) => b - a)[0]; if (g === undefined) break;
        const [idOf, make] = edNeeds(g) ? [edId, vFollow] : grNeeds(g) ? [grId, vGroup] : egNeeds(g) ? [egId, vEgyptian] : lvNeeds(g) ? [lvId, vLive] : tgNeeds(g) ? [tgId, vTag] : [wwId, vWiersbe], id = idOf(g), err = await make(g);
        if (make === vWiersbe && err === "eBusy") wwJobs.delete(g); // the free minute is full: it goes on by itself
        if (err === "eBusy" && trBusyN++ < 5) { wait = 60000; break; }
        if (err === "ePay" || err === "eLimit" || err === "eBusy") { egStop = true; break; }
        if (err) store.set(TRF, { ...store.get(TRF), [id]: ((store.get(TRF) || {})[id] || 0) + 1 });
        continue;
      }
      const id = trId(k), err = await vTranslate(k, true);
      if (err === "eBusy") { wait = Math.min(++trBusyN, 10) * 60000; break; }
      if (err === "ePay" || err === "eLimit") { trStop = true; break; } // the globe still works by hand
      if (err) { store.set(TRF, { ...store.get(TRF), [id]: ((store.get(TRF) || {})[id] || 0) + 1 }); wait = 60000; break; }
    }
    trRun = false; if (wait) trSoon(wait);
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-tr]"); if (b) vTranslate(+b.dataset.tr); });
  // Text size for everything written: the box, the notes, the Journal and the reader. Kept on this device.
  // -2 and -1 came later (Kamel, 26 Dec 2026), so a size saved before keeps its meaning.
  const SIZES = { "-2": .6, "-1": .67, 0: .75, 1: .87, 2: 1, 3: 1.15, 4: 1.3, 5: 1.5 }; let sz = store.get("five-day-plan-size"); if (!(sz in SIZES)) sz = 2;
  const sizer = () => { const x = vt(), b = (d, c, l) => `<button type="button" data-sz="${d}" class="${c}" aria-label="${esc(l)}" title="${esc(l)}"${sz + d in SIZES ? "" : " disabled"}>A</button>`; return `<span class="rsz" role="group" aria-label="${esc(x.size)}" dir="ltr">${b(-1, "s", x.smaller)}${b(1, "b", x.bigger)}</span>`; };
  const sizeSet = () => document.documentElement.style.setProperty("--rs", SIZES[sz]); sizeSet();
  document.addEventListener("click", e => { const b = e.target.closest("[data-sz]"); if (!b || !(sz + +b.dataset.sz in SIZES)) return; sz += +b.dataset.sz; store.set("five-day-plan-size", sz); sizeSet(); document.querySelectorAll("[data-sz]").forEach(q => { q.disabled = !(sz + +q.dataset.sz in SIZES); }); });
  const vnText = i => { const n = vnOf(i); return n ? words1(n) + (n.tr ? " " + words1(n.tr) : "") + " " + tagsOf(i).map(tagName).join(" ") : ""; };
  const words1 = n => { const s = n.study; return [n.title, n.passage, ...n.saw, ...n.me, ...mineSlots(n).map(([o, k]) => o[k]), ...(s ? [s.title, s.principle, s.question, ...s.sections.flatMap(o => [o.heading, o.observation, ...o.points, o.apply]), ...s.live.map(o => o.word + " " + o.text), ...wwLines(s.ww).map(([o, k]) => o[k])] : [])].join(" "); };
  // Export: the same three parts, as Markdown or for the printed booklet.
  function vnMd(i, n = vnOf(i)) {
    if (!n) return []; if (n.parts) return mineMd(n); const L = NL[n.lang], s = n.study, out = [], ref = (v, ar) => v ? ` (${ar ? v.ar : v.en} ${v.ch}${v.from ? ":" + v.from + (v.to > v.from ? "-" + v.to : "") : ""})` : "";
    out.push(`### ${n.title || vt().refl}`, "", `**${n.passage ? L.sawIn + " " + n.passage : L.saw}**`, "");
    for (const g of n.groups || [{ saw: n.saw.map((_, k) => k), me: n.me.map((_, k) => k) }]) {
      if (g.saw.length) out.push(...g.saw.map(k => "- " + n.saw[k] + ref(n.verses[k], n.lang === "ar")), "");
      if (g.me.length) out.push(`**${L.me}**`, "", ...g.me.map(k => "- " + n.me[k]), "");
    }
    if (s) { const M = NL[s.lang], ar = s.lang === "ar"; out.push(`### Study Notes: ${s.title}`, "", `**${M.principle}**`, "", s.principle, "");
      s.sections.forEach((o, k) => out.push(`**${k + 1}. ${o.heading}**${ref(o.verse, ar)}`, "", ...(o.observation ? [o.observation, ""] : []), ...o.points.map(x => "- " + x), "", ...(o.apply ? [`**${M.apply}** ${o.apply}`, ""] : [])));
      if (s.ww && !s.ww.none) { const one = (o, h) => out.push(`**${h}**`, "", o.say, "", ...(o.quote ? [`“${o.quote}”${ar && o.mean ? " " + o.mean : ""}`, ""] : []), ...(o.src ? [wwRef(o, s.lang) + (o.view ? ". " + M.wwView : ""), ""] : []));
        out.push(`### ${M.ww}`, ""); s.ww.points.forEach(o => one(o, o.on)); if (s.ww.plus.length) { out.push(`### ${M.wwPlus}`, ""); s.ww.plus.forEach(o => one(o, o.word)); } out.push(M.wwFoot, ""); }
      if (s.connect) out.push(`**${s.connect.at ? MT[s.lang].kConnect : M.connect(s.connect.day)}**`, "", s.connect.text, "");
      if (s.live.length) out.push(`**${M.live}**`, "", ...s.live.map(x => `- ${x.word ? `**${x.word}:** ` : ""}${x.text}`), "");
      if (s.question) out.push(`**${M.question}**`, "", s.question, ""); }
    return out;
  }
  // The copy icon asks what to copy (Kamel, 27 Dec 2026): my Study Notes, my reflections, my own words, or all. Plain text, as it is shown.
  const copyParts = k => { const n = nOf(k); return [n && n.study && "study", n && "refl", F.mdPlain(noteNow(k)).trim() && "raw"].filter(Boolean); };
  function copyText(k, what) {
    const n = nOf(k), x = vt(), own = F.mdPlain(noteNow(k)).trim(); if (!n || what === "raw") return own;
    const refl = vnMd(k, { ...n, study: null }), study = n.study ? vnMd(k, n).slice(refl.length) : [];
    if (what === "all") return [plainMd(study), plainMd(n.parts ? refl : [`### ${x.myRefl}: ${n.title || ""}`.replace(/: $/, ""), ...refl.slice(1)]), own && x.raw + "\n\n" + own].filter(Boolean).join("\n\n\n");
    return plainMd(what === "study" ? study : refl);
  }
  function plainMd(l) {
    return bare(l.join("\n")).replace(/^### /gm, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/^- /gm, "• ").replace(/^(?!• )(.+)\n{2,}(?=• )/gm, "$1\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  const ic = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const COPY = ic('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9"/>'), TICK = ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
  const copyBtn = (k, cls, dir) => `<button type="button" class="${cls}"${dir ? ` dir="${dir}"` : ""} data-copy="${k}" aria-label="${esc(vtOf(k).copy)}" title="${esc(vtOf(k).copy)}">${COPY}</button>`;
  let copyFrom = null; // the icon that asked
  function copyAsk(b) {
    const k = +b.dataset.copy, l = copyParts(k), x = vtOf(k); if (l.length < 2) return copyIt(b, l[0]);
    const d = $("askSheet"), name = { study: x.cpStudy, refl: x.myRefl, raw: x.raw, all: x.cpAll }; copyFrom = b;
    d.innerHTML = `<h3 id="askH">${esc(x.cpQ)}</h3><div class="cpw">${[...l, "all"].map(w => `<button type="button" class="cpb ${w}" data-cp="${w}">${esc(name[w])}</button>`).join("")}</div>`; if (!d.open) d.showModal(); d.focus();
  }
  document.addEventListener("click", e => { const c = e.target.closest("[data-cp]"); if (!c || !copyFrom) return; const b = copyFrom; copyFrom = null; $("askSheet").close(); copyIt(b, c.dataset.cp); });
  async function copyIt(b, what) {
    const s = copyText(+b.dataset.copy, what); let ok = true;
    try { await navigator.clipboard.writeText(s); } catch { // an older browser: copy from a hidden box
      const a = document.createElement("textarea"); a.value = s; a.style.cssText = "position:fixed;top:0;opacity:0"; (b.closest("dialog") || document.body).append(a); a.select(); ok = document.execCommand("copy"); a.remove(); }
    if (b.closest(".popm") || !b.isConnected) return toast(ok ? vt().copied : vt().noCopy); // from a card's three dots
    b.classList.toggle("ok", ok); b.innerHTML = (ok ? TICK : COPY) + `<span role="status">${esc(ok ? vt().copied : vt().noCopy)}</span>`; clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("ok"); b.innerHTML = COPY; }, 1800);
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-copy]"); if (b) copyAsk(b); });
  const vnPrint = i => { const n = vnOf(i); return n && n.parts ? (n.title ? `<h3>${esc(n.title)}</h3>` : "") + mineHtml(n) : n ? reflHtml(n, true) + (n.study ? `<p class="r sn">STUDY NOTES</p>` + studyHtml(n.study, true) : "") : ""; };
  const VPRINT = ".vnote h3{font-size:18px;margin:14px 0 6px}.vnote h4{font-size:13px;margin:10px 0 2px;color:#666}.vnote h5{font-size:15px;margin:14px 0 2px}.vnote p{margin:4px 0}.vnote ul{margin:4px 0;padding-inline-start:22px}.vref{color:#0978be;font-size:13px}.principle{border-inline-start:3px solid #2EA8F5;padding-inline-start:12px;margin:8px 0}.sn{margin-top:18px}.idea+.idea{margin-top:12px;padding-top:10px;border-top:1px solid #ddd}.forme{border-inline-start:2px solid #2EA8F5;padding-inline-start:12px;margin:6px 0}";

  // ---------- while the notes are being made ----------
  // Kamel (24 Dec 2026) asked for something beautiful and useful to look at, and picked "V3, Written page": the parts of
  // the Study Notes are written one after the other; as soon as his reflection is made it opens, to read meanwhile.
  // It shows which step is running, never a made-up percentage. A redraw goes on where it was (--t: seconds since it began).
  const vSince = new Map();
  // Study Notes that came and were not opened yet: their section is highlighted until I open it (Kamel, 25 Dec 2026), also after a reload.
  const FRESH = "five-day-plan-fresh", vNew = new Set(store.get(FRESH) || []), vNewSave = () => store.set(FRESH, [...vNew]);
  const vIsNew = k => vNew.has(k) && !!(vnOf(k) || {}).study;
  function vSeen(k) { if (!vNew.delete(k)) return; vNewSave(); document.querySelectorAll(`.rcard[data-k="${k}"] .vnew`).forEach(e => e.classList.remove("vnew")); document.querySelectorAll(`.rcard[data-k="${k}"] .vtag`).forEach(e => e.remove()); }
  const vPage = (ms, n) => `<div class="vpage" style="--t:-${ms / 1000}s" aria-hidden="true">${(n < 0 ? Array(-n).fill("") : n ? vt().parts.slice(0, n) : [""]).map((h, k) => `<div style="--i:${k}">${h ? `<span>${esc(h)}</span>` : ""}<u></u>${n === 2 ? "" : `<u style="width:${84 - k * 9}%"></u>`}</div>`).join("")}</div>`;
  const vMaking = i => { const j = vJobs.get(i), p = pend()[i]; return j && !j.err && !j.idle && p ? p.study || p.noted ? "study" : "shape" : ""; };
  // What is going on is said first, and the lines being written stand under it (Kamel, 30 Dec 2026).
  function vWait(i, card) {
    const x = vtOf(i), j = vJobs.get(i), st = card ? vMaking(i) : j && ["prep", "hear", "wHear", "look", "read"].includes(j.st) ? "hear" : "";
    if (!st) { vSince.delete(i); return ""; }
    if ((vSince.get(i) || {}).st !== st) vSince.set(i, { st, t: Date.now() });
    const ms = Date.now() - vSince.get(i).t, line = t => `<p class="vtop" role="status"><i aria-hidden="true"></i><span>${esc(t)}</span></p>`;
    if (isMine(i) && st === "shape") return line(x[j.st]) + vPage(ms, -3) + vNo(i);
    return st === "study" ? `<div class="vwrite"><b>${esc(x.sWrite)}</b><p class="small" role="status">${esc(j.st === "wait" ? x.wait : x.sTime)}</p>${vPage(ms, 2)}</div>${vNo(i)}` : line(x[j.st]) + vPage(ms, st === "shape" ? 4 : 0) + vNo(i);
  }
  // Above the reflection in the open card: what I can do meanwhile.
  const vTop = k => vMaking(k) === "study" ? `<p class="vtop"><i aria-hidden="true"></i><span>${esc(vt().sReady)}</span></p>` : "";

  // ---------- the controls under the writing box ----------
  const vBusy = k => { const j = vJobs.get(k); return !!(j && !j.err && !j.idle) || !!(vRec && vRec.i === k) || !!(ed && ed.k === k); }; // in the editor: nothing else touches it
  const vNo = i => `<div class="vrow vno"><button type="button" class="ghost vbtn" data-a="vCancel" data-i="${i}">${esc(vt().cancel)}</button></div>`;
  // In the writing box: record, and Done. Under a finished card: only what is running or still to do.
  function voiceBar(i, card) {
    const wait = vWait(i, card); if (wait) return wait;
    const x = vtOf(i), j = vJobs.get(i), on = vRec && vRec.i === i, idle = !!(j && j.idle), busy = !!(j && !j.err && !idle), n = vnOf(i), raw = rawOf(i), stale = !!(n && raw && ![n.src, n.kept].includes(vHash(raw)));
    const msg = on ? vSay(x) : j ? j.say || x[j.err || j.st] : stale && card ? x.changed : "";
    const b = (id, cls, inner, dis, say) => `<button type="button" class="${cls} vbtn" data-a="${id}" data-i="${i}"${say ? ` aria-label="${esc(say)}" title="${esc(say)}"` : ""}${dis ? " disabled" : ""}>${inner}</button>`;
    // A recording made by mistake: nothing goes on before I say so.
    if (j && j.ask && !on) return `<p class="vask" role="status" dir="${lang === "ar" ? "rtl" : "ltr"}">${esc(j.ask.words === undefined ? x.qShort : x.qFew(j.ask.words))}</p><div class="vrow">${b("vYes", "solid", esc(x.yes))}${b("vAgain", "ghost", esc(x.recAgain))}${b("vCancel", "ghost", esc(x.cancel))}</div>`;
    // A recording that stopped without me: what was said is safe, and I can go on or use it.
    if (j && j.kept && !on) return `<p class="vask" role="status" dir="${lang === "ar" ? "rtl" : "ltr"}">${esc((j.why === "back" ? x.kBack : x.kCut)(vClock(j.kept.secs)))}</p>${j.mic ? `<p class="small vmsg bad"><span>${esc(x.eMic)}</span></p>` : ""}<div class="vrow">${j.kept.secs < VMAX - 5 ? b("vGoOn", "solid", esc(x.goOn), !!vRec) : ""}${b("vUse", "ghost", esc(x.make))}${b("vCancel", "ghost", esc(x.cancel))}</div>`;
    const act = idle && card ? b("vCancel", "ghost", esc(x.cancel)) : on || busy || idle ? "" : j && j.err && (j.mp3 || j.pics || raw) && j.err !== "eMic" ? b("vRetry", "solid", esc(x.retry)) : !card ? "" : !stale && n && !n.study && !n.parts ? b("vStudy", "solid", esc(x.study)) : "";
    if (card && !act && !msg) return "";
    const row = busy ? "" : card ? act : (on ? b("vCancel", "ghost", esc(x.cancel)) + b("vStop", "solid vrec", `${VSTOP}<span>${esc(x.stop)}</span><span class="num" id="vTime" dir="ltr">${on ? vMin(vRec.secs()) : ""}</span>`) : (isMine(i) ? b("vPic", "ghost ic", ICO("M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z"), !!vRec || phOf(i).length >= F.PHOTO_MAX, x.phAdd) : "") + recBtn(i, "ghost", cls => b("vMic", cls + " ic", VMIC, !!vRec, x.rec))) + act + (on ? "" : doneBtn(i, raw && !act));
    return `${on && !card && vRec.wave ? `<canvas class="vwave" id="vWave" aria-hidden="true"></canvas>` : ""}${row ? `<div class="vrow">${row}</div>` : ""}
      <p class="small vmsg${j && j.err ? " bad" : ""}" role="status">${busy ? '<i class="vspin" aria-hidden="true"></i>' : ""}<span>${esc(msg)}</span></p>${on && toSaf() ? `<a class="vsaf" data-safari href="${esc(vSafari(i))}">${esc(x.toSafari)}</a>` : ""}`;
  }
  // Record, with a small arrow inside the same button for the second way: a voice memo I already have.
  // Voice memo is hidden until Kamel asks for it again (26 Dec 2026): make memoOn true, and the arrow is back.
  const memoOn = !!store.get("five-day-plan-voice-memo");
  const recBtn = (i, cls, mic) => !memoOn ? mic(cls) : `<span class="${cls} vsplit">${mic("")}<details class="pop"><summary aria-label="${esc(vt().other)}" title="${esc(vt().other)}">${CHEV}</summary><div class="popm"><label class="vfile">${WAVE}<span>${esc(vt().file)}</span><input type="file" id="vFile" data-i="${i}" accept="audio/*,.m4a,.mp3,.wav"></label></div></details></span>`;
  const WAVE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 10.5v3M8 7.5v9M12 4.5v15M16 8.5v7M20 10.5v3"/></svg>';
  // A card can be redrawn while its three dots are open (a translation arrives): they stay open, until something is chosen.
  document.addEventListener("toggle", e => { const d = e.target.dataset && e.target.dataset.dots; if (d) dots = e.target.open ? d : dots === d ? null : dots; }, true);
  document.addEventListener("click", e => { const d = e.target.closest(".popm button:not([data-rm])"); if (d) { dots = null; d.closest(".pop").open = false; } }, true);
  // A small menu closes with a tap anywhere else, or Escape.
  document.addEventListener("click", e => document.querySelectorAll(".pop[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; }));
  document.addEventListener("keydown", e => { const d = e.key === "Escape" && document.querySelector(".pop[open]"); if (d) { e.preventDefault(); d.open = false; d.querySelector("summary").focus(); } });
  // One step at a time (Kamel, 26 Dec 2026: Done beside "Make my notes" was confusing): Done keeps my words, then asks about the Study Notes.
  const doneBtn = (k, main) => look() || isMine(k) || rawOf(k) || refs(dayOf(k)).some(q => q !== k) ? `<button type="button" class="${main ? "solid" : "ghost"} vbtn ic" data-a="vDone" data-i="${k}" aria-label="${esc(vt().done)}" title="${esc(vt().done)}">${ICO("M5 12.5l4.5 4.5L19 7.5")}</button>` : "";
  const voiceHtml = i => `<div class="vx" id="vx" data-i="${i}">${GOOGLE_CLIENT_ID ? voiceBar(i) : `<div class="vrow">${doneBtn(i, !!rawOf(i))}</div>`}</div>`;

  // ---------- the day's reflections: finished ones as closed notes, one at a time in the writing box ----------
  let rmArm = null, rmT = 0;
  const editKey = i => { if (edit.has(i)) return edit.get(i); const kp = [...vJobs].find(([k, j]) => j.kept && dayOf(k) === i); if (kp) return kp[0]; const r = refs(i); return r.some(k => noteOf(k).trim() || snOf(k)) ? null : r.length ? r[0] : i; };
  function reflList(i) {
    const ek = editKey(i), ks = refs(i); if (ek !== null && !ks.includes(ek)) ks.push(ek);
    return ks.sort((a, b) => a - b).map(k => k === ek ? editor(k, "todayNote", voiceHtml(k)) : cardHtml(k, "t")).join("")
      + (ek === null && ks.length < F.REFL_MAX ? `<button type="button" class="ghost radd" id="addRefl" data-i="${i}">+ ${esc(vt().add)}</button>` : "");
  }
  // Redraws only the closed notes, so a box someone is typing in is never touched.
  function renderCards() { document.querySelectorAll("#refl .rcard").forEach(e => { e.outerHTML = cardHtml(+e.dataset.k, "t"); }); }
  // Runs on every key typed: touches the page only when the buttons really change.
  const vHere = id => document.querySelector(`.view:not([hidden]) #${id}`); // Today and the Journal can each have a writing box
  function renderVoiceBar() { const e = vHere("vx"); if (!e || !GOOGLE_CLIENT_ID) return; const h = voiceBar(+e.dataset.i); if (e.vh !== h) e.innerHTML = e.vh = h; }
  function renderVoice() { renderVoiceBar(); renderCards(); }
  const redrawDay = i => { if (isMine(i)) return mineDraw(i); if (shownDay() !== i) return; isNote(document.activeElement) ? renderCards() : held() ? whenLifted(() => redrawDay(i)) : renderToday(); };
  const job = (i, j) => { if (j) vJobs.set(i, j); else vJobs.delete(i); redrawDay(dayOf(i)); renderVoice(); };
  const shownDay = () => { const e = $("refl"); return view === "today" && e ? +e.dataset.day : -1; };
  function openEdit(k) {
    if (isMine(k)) return mineOpen(k);
    const i = dayOf(k), r = $("reader"); if (r.open) r.close();
    edit.set(i, k); if (view !== "today" || shownDay() !== i) { selDay = i === Math.min(pos().idx, DAYS - 1) ? null : i; stripMove = "center"; for (const j of edit.keys()) if (j !== i) edit.delete(j); go("today"); }
    renderToday(); const n = $("todayNote"); if (n) { n.scrollIntoView({ block: "center" }); n.focus({ preventScroll: true }); }
  }
  // The check mark keeps my words, then asks by itself: make the Study Notes now, or continue editing (Kamel, 26 Dec 2026,
  // instead of a button waiting under the card). Closing the question is fine too: the card's three dots can still make them.
  // The close icon while writing on a phone (Kamel, 26 Dec 2026): my words are kept, and nothing is asked.
  const redrawBox = k => isMine(k) ? mineDraw(k) : renderToday();
  const vHeard = k => { if ((vJobs.get(k) || {}).say) vJobs.delete(k); }; // what was said after reading a photo is over once the box closes
  function vShut(k) { vHeard(k); edit.delete(dayOf(k)); redrawBox(k); }
  const vCanMake = k => { const raw = rawOf(k), j = vJobs.get(k); return !!GOOGLE_CLIENT_ID && !!raw && !vBusy(k) && !(j && j.idle) && (!snOf(k) || !!vnAll(k) && vnAll(k).src !== vHash(raw)); };
  const fewWords = k => rawOf(k).split(/\s+/).length < FEW;
  function vDone(k) { vHeard(k); edit.delete(dayOf(k)); redrawBox(k); if (!isMine(k) && vCanMake(k)) vAskMake(k); } // what I write or change in a personal entry stays as it is, and nothing is asked (Kamel, 30 Dec 2026)
  function vAskMake(k) {
    const d = $("askSheet"), x = vtOf(k), b = (id, cls, s) => `<button type="button" class="${cls} vbtn" data-a="${id}" data-i="${k}">${esc(s)}</button>`;
    d.innerHTML = `<h3 id="askH">${esc(x.askQ)}</h3>${fewWords(k) ? `<p>${esc(x.askFew)}</p>` : ""}${(vnAll(k) || {}).ed ? `<p>${esc(x.askEd)}</p>` : ""}${b("vMakeNow", "solid", x.askYes)}${b("vMore", "ghost", x.more)}`;
    if (!d.open) d.showModal(); d.focus(); // no ring around a button before I choose
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-mk]"); if (b) vMake(+b.dataset.mk); });
  $("askSheet").addEventListener("click", e => { if (e.target.id === "askSheet") e.target.close(); });
  function reflRemove(k) {
    if (needSignIn(() => {})) return;
    const old = snOf(k); if (old) { vnDrop(old); vApi("DELETE", { id: old }).catch(() => {}); }
    pendSet(k); vJobs.delete(k); delete drafts[k]; edit.delete(dayOf(k)); if (isMine(k)) { if ($("reader").open) $("reader").close(); phOf(k).forEach(id => { phDrop(id); if (id[0] !== "l") phApi("DELETE", { id }).catch(() => {}); }); } recSet(k, { note: "", sn: "", ...(isMine(k) ? { ph: [] } : {}) }); state = F.cleanState(state); save(); render();
  }
  document.addEventListener("click", e => {
    const ed = e.target.closest("[data-edit]"); if (ed) { edOpen(+ed.dataset.edit); return; }
    const ad = e.target.closest("#addRefl"); if (ad) { const i = +ad.dataset.i, s = slotFree(i); if (s !== undefined) openEdit(s); return; }
    const rm = e.target.closest("[data-rm]"); if (!rm || !rm.closest(".rcard,.mfoot,.jc")) return; const k = +rm.dataset.rm; clearTimeout(rmT);
    if (rmArm === k) { rmArm = null; reflRemove(k); } else { const say = s => document.querySelectorAll(`[data-rm="${k}"]>span`).forEach(e => { e.textContent = s; }); rmArm = k; say(vt().rm2); rmT = setTimeout(() => { rmArm = null; say(vt().rm); }, 4000); } // the menu stays open
  });

  // ---------- recording ----------
  const vMin = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"), vClock = s => "\u2066" + vMin(s) + "\u2069";
  // Tested by Kamel (25 Dec 2026): Safari on the iPhone keeps recording while another app is in front. Chrome on Android
  // doesn't: after some seconds the page gets silence, and nothing tells it.
  const ANDROID = /Android/i.test(navigator.userAgent), IPHONE = /iPhone|iPad/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
  const vSay = x => vRec.muted ? x.muted : vRec.gap ? x.gap(vClock(vRec.gap)) : isIos && installed ? x.recOnH : IPHONE ? x.recOnI : ANDROID ? x.recOnA : x.recOn;
  // The iPhone takes the microphone from a Home Screen app that is not in front; Safari keeps it. This address opens Safari
  // itself (iOS 17 and later), where the page makes a new entry ready, or opens on today.
  const toSaf = () => isIos && installed && +(/ OS (\d+)_/.exec(navigator.userAgent) || [])[1] >= 17;
  const vSafari = i => "x-safari-" + location.origin + location.pathname + (isMine(i) ? "?rec=mine#journal" : "");
  // Going there ends this recording. What was said is written down here; just begun, there is nothing to keep.
  document.addEventListener("click", e => { if (e.target.closest("[data-safari]") && vRec) { if (vRec.secs() < SHORT) vRec.drop = true; vStop(); } });
  const AWAY = 10 * 60e3; // away for longer than this, it asks before the microphone goes on again
  // Cut off while I was in another app: it goes on by itself once I'm back. When it can't, the three buttons are there.
  function vBack(i, kept, at) {
    const go = () => {
      if (document.hidden) return; document.removeEventListener("visibilitychange", go); const gone = Date.now() - at;
      if (!vRec && token && vKept(i) === kept && gone < AWAY && kept.secs < VMAX - 5) vStart(i, kept, gone / 1000);
    };
    if (document.hidden) document.addEventListener("visibilitychange", go); else go();
  }
  // kept: a recording that was cut off, to go on with ({ secs, parts, r }). gone: it goes on by itself, after so many seconds away.
  async function vStart(i, kept, gone) {
    if (vRec || needSignIn(() => vStart(i, kept))) return;
    const me = vRec = { i, gap: gone >= 2 ? gone : 0, secs: () => kept ? kept.secs : 0 }; if (!kept) recDrop(i); vJobs.delete(i); edit.set(dayOf(i), i); renderVoice();
    const stopAll = []; let sound = null; try { sound = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} // made during the tap, or the iPhone keeps it silent
    if (sound) stopAll.push(() => { sound.close().catch(() => {}); });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stopAll.push(() => stream.getTracks().forEach(x => x.stop()));
      if (me.drop) { stopAll.forEach(f => f()); vRec = null; return vForget(i); } // cancelled while the browser was asking for the microphone
      const mr = new MediaRecorder(stream), track = stream.getAudioTracks()[0], chunks = [], t0 = performance.now(), before = kept ? kept.parts : [], base = kept ? kept.secs : 0, r = kept ? kept.r : recNew(i);
      const own = () => (performance.now() - t0) / 1000, part = () => new Blob(chunks, { type: mr.mimeType }); me.secs = () => base + own();
      const awake = () => { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(l => { if (vRec && vRec.mr === mr) stopAll.push(() => l.release().catch(() => {})); else l.release(); }).catch(() => {}); };
      const tick = setInterval(() => { const s = me.secs(), e = vHere("vTime"); if (e) e.textContent = vMin(s); if (s >= VMAX - 1) vStop(); }, 250);
      stopAll.push(() => clearInterval(tick));
      mr.ondataavailable = e => { if (e.data.size) { chunks.push(e.data); recAdd(r, before.length, e.data, me.secs()); } };
      let went = 0, here = 0, cut = null; // when I left, when I came back, and where the phone took the microphone
      const taken = () => { if (isIos && installed && document.hidden && mr.state === "recording") { cut = own(); mr.stop(); } }; // ends there, not in silence
      // Stopped by me: its words are written down. Stopped by the phone: it waits, and I choose.
      mr.onstop = () => { const secs = cut === null ? me.secs() : base + cut, parts = chunks.length ? [...before, part()] : before; stopAll.forEach(f => f()); vRec = null; if (me.drop) vForget(i); else if (me.stop) vTake(i, { blob: parts, secs }); else { const k = { i, secs, parts, r }; edit.set(dayOf(i), i); job(i, { kept: k, why: "cut", idle: true }); if (document.hidden || Date.now() - here < 5000) vBack(i, k, went || Date.now()); } };
      // The microphone taken away for a while: by a phone call, or because another app is in front.
      let off = 0; if (track.muted) me.muted = true;
      track.onmute = () => { off = own(); me.muted = true; renderVoice(); taken(); };
      track.onunmute = () => { if (!me.muted) return; const s = own() - off; me.muted = false; if (s >= 2) me.gap = s; renderVoice(); };
      let left = 0; const seen = async () => {
        if (document.hidden) { left = own(); went = Date.now(); if (mr.state === "recording") mr.requestData(); if (track.muted) taken(); return; } // saved up to here, in case the page is closed
        here = Date.now(); awake(); const from = left, away = own() - from;
        await new Promise(ok => setTimeout(ok, ANDROID ? 1500 : 700)); if (vRec !== me || mr.state !== "recording" || document.hidden) return;
        if (track.muted) { cut = Math.max(from, off); mr.stop(); return; } // it doesn't come back by itself: vBack opens it again
        if (ANDROID && away >= 5) { mr.requestData(); await new Promise(ok => setTimeout(ok, 300)); const s = await vQuiet(part(), from, own()); if (vRec === me && s >= 4) { me.gap = Math.min(s, away); renderVoice(); } }
      };
      document.addEventListener("visibilitychange", seen); stopAll.push(() => document.removeEventListener("visibilitychange", seen));
      awake(); me.mr = mr; mr.start(1000); if (sound) try { vWave(me, sound, stream); } catch (e) {} renderVoice();
    } catch (e) { stopAll.forEach(f => f()); vRec = null; job(i, kept ? gone === undefined ? { kept, why: "back", mic: true, idle: true } : { kept, why: "cut", idle: true } : { err: "eMic" }); }
  }
  // The wave of my voice while recording (Kamel, 26 Dec 2026): one bar for each moment, the newest at the end of the line.
  // It shows the real sound: when I'm quiet, or the phone has turned the microphone off, there are only dots. It only
  // listens; the recording itself doesn't pass through it.
  function vWave(me, sound, stream) {
    const an = sound.createAnalyser(); an.fftSize = 1024; sound.createMediaStreamSource(stream).connect(an); if (sound.state !== "running") sound.resume().catch(() => {});
    const d = new Uint8Array(an.fftSize), STEP = calm ? 200 : 70, W = 3, GAP = 3; let last = performance.now(), peak = 0; me.wave = [];
    const back = () => { if (!document.hidden && sound.state !== "running") sound.resume().catch(() => {}); }; document.addEventListener("visibilitychange", back);
    const draw = now => {
      if (vRec !== me) { document.removeEventListener("visibilitychange", back); return; } requestAnimationFrame(draw);
      an.getByteTimeDomainData(d); let sum = 0; for (const v of d) sum += (v - 128) * (v - 128); const db = 20 * Math.log10(Math.sqrt(sum / d.length) / 128 + 1e-6);
      peak = Math.max(peak, me.muted || sound.state !== "running" ? 0 : Math.min(1, Math.max(0, (db + 48) / 34)));
      if (now - last >= STEP) { me.wave.push(peak); if (me.wave.length > 400) me.wave.splice(0, 200); peak = 0; last = now - last > STEP * 3 ? now : last + STEP; }
      const c = vHere("vWave"); if (!c) return; const r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, g = c.getContext("2d");
      if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); if (lang === "ar") { g.translate(w, 0); g.scale(-1, 1); }
      const ink = g.createLinearGradient(0, 0, w, 0), light = theme === "light"; ink.addColorStop(0, light ? "rgba(25,207,196,.15)" : "rgba(122,245,230,.12)"); ink.addColorStop(.35, light ? "#19CFC4" : "#7AF5E6"); ink.addColorStop(.7, "#2EA8F5"); ink.addColorStop(1, "#3D6CF2"); g.fillStyle = ink;
      const n = me.wave.length, move = calm ? 0 : (now - last) / STEP * (W + GAP);
      for (let k = 0, x = w - W - move; x > -W; k++, x -= W + GAP) { const v = k < n ? me.wave[n - 1 - k] : 0, tall = Math.max(W, v * (h - 4)); g.beginPath(); if (g.roundRect) g.roundRect(x, (h - tall) / 2, W, tall, W / 2); else g.rect(x, (h - tall) / 2, W, tall); g.fill(); }
    };
    requestAnimationFrame(draw);
  }
  // How long the page got nothing at all from the microphone since `from`: the longest run without any sound, and what is
  // missing from the recording. A quiet room is not silence: it always has a little noise.
  async function vQuiet(blob, from, now) {
    try {
      const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = await new Off(1, 1, 16000).decodeAudioData(await blob.arrayBuffer()), d = a.getChannelData(0), miss = Math.max(0, now - a.duration - 1);
      let run = 0, top = 0; for (let k = Math.max(0, Math.floor((from - miss) * a.sampleRate)); k < d.length; k++) { run = Math.abs(d[k]) < 1e-4 ? run + 1 : 0; if (run > top) top = run; }
      return top / a.sampleRate + miss;
    } catch (e) { return 0; }
  }
  const vStop = () => { if (vRec && vRec.mr && vRec.mr.state !== "inactive") { vRec.stop = true; vRec.mr.stop(); } };
  const vKept = i => (vJobs.get(i) || {}).kept;
  function vGoOn(i) { const k = vKept(i); if (k) vStart(i, k); }
  function vUse(i) { const k = vKept(i); if (k) vTake(i, { blob: k.parts, secs: k.secs }); }
  // ---------- cancel, and recordings made by mistake (Kamel, 25 Dec 2026) ----------
  // The one place where a recording is thrown away.
  const vDropRec = i => { vTakes.delete(i); vJobs.delete(i); recDrop(i); };
  // Back to how it was before the recording: an empty box closes, words that were already there stay.
  function vForget(i) { phUndo(i); vDropRec(i); if (!rawOf(i) && !(drafts[i] || "").trim() && !(isMine(i) && phOf(i).length)) { delete drafts[i]; edit.delete(dayOf(i)); } job(i); }
  // Recording or writing down: it is dropped. Making the notes: that stops, here and on the server, and my words stay as a
  // note I can edit, remove or make notes from later. A reflection already made stays too, without its Study Notes.
  function vCancel(i) {
    if (vRec && vRec.i === i) { vRec.drop = true; vStop(); return; }
    const p = pend()[i]; if (!p || vKept(i)) return vForget(i);
    pendSet(i); vApi("DELETE", { job: p.job }).catch(() => {});
    const n = vnOf(i), id = snOf(i); folds.set("t" + i, true); job(i); [...naps].forEach(f => f());
    if (n && !n.study) { const kept = { ...n, stopped: true, making: "" }; vnKeep(id, kept); vnSave(i, kept, vGen, () => snOf(i) === id && !pend()[i]).catch(() => {}); }
  }
  const SHORT = 3, FEW = 6; // seconds, words
  const vAsk = (i, ask) => { edit.set(dayOf(i), i); job(i, { ask, idle: true }); };
  function vYes(i) { const a = (vJobs.get(i) || {}).ask; if (!a) return; if (a.words === undefined) vTake(i, { blob: a.blob }, true); else vPut(i, a.words); }
  function vMakeNow(i) { $("askSheet").close(); vMake(i, true, true); }
  // Back in the box, at the end of my words.
  function vMore(i) { $("askSheet").close(); if (isMine(i)) return mineOpen(i); edit.set(dayOf(i), i); renderToday(); const e = $("todayNote"); if (e) { e.focus(); getSelection().selectAllChildren(e); getSelection().collapseToEnd(); } }
  const vAgain = i => { vDropRec(i); vStart(i); };
  let lameP = null;
  const lame = () => lameP || (lameP = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/five-day-plan/voice-lame.js"; s.onload = ok; s.onerror = () => { lameP = null; s.remove(); no(new Error("lame")); }; document.head.appendChild(s); }));
  // Any recording → 16 kHz mono 32 kbps MP3: small enough to send, and the speech service reads it.
  // A recording with several parts becomes one.
  async function vEncode(blob) {
    try { await lame(); } catch (e) { throw Object.assign(e, { say: "eNet" }); }
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, all = []; let bad = null;
    for (const p of [blob].flat()) try { all.push(await new Off(1, 1, 16000).decodeAudioData(await p.arrayBuffer())); } catch (e) { bad = e; }
    if (!all.length) throw bad || new Error("empty");
    if (all.reduce((n, a) => n + a.duration, 0) > VMAX + 1) throw Object.assign(new Error("long"), { say: "eLong" });
    const enc = new window.lamejs.Mp3Encoder(1, all[0].sampleRate, 32), out = [], N = 1152;
    for (const a of all) {
      const chans = Array.from({ length: a.numberOfChannels }, (_, c) => a.getChannelData(c));
      for (let k = 0; k < a.length; k += N) {
        const n = Math.min(N, a.length - k), pcm = new Int16Array(n);
        for (let m = 0; m < n; m++) { let v = 0; for (const c of chans) v += c[k + m]; pcm[m] = Math.max(-1, Math.min(1, v / chans.length)) * 32767; }
        const b = enc.encodeBuffer(pcm); if (b.length) out.push(b);
        if (k % (N * 400) === 0) await new Promise(r => setTimeout(r));
      }
    }
    const end = enc.flush(); if (end.length) out.push(end);
    return new Blob(out, { type: "audio/mpeg" });
  }
  const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = no; r.readAsDataURL(blob); });

  // ---------- recording → words → notes ----------
  // The recording stays in memory (job.mp3) and on this device (keep.js) until its words are written down, so a failed step can be tried again.
  // sure: I already said yes, so nothing is asked again.
  const vTakes = new Map(); // reflection → the recording being written down; cancelled or replaced: its answer is dropped
  async function vTake(i, blob, sure) {
    if (needSignIn(() => vTake(i, blob, sure))) { job(i, { err: "eNet", mp3: blob.blob || blob.mp3 ? blob : { blob } }); return; }
    if (!sure && blob.secs < SHORT) return vAsk(i, { blob: blob.blob });
    const gen = vGen, me = {}, gone = () => gen !== vGen || vTakes.get(i) !== me; vTakes.set(i, me); let mp3 = blob.mp3 || null; job(i, { st: "prep" });
    try {
      if (!mp3) mp3 = await vEncode(blob.blob || blob);
      if (gone()) return; job(i, { st: "hear" });
      let transcript; const audio = await b64(mp3);
      // A lost connection is tried again by itself, for about ten minutes.
      for (let n = 0; transcript === undefined; n++) try { ({ transcript } = await vApi("POST", null, { audio })); } catch (e) {
        if (gone()) return; if (n > 8 || !["eNet", "eBusy", undefined].includes(e.say) || e.status === 401) throw e.say ? e : Object.assign(e, { say: "eNet" });
        job(i, { st: "wHear" }); await vNap(pause(n)); if (gone()) return;
      }
      if (gone()) return; vTakes.delete(i);
      if (!sure && transcript.trim().split(/\s+/).length < FEW) return vAsk(i, { words: transcript.trim() });
      vPut(i, transcript);
    } catch (e) { if (gone()) return; const again = ["eNet", "ePay", "eLimit", "eBusy"].includes(e.say); if (!again) recDrop(i); job(i, { err: e.say || "eRead", mp3: again ? (mp3 ? { mp3 } : { blob: blob.blob || blob }) : null }); }
  }
  // The words join what was already written, and the notes start.
  function vPut(i, transcript) {
    const old = noteOf(i).trim(), all = (old ? old + "\n\n" : "") + transcript;
    delete drafts[i]; vPatch(i, { note: all.slice(0, F.NOTE_MAX) }); recDrop(i); // safe as words now
    if (all.length > F.NOTE_MAX) toast(vt().eFull);
    vMake(i, true);
  }
  const vPatch = (k, p) => { recSet(k, p); state = F.cleanState(state); save(); };
  // Saves the note, points the day at it, then removes the one it replaces.
  // live: says if it is still wanted once it is saved (it may have been cancelled meanwhile).
  // more: what changes in the day together with it. In one go, or the second change carries the same time and the server drops it.
  async function vnSave(i, n, gen, live, more) {
    const had = snOf(i), { id } = await vApi("POST", null, { note: n }); if (gen !== vGen || live && !live() || had && !snOf(i)) // removed meanwhile (topics, a translation): it stays removed
    { vApi("DELETE", { id }).catch(() => {}); return false; }
    const old = snOf(i); vnKeep(id, n); vPatch(i, { sn: id, ...more });
    if (old) { vnDrop(old); vApi("DELETE", { id: old }).catch(() => {}); }
    return true;
  }
  const bare = s => s.replace(/[\u2066\u2069]/g, "");
  async function vMake(i, sure, anew) { // anew: I said yes to replacing what I changed by hand
    if (needSignIn(() => vMake(i, sure, anew))) return;
    const raw = rawOf(i), gen = vGen; if (!raw) return job(i);
    if (!sure && fewWords(i) && !isMine(i)) return vAskMake(i); // at least a sentence (Kamel, 25 Dec 2026)
    if (!anew && (vnAll(i) || {}).ed) { edit.delete(dayOf(i)); job(i); redrawBox(i); return vAskMake(i); }
    edit.delete(dayOf(i)); // the box closes: from here the reflection is a note with its progress under it
    vQueue(i, false); if (isMine(i)) mineRead(i);
  }
  function vStudy(i) { if (needSignIn(() => vStudy(i))) return; if (vnOf(i) && rawOf(i)) vQueue(i, true); }

  // ---------- notes that finish by themselves ----------
  // Kamel (24 Dec 2026): "keep trying in the background … without the user having to click try again or anything".
  // What still has to be made is kept on this device ({ reflection: { job, src, study, at, n, seen, noted } }) until its
  // notes are saved. The server does the work in one go, also with the page closed. A step that fails is tried again after a
  // while, at once when the page is opened again or the internet is back. "Try again" shows only when the server gave up.
  const VPK = "five-day-plan-making", pend = () => store.get(VPK) || {}, pendSet = (k, p) => { const a = pend(); if (p) a[k] = { ...a[k], ...p }; else delete a[k]; store.set(VPK, a); };
  const jobId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");
  const pause = n => [5, 15, 30, 60, 120, 300][Math.min(n, 5)] * 1000;
  const naps = new Set(), vNap = ms => new Promise(ok => { const f = () => { clearTimeout(t); naps.delete(f); ok(); }, t = setTimeout(f, ms); naps.add(f); });
  let vWorking = false;
  // Something changed (back online, page in front again): what waits only for the connection goes on now.
  function vNudge() { const a = pend(); for (const k in a) if (!a[k].hold) a[k].at = 0; store.set(VPK, a); [...naps].forEach(f => f()); vWork(); }
  addEventListener("online", vNudge); addEventListener("pageshow", vNudge);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") vNudge(); });
  function vQueue(i, study, id) { vSeen(i); pendSet(i); pendSet(i, { job: id || jobId(), src: vHash(rawOf(i)), study, at: 0, n: 0, seen: 0 }); job(i, { st: study ? "studying" : "shape" }); [...naps].forEach(f => f()); vWork(); }
  // After signing in: go on with what was left, and make Study Notes that never came (also begun on another device).
  function vResume() {
    for (const k of allRefs()) { const n = vnOf(k); if (!n || n.study || n.parts || n.stopped || !rawOf(k) || pend()[k] || vJobs.has(k) || k in drafts) continue; const src = vHash(rawOf(k)), same = n.src === src; // words changed since: the reflection too
      pendSet(k, { job: same && n.making || jobId(), src, study: same, at: 0, n: 0, seen: 0 }); }
    for (const [k, p] of Object.entries(pend())) if (!vJobs.has(+k)) job(+k, { st: p.st || (p.study || p.noted ? "studying" : "shape"), idle: !!p.idle });
    vWork();
  }
  async function vWork() {
    if (vWorking || !token) return; vWorking = true; const gen = vGen;
    try {
      while (token && gen === vGen) {
        const next = Object.entries(pend()).sort((a, b) => (a[1].at || 0) - (b[1].at || 0))[0]; if (!next) break;
        const ms = (next[1].at || 0) - Date.now(); if (ms > 0) { await vNap(Math.min(ms, 60000)); continue; }
        await vAttempt(+next[0], next[1], gen);
      }
    } finally { vWorking = false; if (gen !== vGen && token) vWork(); }
  }
  async function vAttempt(i, p, gen) {
    const mine = () => gen === vGen && (pend()[i] || {}).job === p.job, kept = () => vHash(rawOf(i)) === p.src;
    const drop = () => { pendSet(i); job(i); };
    // hold: waits for the credit or for tomorrow, so coming back to the page doesn't start it.
    const later = (st, ms, hold = false) => { if (!mine()) return; const idle = hold || st === "off" || p.n > 3; pendSet(i, { at: Date.now() + ms, n: p.n + 1, hold, st, idle }); job(i, { st, idle }); };
    const failed = (say, status) => {
      if (say === "ePay") return later("wPay", 6 * 3600000, true); if (say === "eLimit") return later("wLimit", 3600000, true);
      if (status === 401) return job(i); // goes on after signing in
      later(navigator.onLine === false ? "off" : "wait", pause(p.n));
    };
    if (!kept() || !rawOf(i)) return drop(); // the words were changed or removed since
    const n0 = vnOf(i); if (p.study && n0 && n0.study) return drop(); // another device was faster
    job(i, { st: p.study || p.noted ? "studying" : "shape" });
    // Other days' reflections, newest first: a second source, used only where two lessons truly meet.
    const M = isMine(i), mineToo = M ? [] : mineIds().filter(k => rawOf(k)).slice(0, 6).map(k => { const o = vnOf(k); return { at: k, text: (o && o.parts ? [o.title, ...o.parts.flatMap(q => q.items.map(y => y.s))].join(" ") : rawOf(k)).slice(0, 800) }; }), others = M ? [] : jIds().filter(d => d !== dayOf(i)).flatMap(refs).filter(k => rawOf(k)).slice(0, 12).map(k => { const o = vnOf(k), d = dayOf(k); return { day: d + 1, passage: bare((o && o.passage) || otP(d) + " · " + ntP(d)), text: (o ? [...o.saw, ...o.me].join(" ") : rawOf(k)).slice(0, 800) }; });
    const make = M ? { transcript: phRead(i).length ? noteOf(i).trim() : rawOf(i), mine: true, ...(phRead(i).length ? { page: true } : {}) } : { transcript: rawOf(i), reading: bare(otP(dayOf(i)) + " · " + ntP(dayOf(i))), others: [...others, ...mineToo], have: (p.study || p.noted) && n0 && n0.src === p.src ? { saw: n0.saw, me: n0.me, chapters: n0.chapters } : null };
    // The request may take minutes and the phone may drop it, so meanwhile the page also asks how far it is.
    let end = null, none = 0, lost = 0; vFetch("POST", null, { make, job: p.job }).then(r => { end = { rec: r.job }; }, e => { end = { e }; }).then(() => woke && woke()); let woke = null;
    for (;;) {
      if (!end) await new Promise(ok => { const t = setTimeout(ok, 4000); woke = () => { clearTimeout(t); ok(); }; }); else if (!end.rec) await vNap(3000);
      woke = null; if (!mine()) return; if (!kept()) return drop();
      let rec = end && end.rec;
      if (!rec) {
        if (end && end.e.status) return failed(end.e.say, end.e.status);
        try { rec = (await vFetch("GET", { job: p.job })).job; lost = 0; } catch (e) { if (e.status === 401 || end && ++lost > 2) return failed(e.say, e.status); continue; }
        if (!mine()) return; if (!kept()) return drop();
        // An earlier try's failure, or nothing at all: this try hasn't arrived (yet).
        if (!rec || !rec.running && !rec.study && !(M && rec.note) && rec.tries <= p.seen) { if (end && ++none > 1) return failed(); continue; }
      }
      try {
        if (M && rec.note) { if (await vnSave(i, { ...rec.note, src: p.src }, gen, mine)) { pendSet(i); job(i); trSoon(); } return; } // organized: nothing follows
        if (rec.note && !p.noted) { const was = vnOf(i); if (!await vnSave(i, { ...rec.note, ...(was && was.mine ? { tags: was.tags, mine: true } : {}), src: p.src, study: null, making: p.job }, gen, mine)) return; p.noted = true; pendSet(i, { noted: true }); folds.set("t" + i, true); job(i, { st: "studying" }); vnShow(i); }
        if (rec.study) { const n = vnOf(i); if (!n) return drop(); if (!await vnSave(i, { ...n, study: rec.study, tr: null, making: "", stopped: false }, gen, mine)) return; pendSet(i);
          if (!folds.get("t" + i + "|study")) { vNew.add(i); vNewSave(); }
          const top = () => { const e = document.querySelector(`#refl .rcard[data-k="${i}"] .prefl`); let t = 0; for (let x = e; x; x = x.offsetParent) t += x.offsetTop; return e ? t - scrollY : null; }, y = top(); /* offsetTop: where it stands, not where its opening animation is */ job(i); vnShow(i);
          const y2 = top(); if (y !== null && y2 !== null && y < innerHeight) scrollBy({ top: y2 - y, behavior: "instant" }); return; } // the line above it went: the words I'm reading stay where they are
      } catch (e) { return failed(e.say, e.status); } // made but not saved yet: the server still has it
      if (rec.over) { pendSet(i); return job(i, { err: p.study || p.noted ? "eStudy" : "eNet", study: !!(p.study || p.noted) }); }
      if (!rec.running) { pendSet(i, { seen: rec.tries }); return failed(rec.err === 402 ? "ePay" : rec.why === "daily limit" ? "eLimit" : ""); }
    }
  }
  // Never redraw the writing box while they type in it.
  const vnShow = k => { trSoon(); redrawDay(dayOf(k)); if (view === "journal") renderJournal(); };
  function vRetry(i) {
    const j = vJobs.get(i) || {}, n = vnOf(i);
    if (j.pics) (j.pics.some(p => !p.id) ? vPhotos : vRead)(i, j.pics); else if (j.mp3) vTake(i, j.mp3); else if (j.study && n && n.src === vHash(rawOf(i))) vStudy(i); else vMake(i, true);
  }
  function voiceReset(mineToo) { vGen++; store.set(VPK, {}); vNew.clear(); vNewSave(); [...naps].forEach(f => f()); trPick.clear(); trJobs.clear(); try { localStorage.removeItem(TRK); localStorage.removeItem(TRF); localStorage.removeItem(EDK); } catch (e) {} if (vRec) vRec.drop = true; vStop(); recDropAll(); allRefs().forEach(k => { if (snOf(k) && !isMine(k)) vnDrop(snOf(k)); }); vJobs.clear(); vnCache.clear(); vnTried.clear(); if (token) vApi("DELETE", { all: "1", ...(mineToo ? { mine: "1" } : {}) }).catch(() => {}); }
  // Pressing a button here must not take the focus out of the writing box first: that redraws the day and loses the press.
  document.addEventListener("mousedown", e => { if (e.target.closest(".vbtn,.wkind,.pop>summary")) e.preventDefault(); });
  document.addEventListener("click", e => {
    const g = e.target.closest("[data-goday]"); if (g) { const r = $("reader"); if (r.open) r.close(); selDay = +g.dataset.goday; stripMove = "center"; go("today"); window.scrollTo({ top: 0 }); return; }
    const b = e.target.closest(".vbtn[data-a]"); if (!b) return; const i = +b.dataset.i, a = document.activeElement; if (isNote(a)) a.blur();
    ({ vMic: k => vStart(k), vStop, vGoOn, vUse, vCancel, vYes, vAgain, vMore, vMakeNow, vMake: k => vMake(k), vStudy: k => vStudy(k), vRetry, vDone, vShut, vPic, vText, vKeep })[b.dataset.a](i);
  });
  document.addEventListener("change", e => { if (e.target.id !== "vFile" || !e.target.files.length) return; const f = e.target.files[0], i = +e.target.dataset.i; e.target.value = ""; vTake(i, f); });
