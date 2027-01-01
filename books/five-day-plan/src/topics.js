  // ---------- topics: the thread that joins reflections across the Bible ----------
  // Kamel (24 Dec 2026): "auto generate some key words tags that I can filter by later in the journal page to connect the dots
  // of what I learn from the word of God". He picked "G3, The thread", and asked that nothing on the phone looks bulky: words
  // instead of filled buttons, a hairline and small dots. A note's topics are ids from F.TOPICS, or "~word" for one written by hand.
  const TP = { en: { list: "Reflections", top: "Topics", n: k => `${k === 1 ? "1 reflection" : k + " reflections"}, in Bible order`, also: "Often found together with", edit: "Edit topics", add: "Add topics", done: "Done", find: "Find a topic, or write my own", own: w => `Add “${w}”`, rm: w => `Remove ${w}`, of: "Topics of this reflection", full: "Eight topics is the most for one reflection." },
    ar: { list: "التأملات", top: "المواضيع", n: k => `${k === 1 ? "تأمل واحد" : k === 2 ? "تأملين" : k < 11 ? k + " تأملات" : k + " تأمل"}، بترتيب الكتاب المقدس`, also: "بييجي كتير مع", edit: "عدّل المواضيع", add: "ضيف مواضيع", done: "تمام", find: "أدوّر على موضوع، أو أكتب موضوع من عندي", own: w => `ضيف «${w}»`, rm: w => `امسح ${w}`, of: "مواضيع التأمل ده", full: "آخرها تمن مواضيع للتأمل الواحد." } };
  const tp = () => TP[lang], tagName = k => k[0] === "~" ? k.slice(1) : F.TOPICS[k][lang === "ar" ? 1 : 0];
  const tagWant = new Map(), tagSaving = new Set(); // what they just changed, until it is saved
  const tagsOf = k => tagWant.get(k) || (vnOf(k) || {}).tags || [];
  let jTop = false, jt = "", tagEdit = null;
  const tagCount = ks => { const c = new Map(); ks.forEach(k => tagsOf(k).forEach(x => c.set(x, (c.get(x) || 0) + 1))); const o = Object.keys(F.TOPICS), at = x => (o.indexOf(x) + 1 || 999); return [...c].sort((a, b) => b[1] - a[1] || at(a[0]) - at(b[0])); };
  // Where a reflection stands in the Bible: its main chapter, then its first verse there.
  function bibleAt(k) {
    const n = vnOf(k), [code, ch] = (n && n.chapters[0] || "").split(" "), v = n && n.verses.find(x => x && x.code === code && x.ch === +ch), b = USFM.indexOf(code);
    if (b >= 0) return b * 1e6 + ch * 1e3 + (v ? v.from : 0);
    const f = n && n.verses.find(Boolean); return f ? USFM.indexOf(f.code) * 1e6 + f.ch * 1e3 + f.from : 1e9 + k;
  }
  const threadOf = x => allRefs().filter(k => tagsOf(k).includes(x)).sort((a, b) => bibleAt(a) - bibleAt(b) || a - b);
  const topicWord = (x, n, at) => `<button type="button" class="tw" data-${at}="${esc(x)}"${at === "jt" ? ` aria-pressed="${jt === x}"` : ""} dir="${dirOf(tagName(x))}">${esc(tagName(x))}${n ? ` <span class="num">${n}</span>` : ""}</button>`;
  // Under the Journal's title: the list, or the topics. Topics take the list's place, with the thread of the chosen one.
  function drawTopics() {
    const all = tagCount(allRefs()), seg = $("jSeg"), x = tp(); seg.hidden = !all.length || jFold !== "bible"; if (seg.hidden) jTop = false; // topics join Bible reflections
    seg.innerHTML = !seg.hidden ? [["", x.list], ["1", x.top]].map(([v, l]) => `<button type="button" data-jtop="${v}" aria-pressed="${jTop === !!v}">${esc(l)}</button>`).join("") : "";
    if (!jTop) return;
    $("jFind").hidden = true; if (look()) $("jSz").innerHTML = "";
    if (!all.some(([k]) => k === jt)) jt = all[0][0];
    const ks = threadOf(jt), also = tagCount(ks).filter(([k]) => k !== jt).slice(0, 8), row = $("jtRow"), keep = row ? row.scrollLeft : 0;
    $("journal").innerHTML = `<div class="twr" id="jtRow" role="group" aria-label="${esc(x.top)}">${all.map(([k, n]) => topicWord(k, n, "jt")).join("")}</div>
      <h3 class="thh" dir="${dirOf(tagName(jt))}">${esc(tagName(jt))}</h3><p class="small thn">${esc(x.n(ks.length))}</p>
      <ol class="thr">${ks.map((k, i) => { const o = lookItem(k); return `<li style="--i:${Math.min(i, 8)}"><button type="button" data-th="${k}" dir="${dirOf(o.title)}"><small>${esc(o.where)}</small><b>${esc(o.title)}</b>${o.line ? `<span>${esc(o.line)}</span>` : ""}</button></li>`; }).join("")}</ol>
      ${also.length ? `<div class="tha"><p class="small">${esc(x.also)}</p><div class="tws">${also.map(([k, n]) => topicWord(k, n, "jt2")).join("")}</div></div>` : ""}`;
    const r = $("jtRow"), on = r.querySelector('[aria-pressed="true"]'); r.scrollLeft = keep; const a = on.getBoundingClientRect(), b = r.getBoundingClientRect(); if (a.left < b.left + 20 || a.right > b.right - 20) r.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
  }
  // ---------- the topics of one reflection, at its foot ----------
  const tagsOn = k => { const n = vnOf(k); return !!(n && GOOGLE_CLIENT_ID && !vBusy(k) && (n.tags || tagWant.has(k))); };
  const tagWord = k => tagsOn(k) && tagEdit !== k ? (tagsOf(k).length ? tp().edit : tp().add) : ""; // for the card's three dots
  function tagBar(k, foot) { // foot: on a card, one line that slides; "Edit topics" is behind its three dots
    const x = tp(), ts = tagsOf(k); if (!tagsOn(k) || foot && !ts.length && tagEdit !== k) return "";
    if (tagEdit !== k) return `<div class="tags" data-k="${k}" dir="${lang === "ar" ? "rtl" : "ltr"}" role="group" aria-label="${esc(x.of)}">${ts.map(t => topicWord(t, 0, "tg")).join("")}${foot ? "" : `<button type="button" class="tw tge" data-tge="${k}">${esc(ts.length ? x.edit : x.add)}</button>`}</div>`;
    return `<div class="tags on" data-k="${k}" dir="${lang === "ar" ? "rtl" : "ltr"}" role="group" aria-label="${esc(x.of)}">${ts.map(t => `<button type="button" class="tw" data-tgx="${esc(t)}" aria-label="${esc(x.rm(tagName(t)))}">${esc(tagName(t))} <span aria-hidden="true">×</span></button>`).join("")}<button type="button" class="tw tge" data-tge="${k}">${esc(x.done)}</button>
      ${ts.length < F.TAG_MAX ? `<input type="text" class="tgi" maxlength="30" autocomplete="off" enterkeyhint="done" placeholder="${esc(x.find)}" aria-label="${esc(x.find)}"><div class="tws tgs">${tagHints(k, "")}</div>` : `<p class="small">${esc(x.full)}</p>`}</div>`;
  }
  // The topics already used come first; typing finds one in either language, or offers what was typed.
  function tagHints(k, q) {
    const has = tagsOf(k), used = tagCount(allRefs()).map(x => x[0]), w = q.trim().replace(/\s+/g, " ").toLowerCase(), names = t => t[0] === "~" ? [t.slice(1)] : F.TOPICS[t];
    const all = [...new Set([...used, ...Object.keys(F.TOPICS)])].filter(t => !has.includes(t)), hit = all.filter(t => !w || names(t).some(s => s.toLowerCase().includes(w))).slice(0, w ? 8 : 10);
    const same = [...has, ...all].some(t => names(t).some(s => s.toLowerCase() === w));
    return hit.map(t => topicWord(t, 0, "tga")).join("") + (w && !same ? `<button type="button" class="tw own" data-tga="${esc("~" + q.trim().replace(/\s+/g, " "))}">${esc(tp().own(q.trim()))}</button>` : "");
  }
  function tagSet(k, l) { if (needSignIn(() => {})) return; tagWant.set(k, F.cleanTags(l)); trShow(k); if (view === "journal") renderJournal(); tagSave(k); }
  async function tagSave(k) {
    if (tagSaving.has(k)) return; tagSaving.add(k); const gen = vGen;
    try {
      while (gen === vGen && tagWant.has(k) && vnOf(k)) { const w = tagWant.get(k); if (!await vnSave(k, { ...vnOf(k), tags: w, mine: true }, gen)) break; if (tagWant.get(k) === w) tagWant.delete(k); }
    } catch (e) { if (gen === vGen) { tagWant.delete(k); trShow(k); if (view === "journal") renderJournal(); toast(vt().eNet); } }
    tagSaving.delete(k);
  }
  // Made by themselves, once for each reflection, also for those from before. What someone chose is never replaced.
  const tgId = k => "tg-" + snOf(k), tgNeeds = k => { const n = vnOf(k); return !!(n && !n.tags && n.saw.length + n.me.length) && !tagWant.has(k) && !vBusy(k) && !trJobs.has(k) && !(k in drafts) && edit.get(dayOf(k)) !== k && ((store.get(TRF) || {})[tgId(k)] || 0) < 2; };
  async function vTag(k) {
    const n = vnOf(k), gen = vGen, s = n.study;
    try {
      const { tags } = await vApi("POST", null, { tags: { lines: [n.title, n.passage, ...n.saw, ...n.me, ...(s ? [s.principle, ...s.sections.map(o => o.heading)] : [])].filter(Boolean) } }); if (gen !== vGen || vnOf(k) !== n || tagWant.has(k)) return;
      if (await vnSave(k, { ...n, tags: F.cleanTags(tags) || [], mine: false }, gen)) { trShow(k); if (view === "journal" && !$("reader").open) renderJournal(); }
    } catch (e) { return e.say || "eNet"; }
  }
  const openTopic = x => { const r = $("reader"); if (r.open) r.close(); tagEdit = null; foldSet("bible"); jTop = true; jt = x; go("journal"); window.scrollTo(0, 0); };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-jtop],[data-jt],[data-jt2],[data-th],[data-tg],[data-tge],[data-tgx],[data-tga]"); if (!b) return; const d = b.dataset, box = b.closest(".tags"), k = box ? +box.dataset.k : +d.tge;
    const inRead = !box && $("reader").open, back = s => { const n = (inRead ? $("reader") : box && box.closest("#reader") || document).querySelector(`.tags[data-k="${k}"] ${s}`); if (n) n.focus({ preventScroll: true }); };
    if (d.jtop !== undefined) { jTop = !!d.jtop; renderJournal(); document.querySelector(`[data-jtop="${d.jtop}"]`).focus({ preventScroll: true }); }
    else if (d.jt || d.jt2) { jt = d.jt || d.jt2; renderJournal(); if (d.jt2) window.scrollTo(0, 0); $("jtRow").querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); }
    else if (d.th) { const l = threadOf(jt).reverse(); rIds = look() ? l : [...new Set(l.map(dayOf))]; rAt = rIds.indexOf(look() ? +d.th : dayOf(+d.th)); const r = $("reader"); if (!r.open) r.showModal(); renderReader(); }
    else if (d.tg) openTopic(d.tg);
    else if (d.tge) { tagEdit = tagEdit === k ? null : k; trShow(k); if (view === "journal" && !$("reader").open) renderJournal(); back(".tge"); if (inRead) { const e = $("reader").querySelector(".tags.on"); if (e) e.scrollIntoView({ block: "center" }); } }
    else if (d.tgx) { tagSet(k, tagsOf(k).filter(t => t !== d.tgx)); back(".tge"); }
    else if (d.tga) { tagSet(k, [...tagsOf(k), d.tga]); back(".tge"); }
  });
  document.addEventListener("input", e => { if (e.target.matches(".tgi")) { const b = e.target.closest(".tags"); b.querySelector(".tgs").innerHTML = tagHints(+b.dataset.k, e.target.value); } });
  document.addEventListener("keydown", e => { if (e.key !== "Enter" || !e.target.matches || !e.target.matches(".tgi")) return; e.preventDefault(); const f = e.target.value.trim() && e.target.closest(".tags").querySelector(".tgs button"); if (f) f.click(); });
