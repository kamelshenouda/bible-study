  // ---------- everything in a reflection, to edit ----------
  // Kamel (1 Jan 2027): "I want to be able to edit whatever I want in the reflection". The first editor was a form with tabs, folds and
  // boxes: "way bad and hard and not simple … so hard to attach more photos". So now it is the reflection's own page: I tap any words and
  // change them, the photos are right under the title, and Done keeps it. No boxes, no tabs; the small x is only beside the line I am on.
  // What is on the screen is what I edit, a translation too; only the lines I changed are then translated again for the other language
  // (`todo`, vFollow), so nothing else I corrected there is lost.
  const ET = {
    en: { h: "Edit", save: "Done", saving: "Saving…", saved: "Saved", title: "Title", passage: "Passage", study: "Study Notes", refl: "My reflections", parts: "My organized words", own: "My own words", sTitle: "Title of the Study Notes", heading: "Heading", verse: "Verse", vEx: "Genesis 1:3-5", obs: "What the passage says", point: "Point", pts: "Points", para: "Paragraph", word: "In a word", add: "Add a point", addMe: "Add to “For me”", addSaw: "Add what I saw", addSec: "Add a section", addPara: "Add a paragraph", addPart: "Add a part", addLive: "Add a line", rm: "Remove", rmSec: "Remove this section", gone: "Removed", undo: "Undo",
      tr: "This is the translation. The original gets the same changes.", voice: "Add by voice", voiceM: "Add by voice or photo", back: "What I hadn't saved yet is back.", hint: "Any words here can be changed. Enter adds a point.", photos: "Add photos", noPh: "Remove this photo", phBig: "This photo couldn't be added.", keep: "Save", leave: "Save what I changed?", drop: "Don't save", eVerse: "This verse wasn't found. I can write it like this: Genesis 1:3-5", eNet: "That didn't go through. What I changed is still here.", eEmpty: "Nothing is left here. To take the reflection away, I use Remove behind its three dots." },
    ar: { h: "تعديل", save: "تمام", saving: "بيتحفظ…", saved: "اتحفظ", title: "العنوان", passage: "الأصحاح", study: "Study Notes", refl: "تأملاتي", parts: "كلامي بعد الترتيب", own: "كلامي زي ما هو", sTitle: "عنوان الـ Study Notes", heading: "العنوان", verse: "الآية", vEx: "التكوين \u20661:3-5\u2069", obs: "النص بيقول إيه", point: "نقطة", pts: "النقط", para: "فقرة", word: "في كلمة", add: "ضيف نقطة", addMe: "ضيف في «ليا أنا»", addSaw: "ضيف حاجة شفتها", addSec: "ضيف جزء", addPara: "ضيف فقرة", addPart: "ضيف جزء", addLive: "ضيف سطر", rm: "امسح", rmSec: "امسح الجزء ده", gone: "اتمسح", undo: "رجّعه",
      tr: "دي الترجمة. نفس التعديلات هتوصل للأصل.", voice: "ضيف بصوتي", voiceM: "ضيف بصوتي أو بصورة", back: "اللي ماكنتش حفظته رجع.", hint: "أي كلام هنا ممكن يتغيّر. Enter بيضيف نقطة.", photos: "ضيف صور", noPh: "امسح الصورة دي", phBig: "الصورة دي ماتضافتش.", keep: "احفظ", leave: "أحفظ اللي غيّرته؟", drop: "من غير حفظ", eVerse: "الآية دي مش موجودة. ممكن أكتبها كده: التكوين \u20661:3-5\u2069", eNet: "ما وصلش. اللي غيّرته لسه هنا.", eEmpty: "مافيش حاجة فاضلة هنا. علشان أمسح التأمل كله، بستخدم «امسح» من التلات نقط." } };
  const EDK = "five-day-plan-ed", et = () => ET[lang], edSheet = $("edit");
  let ed = null; // { k, n: the note, tr: the translation is what I edit, m: what is in the fields, m0: as it was opened, at: the part shown, open: sections }

  // ---------- a note → fields ----------
  // Each field is { s: its text, f: its place among the note's lines (trSlots), or -1 for a new one }. x: removed, until Save.
  const edTexts = n => trSlots(n, true).map(([o, f]) => o[f] || "");
  // The numbers stand in an isolate, or an Arabic line shows "13:10-11" the wrong way round.
  const edRef = (v, ar) => v ? `${ar ? v.ar : v.en} \u2066${v.ch}${v.from ? ":" + v.from + (v.to > v.from ? "-" + v.to : "") : ""}\u2069` : "", edNum = s => bare(s).trim();
  function edModel(n, own, ph) {
    const sl = trSlots(n, true), fl = (o, f) => ({ s: o[f] || "", f: sl.findIndex(x => x[0] === o && x[1] === f) }), all = l => l.map((_, q) => fl(l, q)), s = n.study, ref = (v, l) => ({ s: edRef(v, l === "ar"), v: v || null });
    const m = { title: fl(n, "title"), own, ph, parts: null, refl: null, study: null };
    if (n.parts) { m.parts = n.parts.map(o => ({ h: fl(o, "h"), items: o.items.map(x => ({ ...fl(x, "s"), k: x.k })) })); return m; }
    const list = n.groups || [...n.saw.map((_, q) => ({ saw: [q], me: [] })), ...(n.me.length ? [{ saw: [], me: n.me.map((_, q) => q) }] : [])];
    m.passage = fl(n, "passage"); m.refl = list.map(g => ({ saw: g.saw.map(q => ({ ...fl(n.saw, q), ref: ref(n.verses[q], n.lang) })), me: g.me.map(q => fl(n.me, q)) }));
    if (s) m.study = { title: fl(s, "title"), principle: fl(s, "principle"), question: fl(s, "question"), connect: s.connect ? { text: fl(s.connect, "text") } : null,
      sections: s.sections.map(o => ({ heading: fl(o, "heading"), ref: ref(o.verse, s.lang), observation: fl(o, "observation"), points: all(o.points), apply: fl(o, "apply") })), live: s.live.map(o => ({ word: fl(o, "word"), text: fl(o, "text") })),
      ww: s.ww && !s.ww.none ? { points: s.ww.points.map((o, q) => ({ q, head: fl(o, "on"), say: fl(o, "say"), mean: fl(o, "mean") })), plus: s.ww.plus.map((o, q) => ({ q, head: fl(o, "word"), say: fl(o, "say"), mean: fl(o, "mean") })) } : null };
    return m;
  }
  // What is left once the removed and the empty ones are gone, every text on one line, and no title with a full stop.
  function edClean(m) {
    const t = o => ({ ...o, s: o.s.replace(/\s+/g, " ").trim() }), h = o => ({ ...t(o), s: F.noStop(t(o).s) }), l = a => a.filter(o => !o.x).map(t).filter(o => o.s), s = m.study, w = s && s.ww;
    const c = { title: h(m.title), own: m.own.replace(/\s+$/, ""), ph: m.ph, parts: null, refl: null, study: null };
    if (m.parts) { c.parts = m.parts.filter(o => !o.x).map(o => ({ h: h(o.h), items: l(o.items) })).filter(o => o.h.s || o.items.length).map(o => o.items.length ? o : { h: { s: "", f: -1 }, items: [{ ...o.h, f: -1, k: "p" }] }); return c; }
    c.passage = t(m.passage); c.refl = m.refl.map(g => ({ saw: l(g.saw), me: l(g.me) })).filter(g => g.saw.length + g.me.length);
    if (s) {
      const ww = a => a.filter(o => !o.x).map(o => ({ q: o.q, head: h(o.head), say: t(o.say), mean: t(o.mean) })).filter(o => o.head.s && o.say.s);
      const z = { title: h(s.title), principle: t(s.principle), question: t(s.question), connect: s.connect && !s.connect.x && s.connect.text.s.trim() ? { text: t(s.connect.text) } : null,
        sections: s.sections.filter(o => !o.x).map(o => ({ heading: h(o.heading), ref: o.ref, observation: t(o.observation), points: l(o.points), apply: t(o.apply) })).filter(o => o.heading.s || o.observation.s || o.points.length || o.apply.s),
        live: s.live.filter(o => !o.x).map(o => ({ word: h(o.word), text: t(o.text) })).filter(o => o.text.s), ww: w ? { points: ww(w.points), plus: ww(w.plus) } : null };
      if (z.principle.s || z.question.s || z.sections.length || z.live.length || z.ww && z.ww.points.length + z.ww.plus.length) c.study = z;
    }
    return c;
  }
  // ---------- fields → the note, in both languages ----------
  // from: one language's side of the note; val: the text of a field in that language.
  function edSide(c, from, val, shape) {
    if (c.parts) return { ...from, title: val(c.title), parts: c.parts.map(o => ({ h: val(o.h), items: o.items.map(x => ({ k: x.k, s: val(x) })) })) };
    const saw = c.refl.flatMap(g => g.saw), me = c.refl.flatMap(g => g.me), s = c.study, was = from.study || shape.study, row = (k, h) => s.ww[k].map(o => ({ ...was.ww[k][o.q], [h]: val(o.head), say: val(o.say), mean: val(o.mean) })); let a = 0, b = 0;
    return { ...from, title: val(c.title), passage: val(c.passage), saw: saw.map(val), me: me.map(val), verses: saw.map(o => o.ref && o.ref.v || null), groups: saw.length + me.length ? c.refl.map(g => ({ saw: g.saw.map(() => a++), me: g.me.map(() => b++) })) : null,
      study: s && { ...was, title: val(s.title), principle: val(s.principle), question: val(s.question), sections: s.sections.map(o => ({ heading: val(o.heading), verse: o.ref.v, observation: val(o.observation), points: o.points.map(val), apply: val(o.apply) })),
        live: s.live.map(o => ({ word: val(o.word), text: val(o.text) })), connect: s.connect ? { ...was.connect, text: val(s.connect.text) } : null, ww: !s.ww ? was.ww || null : s.ww.points.length + s.ww.plus.length ? { points: row("points", "on"), plus: row("plus", "word") } : { none: true } } };
  }
  function edBuild(n, isTr, c) {
    const shown = isTr ? n.tr : n, other = isTr ? n : n.tr, S1 = edTexts(shown), S2 = other ? edTexts(other) : [], pair = !!other && S1.length === S2.length, old = n.todo || { o: [], t: [] }, me = isTr ? "t" : "o", it = isTr ? "o" : "t", todo = { o: [], t: [] };
    const now = edSide(c, shown, o => o.s, shown), rest = other && (pair || isTr) ? edSide(c, other, o => !o.s ? "" : pair && o.f >= 0 && S2[o.f] || o.s, shown) : null;
    trSlots(edSide(c, shown, o => o, shown), true).forEach(([o, f], i) => { const x = o[f]; if (!x || typeof x !== "object") return;
      if (x.f < 0 || x.s !== S1[x.f] || !pair) { if (x.s) todo[it].push(i); } else for (const q of [me, it]) if (old[q].includes(x.f)) todo[q].push(i); });
    const fin = x => { x.eg = true; if (x.study) Object.assign(x.study, { eg: true, lv: 1 }); return x; }, base = fin(isTr ? rest : now), { tr, verses, groups, tags, mine, todo: td, ...t2 } = fin((isTr ? now : rest) || {}); // eg, lv: my words are final, nothing reworks them
    return { ...base, ed: true, tr: rest ? t2 : null, todo: rest && todo.o.length + todo.t.length ? todo : null, ...(!base.parts && !base.study ? { stopped: true } : {}) };
  }
  // The lines I changed, in the other language. By itself, like every translation, and tried again when it didn't work.
  const edId = k => "ed-" + snOf(k) + "@" + F.iso(new Date()), edNeeds = k => { const n = vnOf(k); return !!(n && n.todo && n.tr) && wwFree(k) && wwJobs.get(k) !== "busy" && ((store.get(TRF) || {})[edId(k)] || 0) < 3; };
  async function vFollow(k) {
    const n = vnOf(k), gen = vGen, copy = JSON.parse(JSON.stringify(n)); delete copy.todo;
    try {
      for (const [at, a, b] of [[n.todo.t, copy, copy.tr], [n.todo.o, copy.tr, copy]]) {
        const A = trSlots(a, true), B = trSlots(b, true), on = at.filter(i => A[i] && B[i] && A[i][0][A[i][1]]); if (!on.length) continue;
        const { lines } = await vApi("POST", null, { translate: { lines: on.map(i => A[i][0][A[i][1]]), to: b.lang } }); if (gen !== vGen || vnOf(k) !== n) return; on.forEach((i, q) => { B[i][0][B[i][1]] = lines[q]; });
      }
      if (await vnSave(k, copy, gen)) trShow(k);
    } catch (e) { return e.say || "eNet"; }
  }

  // ---------- the page ----------
  const EDX = ICO("M7.5 7.5l9 9M16.5 7.5l-9 9"), EDP = ICO("M12 6v12M6 12h12"), EDC = ICO("M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z"), edAt = p => p.split(".").reduce((o, q) => o[q], ed.m), edWay = s => s.trim() ? dirOf(s) : ed.dir;
  const edMany = /^(.*\.(points|saw|me|items)|study\.live)\.(\d+)(\.text)?$/; // a line in a list: Enter begins the next one
  const edText = (p, name, cls = "") => { const o = edAt(p); return /\*\*.+\*\*/.test(o.s) ? `<div class="rich ${cls}" contenteditable="true" role="textbox" aria-label="${esc(name)}" data-p="${p}" dir="${edWay(o.s)}">${F.mdToHtml(o.s)}</div>` // underlined on a photographed page
    : `<textarea rows="1" class="${cls}" data-p="${p}" aria-label="${esc(name)}" dir="${edWay(o.s)}" placeholder="${esc(name)}" enterkeyhint="${edMany.test(p) ? "enter" : "next"}">${esc(o.s)}</textarea>`; };
  const edVerse = p => { const o = edAt(p), x = et(); return `<input type="text" class="edv" data-v="${p}" value="${esc(o.s)}" placeholder="${esc(x.vEx)}" aria-label="${esc(x.verse)}" dir="${o.s ? dirOf(o.s) : ed.dir}" autocomplete="off" autocapitalize="words"${o.bad ? ' aria-invalid="true"' : ""}>${o.bad ? `<p class="small bad" role="alert">${esc(x.eVerse)}</p>` : ""}`; };
  const edGone = p => `<div class="edgone" data-row="${p}"><span>${esc(et().gone)}</span><button type="button" class="link" data-eu="${p}">${esc(et().undo)}</button></div>`;
  const edRow = (p, body, cls = "", name) => edAt(p).x ? edGone(p) : `<div class="edr ${cls}" data-row="${p}"><div class="edw">${body}</div><button type="button" class="edx" data-ex="${p}" aria-label="${esc(name || et().rm)}" title="${esc(name || et().rm)}">${EDX}</button></div>`;
  const edAdd = (what, p, s) => `<button type="button" class="edadd" data-ea="${what}" data-to="${p}">${EDP}<span>${esc(s)}</span></button>`;
  const edLab = (s, cls = "") => `<h4 class="label ${cls}">${esc(s)}</h4>`, edSec = (id, name, body) => `<section class="edpart" data-pt="${id}"><h3 class="edh">${esc(name)}</h3>${body}</section>`;
  const edPts = (p, name, add) => edAt(p).map((_, q) => edRow(`${p}.${q}`, edText(`${p}.${q}`, name), "li")).join("") + (edAt(p).some(o => !o.x) ? "" : edAdd("f", p, add)); // none left: a way to begin one
  // The photos are the day's, or the personal entry's. They are sent at once and belong to the reflection when I press Done.
  const edPk = k => isMine(k) ? k : dayOf(k), edPics = () => { const x = et(), full = ed.m.ph.length + ed.up >= F.PHOTO_MAX;
    return ed.m.ph.map(id => `<span class="ph"><img data-pid="${id}" alt=""><button type="button" class="edpx" data-eph="${id}" aria-label="${esc(x.noPh)}" title="${esc(x.noPh)}"><i>${EDX}</i></button></span>`).join("") + Array.from({ length: ed.up }, () => `<span class="ph busy" role="status" aria-label="${esc(t().photoBusy)}"><i></i></span>`).join("")
      + (full ? "" : `<button type="button" class="edpa${ed.m.ph.length + ed.up ? "" : " one"}" data-epa>${EDC}<span>${esc(x.photos)}</span></button>`); };
  function edPage() {
    const x = et(), m = ed.m, L = NL[ed.dir === "rtl" ? "ar" : "en"], M = MT[ed.dir === "rtl" ? "ar" : "en"], s = m.study;
    const ww = (k, h) => s.ww[k].length ? (h ? edLab(h) : "") + s.ww[k].map((o, q) => { const p = `study.ww.${k}.${q}`, was = ((ed.tr ? ed.n.tr : ed.n).study.ww[k] || [])[o.q] || {}; return edRow(p, edText(p + ".head", x.heading, "b") + edText(p + ".say", L.ww) + (was.quote ? `<blockquote lang="en" dir="ltr">“${esc(was.quote)}”</blockquote>` : "") + (o.mean.f >= 0 && o.mean.s ? edText(p + ".mean", L.ww) : "")); }).join("") : "";
    const study = s && edSec("study", x.study, `${s.title.s || ed.m0.study.title.s ? edText("study.title", x.sTitle, "t3") : ""}<div class="edkey">${edLab(L.principle, "ac")}${edText("study.principle", L.principle, "t2")}</div>
      ${s.sections.map((o, i) => { const p = `study.sections.${i}`; return o.x ? edGone(p) : `<div class="edg">${edRow(p, edText(p + ".heading", x.heading, "t3") + edVerse(p + ".ref"), "", x.rmSec)}${edText(p + ".observation", x.obs)}${edPts(p + ".points", x.point, x.add)}<div class="edlife">${edLab(L.apply.replace(/:$/, ""), "ac")}${edText(p + ".apply", L.apply.replace(/:$/, ""))}</div></div>`; }).join("")}${edAdd("sec", "study.sections", x.addSec)}
      ${s.ww && s.ww.points.length + s.ww.plus.length ? `<div class="edg"><h4 class="t3">${esc(L.ww)}</h4>${ww("points")}${ww("plus", L.wwPlus)}</div>` : ""}
      ${s.connect ? `<div class="edg"><h4 class="t3">${esc((ed.n.study.connect || {}).at ? M.kConnect : L.connect((ed.n.study.connect || {}).day))}</h4>${edRow("study.connect", edText("study.connect.text", x.para))}</div>` : ""}
      <div class="edg"><h4 class="t3">${esc(L.live)}</h4>${s.live.map((_, q) => edRow(`study.live.${q}`, edText(`study.live.${q}.word`, x.word, "b") + edText(`study.live.${q}.text`, x.para))).join("")}${s.live.some(o => !o.x) ? "" : edAdd("live", "study.live", x.addLive)}</div>
      <div class="edg"><h4 class="t3">${esc(L.question)}</h4>${edText("study.question", L.question)}</div>`);
    const refl = m.refl && edSec("refl", x.refl, m.refl.map((g, i) => `<div class="edg">${g.saw.map((_, q) => edRow(`refl.${i}.saw.${q}`, edText(`refl.${i}.saw.${q}`, L.saw) + edVerse(`refl.${i}.saw.${q}.ref`))).join("")}<div class="edlife">${edLab(L.me, "ac")}${edPts(`refl.${i}.me`, L.me, x.addMe)}</div></div>`).join("") + edAdd("idea", "refl", x.addSaw));
    const parts = m.parts && `<section class="edpart" data-pt="parts">${m.parts.map((o, i) => { const p = `parts.${i}`; return o.x ? edGone(p) : `<div class="edg">${o.h.s || o.h.f < 0 || m.parts.length > 1 ? edRow(p, edText(p + ".h", x.heading, "t3"), "", x.rmSec) : ""}${o.items.map((y, q) => edRow(`${p}.items.${q}`, edText(`${p}.items.${q}`, y.k === "b" ? x.point : x.para), y.k === "b" ? "li" : "")).join("")}${o.items.some(y => !y.x && y.k === "b") ? "" : edAdd("b", p + ".items", x.add)}</div>`; }).join("")}${edAdd("part", "parts", x.addPart)}</section>`;
    return `${m.passage ? edText("passage", x.passage, "edpas") : ""}${edText("title", x.title, "t1")}<div class="edph" id="edPh">${edPics()}</div>${parts || (study || "") + refl}${edSec("own", x.own, `<div class="redit"><div class="rich" id="edOwn" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(x.own)}" data-ph="${esc(x.own)}" dir="${dirOf(m.own)}">${m.own.trim() ? F.mdToHtml(m.own) : ""}</div><div class="wfoot">${rtBar("edOwn")}<button type="button" class="ghost ic vbtn" id="edVoice" aria-label="${esc(x.voice)}" title="${esc(x.voice)}">${VMIC}</button></div></div>`)}`;
  }
  const edFit = e => { if (e.tagName !== "TEXTAREA" || !e.offsetParent) return; e.style.height = "auto"; e.style.height = e.scrollHeight + "px"; }, edFitAll = () => edSheet.querySelectorAll("textarea").forEach(edFit);
  function edDraw(part) { // part: my place on the page stays
    const x = et(), y = edSheet.scrollTop;
    if (!part) edSheet.innerHTML = `<div class="edtop"><button type="button" class="edx" id="edX" aria-label="${esc(t().close)}" title="${esc(t().close)}">${EDX}</button><h2 id="edH">${esc(x.h)}</h2><button type="button" class="edx" data-epa aria-label="${esc(x.photos)}" title="${esc(x.photos)}">${EDC}</button><button type="button" class="solid" id="edSave">${esc(x.save)}</button></div>
      <div class="edbody"><p class="small vmsg bad" id="edSay" role="status"></p><p class="small edhint${ed.tr ? " edtr" : ""}">${esc(ed.tr ? x.tr : x.hint)}</p><div id="edPane"></div></div>`;
    $("edPane").innerHTML = edPage(); edFitAll(); hydratePhotos(); if (part) edSheet.scrollTop = y;
  }
  const edPhDraw = () => { $("edPh").innerHTML = edPics(); hydratePhotos(); }, edPhGone = id => { phDrop(id); phApi("DELETE", { id }).catch(() => {}); };
  function edPick() {
    if (ed.m.ph.length + ed.up >= F.PHOTO_MAX) return toast(mt().phMax); const x = document.createElement("input"), old = $("edPic"); if (old) old.remove();
    x.type = "file"; x.accept = "image/*"; x.multiple = true; x.hidden = true; x.id = "edPic"; x.onchange = () => { const f = [...x.files]; x.remove(); if (ed && f.length) ed.sent = Promise.all([ed.sent, edPhotos(f)]); }; edSheet.append(x); x.click();
  }
  async function edPhotos(files) {
    const me = ed, room = F.PHOTO_MAX - me.m.ph.length - me.up, l = files.slice(0, room), mine = isMine(me.k); if (files.length > room) toast(mt().phMax); me.up += l.length; edPhDraw(); $("edPh").scrollIntoView({ block: "center" });
    await Promise.all(l.map(async f => {
      let id = null; try { const data = mine ? await shrink(f, 1400, 260000) : await shrink(f); if (!data) throw 0; id = (await phApi("POST", null, { data, ...(mine ? { mine } : {}) })).id; phKeep(id, data); } catch (e) { toast(et().phBig); }
      me.up--; if (me !== ed) { if (id) edPhGone(id); return; } if (id) { me.m.ph.push(id); me.fresh.push(id); edKeep(); } edPhDraw();
    }));
  }
  // The photos as I left them; one that came from another device meanwhile stays.
  function edPh() { const now = phOf(edPk(ed.k)), was = ed.m0.ph, ph = [...now.filter(id => !was.includes(id) || ed.m.ph.includes(id)), ...ed.m.ph.filter(id => !now.includes(id) && !was.includes(id))].slice(0, F.PHOTO_MAX); return String(ph) === String(now) ? null : { ph, ...(isMine(ed.k) ? { ax: [...(recOf(ed.k).ax || []), ...ph.filter(id => !now.includes(id))].filter(id => ph.includes(id)) } : {}) }; }
  const edDirty = () => JSON.stringify(edClean(ed.m)) !== JSON.stringify(edClean(ed.m0)), edSay = s => { $("edSay").textContent = s || ""; if (s) edSheet.scrollTop = 0; };
  let edT = null; const edKeep = () => { clearTimeout(edT); edT = setTimeout(() => { if (ed) store.set(EDK, { k: ed.k, sn: ed.sn, tr: ed.tr, m: ed.m, fresh: ed.fresh }); }, 300); }, edForget = () => { clearTimeout(edT); try { localStorage.removeItem(EDK); } catch (e) {} };
  // A reflection that was made into notes opens here; words alone open in the writing box, as before.
  function edOpen(k) {
    if (needSignIn(() => edOpen(k))) return; const n = vnOf(k); if (!n || vBusy(k) || vRec) return openEdit(k);
    const tr = nOf(k) !== n, shown = tr ? n.tr : n, m0 = edModel(shown, noteOf(k), phOf(edPk(k))), kept = store.get(EDK), again = !!kept && kept.k === k && kept.sn === snOf(k) && kept.tr === tr && !!kept.m.ph, inRefl = $("reader").open && lkSeg === "refl" && look() === 3;
    ed = { k, n, sn: snOf(k), tr, m0, m: again ? kept.m : JSON.parse(JSON.stringify(m0)), fresh: again && kept.fresh || [], up: 0, sent: null, dir: shown.lang === "ar" ? "rtl" : "ltr" };
    edSheet.showModal(); edDraw(); edSheet.scrollTop = 0; const at = inRefl && n.study && edSheet.querySelector("[data-pt=refl]"); if (at) at.scrollIntoView(); edSheet.focus({ preventScroll: true }); if (again) toast(et().back);
  }
  function edShut() { const k = ed.k, on = phOf(edPk(k)); ed.fresh.filter(id => !on.includes(id)).forEach(edPhGone); ed = null; edForget(); edSheet.close(); trShow(k); redrawDay(dayOf(k)); trSoon(); }
  function edLeave() {
    if (ed.busy) return; if (!edDirty() && !ed.up) return edShut(); const d = $("askSheet"), x = et();
    d.innerHTML = `<h3 id="askH">${esc(x.leave)}</h3><button type="button" class="solid vbtn" data-el="save">${esc(x.keep)}</button><button type="button" class="ghost vbtn" data-el="drop">${esc(x.drop)}</button>`; d.showModal(); d.focus();
  }
  // Every verse I wrote is looked up, so one that doesn't exist is never saved.
  async function edVerses() {
    const all = [...(ed.m.refl || []).flatMap((g, i) => g.saw.map((o, q) => [`refl.${i}.saw.${q}.ref`, o])), ...(ed.m.study ? ed.m.study.sections.map((o, i) => [`study.sections.${i}.ref`, o]) : [])].filter(([, o]) => !o.x), ar = ed.dir === "rtl";
    all.forEach(([, o]) => { o.ref = o.ref || { s: "", v: null }; o.ref.bad = false; if (!edNum(o.ref.s)) o.ref.v = null; }); const ask = all.filter(([, o]) => edNum(o.ref.s) && edNum(o.ref.s) !== edNum(edRef(o.ref.v, ar))); if (!ask.length) return true;
    const { verses } = await vApi("POST", null, { verses: ask.map(([, o]) => edNum(o.ref.s)) }); let bad = null;
    ask.forEach((a, q) => { const r = a[1].ref, v = verses[q]; if (v) { r.v = v; r.s = edRef(v, ar); } else { r.bad = true; bad = bad || a; } }); if (!bad) return true;
    edDraw(true); const e = edSheet.querySelector(`[data-v="${bad[0]}"]`); e.scrollIntoView({ block: "center" }); e.focus({ preventScroll: true }); return false;
  }
  async function edSave(then) {
    if (!ed || ed.busy) return; if (!edDirty() && !ed.up) { edShut(); if (then) then(); return; }
    const me = ed, b = $("edSave"), x = et(), gen = vGen, k = me.k, free = on => { me.busy = on; b.disabled = on; edSheet.querySelector(".edbody").inert = on; b.textContent = on ? x.saving : x.save; }; edSay(""); free(true);
    try {
      await me.sent; if (me !== ed) return; // the photos on their way
      if (!await edVerses()) { free(false); edKeep(); return; }
      const c = edClean(me.m), c0 = edClean(me.m0), own = c.own.slice(0, F.NOTE_MAX), words = own !== noteOf(k), strip = ({ own: _, ph: __, ...r }) => JSON.stringify(r), made = strip(c) !== strip(c0), empty = c.parts ? !c.parts.length : !c.refl.length && !c.study;
      if (empty && !own.trim()) { free(false); return edSay(x.eEmpty); }
      const pk = edPk(k), pics = edPh(), lost = pics ? phOf(pk).filter(id => !pics.ph.includes(id)) : [], one = pk === k ? pics : null; // one: in the same change as the words; another reflection of the day keeps its photos with the day
      if (pics && !one || pics && !made && !words) { vPatch(pk, pics); lost.forEach(edPhGone); }
      if (!made && !words) { edShut(); toast(x.saved); if (then) then(); return; }
      if (empty) { vnDrop(snOf(k)); vApi("DELETE", { id: snOf(k) }).catch(() => {}); vPatch(k, { note: own, sn: "", ...one }); }
      else {
        // Changed meanwhile (a translation or a topic arrived): what I didn't edit comes from the newer one.
        const cur = vnOf(k), side = n => n && (me.tr ? n.tr : n), now = cur && side(cur) && JSON.stringify(edTexts(side(cur))) === JSON.stringify(edTexts(side(me.n))) ? cur : { ...me.n, ...(cur && cur.tags ? { tags: cur.tags, mine: cur.mine } : {}) };
        const n = made ? edBuild(now, me.tr, c) : { ...now }; if (words) n.kept = vHash(F.mdPlain(own).trim()); // these notes stay, with the words as they are now
        if (!await vnSave(k, n, gen, null, { ...(words ? { note: own } : {}), ...one })) { free(false); return; }
      }
      if (one) lost.forEach(edPhGone); if (me !== ed) return; edShut(); toast(x.saved); if (then) then(); else if (words && !made && !isMine(k) && vCanMake(k)) vAskMake(k);
    } catch (e) { if (me === ed) { free(false); edSay(x.eNet); } }
  }
  const edFocus = p => { const e = edSheet.querySelector(`[data-p="${p}"],[data-p^="${p}."]`); if (e) { e.focus(); e.scrollIntoView({ block: "nearest" }); } };
  function edNew(what, p, at) { // at: right after this one
    const F0 = () => ({ s: "", f: -1 }), l = edAt(p), o = { sec: () => ({ heading: F0(), ref: { s: "", v: null }, observation: F0(), points: [F0()], apply: F0() }), live: () => ({ word: F0(), text: F0() }), idea: () => ({ saw: [{ ...F0(), ref: { s: "", v: null } }], me: [] }), part: () => ({ h: F0(), items: [{ ...F0(), k: "p" }] }), b: () => ({ ...F0(), k: "b" }), p: () => ({ ...F0(), k: "p" }), saw: () => ({ ...F0(), ref: { s: "", v: null } }), f: F0 }[what]();
    const i = at === undefined ? l.length : at + 1; l.splice(i, 0, o); edKeep(); edDraw(true); edFocus(`${p}.${i}`);
  }
  edSheet.addEventListener("input", e => {
    if (!ed) return; const a = e.target, p = a.dataset.p, v = a.dataset.v;
    if (a.id === "edOwn") ed.m.own = htmlToMd(a); else if (v) { const r = edAt(v); r.s = a.value; if (r.bad) { r.bad = false; a.removeAttribute("aria-invalid"); if (a.nextElementSibling) a.nextElementSibling.remove(); } } else if (p) edAt(p).s = a.tagName === "TEXTAREA" ? a.value : htmlToMd(a).replace(/\n+/g, " ");
    if (a.tagName === "TEXTAREA") { a.dir = edWay(a.value); edFit(a); } edKeep();
  });
  // Enter in a point begins the next one; in anything else it goes to the next field. Backspace in an empty point takes it away.
  edSheet.addEventListener("keydown", e => {
    const p = e.target.dataset && e.target.dataset.p; if (!ed || !p || e.isComposing || e.target.id === "edOwn") return; const m = edMany.exec(p);
    if (e.key === "Enter") { e.preventDefault(); if (m) return edNew(!m[2] ? "live" : m[2] === "items" ? edAt(p).k : m[2] === "saw" ? "saw" : "f", m[1], +m[3]); const l = [...edSheet.querySelectorAll("[data-p],[data-v]")].filter(q => q.offsetParent), n = l[l.indexOf(e.target) + 1]; if (n) n.focus(); else e.target.blur(); }
    else if (e.key === "Backspace" && m && m[2] && !edAt(p).s) { const l = edAt(m[1]); let q = +m[3] - 1; while (q >= 0 && l[q].x) q--; if (q < 0) return; e.preventDefault(); l.splice(+m[3], 1); edKeep(); edDraw(true); edFocus(`${m[1]}.${q}`); const a = document.activeElement; if (a.setSelectionRange) a.setSelectionRange(a.value.length, a.value.length); }
  });
  // A button beside the words leaves the keyboard where it is.
  edSheet.addEventListener("mousedown", e => { if (e.target.closest(".edpart button")) e.preventDefault(); });
  edSheet.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || !ed) return; const d = b.dataset;
    if (b.id === "edX") return edLeave(); if (b.id === "edSave") return edSave(); if (b.id === "edVoice") { const k = ed.k; return edSave(() => openEdit(k)); }
    if ("epa" in d) return edPick(); if (d.eph) { ed.m.ph = ed.m.ph.filter(id => id !== d.eph); edKeep(); edPhDraw(); return; }
    if (d.ea) return edNew(d.ea, d.to);
    if (d.ex || d.eu) { const p = d.ex || d.eu; edAt(p).x = !!d.ex; edKeep(); edDraw(true); const n = edSheet.querySelector(d.ex ? `[data-eu="${p}"]` : `[data-ex="${p}"]`); if (n) n.focus({ preventScroll: true }); }
  });
  edSheet.addEventListener("cancel", e => { e.preventDefault(); if (ed) edLeave(); });
  document.addEventListener("click", e => { const b = e.target.closest("[data-el]"); if (!b) return; $("askSheet").close(); if (b.dataset.el === "save") edSave(); else edShut(); });
  addEventListener("resize", () => { if (ed) edFitAll(); });
