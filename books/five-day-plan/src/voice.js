  // ---------- speak or write a reflection → tidied reflection + Study Notes (/api/five-day-plan-voice) ----------
  // The writing box keeps the raw words (typed, or written down from the recording). What is made from them is one
  // saved note per day: state.days[i].sn is its id. Open to everyone; making notes asks for sign-in first.
  const VT = {
    en: { rec: "Record", stop: "Stop", file: "Voice memo", make: "Make my notes", again: "Update my notes", retry: "Try again", study: "Write Study Notes",
      hint: "Speak or write, in Arabic, English or both. When you stop recording, your notes start by themselves.", ai: "To make notes, your words go to an AI service that does not train on them.", priv: "Privacy", recOn: "Listening. Tap Stop when you're done.", prep: "Preparing your recording…", hear: "Writing down what you said…", shape: "Making your notes and checking them against your words…", studying: "Writing your Study Notes, then checking them. A minute or two…",
      raw: "My own words", refl: "My reflection", notes: "Study Notes", unchecked: "The second check didn't run this time, so read it once yourself.", foot: "Study Notes open up your ideas, so not every word here is yours. Weigh them against Scripture.", added: "Words here that weren't in yours:", changed: "You changed your words after these notes were made.", day: n => `Open Day ${n}`,
      eMic: "The microphone is blocked. Allow it in your browser settings, or use a voice memo.", eNone: "I couldn't hear any speech in that recording.", eLong: "That recording is longer than 10 minutes. Please try a shorter one.", eRead: "This audio file couldn't be opened.", ePay: "This month's free AI credit has run out. Your words are saved, so you can make the notes later.", eBusy: "Many people are making notes right now. Your words are saved. Try again in a minute.", eLimit: "That's today's limit for making notes. Your words are saved, so you can go on tomorrow.", eFull: "This day's box is full, so the end of the recording didn't fit.", eNet: "That didn't go through. Your words are still here.", eStudy: "The Study Notes didn't come through. Your reflection is saved." },
    ar: { rec: "سجّل", stop: "وقّف", file: "تسجيل من عندك", make: "اعمل ملاحظاتي", again: "حدّث ملاحظاتي", retry: "جرّب تاني", study: "اكتب الـ Study Notes",
      hint: "اتكلم أو اكتب، بالعربي أو الإنجليزي أو الاتنين. لما توقّف التسجيل، ملاحظاتك بتبدأ لوحدها.", ai: "علشان الملاحظات تتعمل، كلامك بيروح لخدمة ذكاء اصطناعي مش بتتدرب عليه.", priv: "الخصوصية", recOn: "سامعك. دوس وقّف لما تخلص.", prep: "بنجهّز التسجيل…", hear: "بنكتب اللي قلته…", shape: "بنرتّب ملاحظاتك ونراجعها على كلامك…", studying: "بنكتب الـ Study Notes ونراجعها. دقيقة أو اتنين…",
      raw: "كلامي زي ما هو", refl: "تأملي", notes: "Study Notes", unchecked: "المراجعة التانية ما اشتغلتش المرة دي، فاقراه مرة بنفسك.", foot: "الـ Study Notes بتوسّع أفكارك، فمش كل كلمة هنا كلامك. راجعها على الكتاب المقدس.", added: "كلمات هنا ماكانتش في كلامك:", changed: "غيّرت كلامك بعد ما الملاحظات دي اتعملت.", day: n => `افتح يوم ${n}`,
      eMic: "المايك مقفول. اسمح بيه من إعدادات المتصفح، أو استخدم تسجيل من عندك.", eNone: "ماسمعتش كلام في التسجيل ده.", eLong: "التسجيل أطول من 10 دقايق. جرّب واحد أقصر.", eRead: "ملف الصوت ده ما اتفتحش.", ePay: "الرصيد المجاني للشهر ده خلص. كلامك محفوظ، وتقدر تعمل الملاحظات بعدين.", eBusy: "ناس كتير بتعمل ملاحظات دلوقتي. كلامك محفوظ. جرّب تاني بعد دقيقة.", eLimit: "وصلت لحد النهارده في عمل الملاحظات. كلامك محفوظ، وتقدر تكمّل بكرة.", eFull: "مربع اليوم ده اتملى، فآخر التسجيل ما دخلش.", eNet: "ما وصلش. كلامك لسه هنا.", eStudy: "الـ Study Notes ما وصلتش. تأملك محفوظ." } };
  // Labels inside the notes follow the language of the reflection, not the page's.
  const NL = { en: { sawIn: "What I saw in", saw: "What I saw", me: "For me", principle: "Kingdom Principle", apply: "In my life:", connect: n => `Connected to Day ${n}`, live: "Lord, help me live this out", question: "A question to think about" },
    ar: { sawIn: "اللي شفته في", saw: "اللي شفته", me: "ليا أنا", principle: "مبدأ الملكوت (Kingdom Principle)", apply: "تطبيقه على حياتي:", connect: n => `مرتبط بتأمل يوم ${n}`, live: "يارب ساعدني أعيش الكلام ده", question: "سؤال أفكر فيه" } };
  const VMIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  const VSTOP = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
  const vt = () => VT[lang], VMAX = 600, vnKey = id => "five-day-plan-sn-" + id;
  let vGen = 0, vRec = null; // vRec: the running recording { i, mr, t0 }
  const vJobs = new Map(), vnCache = new Map(), vnTried = new Set(); // day → { st, err, mp3 }; id → note
  const snOf = i => (state.days[i] && state.days[i].sn) || "";
  const strs = x => (Array.isArray(x) ? x : []).filter(s => typeof s === "string" && s);
  // A saved note is only trusted to be text: anything of another shape is dropped here.
  function vnClean(n) {
    if (!n || typeof n !== "object") return null;
    const S = x => typeof x === "string" ? x : "", ver = v => v && typeof v === "object" && /^[1-3]?[A-Z]{2,3}$/.test(v.code) && Number.isInteger(v.ch) ? { code: v.code, ch: v.ch, from: v.from | 0, to: v.to | 0, en: S(v.en), ar: S(v.ar), text: S(v.text) } : null;
    const s = n.study && typeof n.study === "object" ? n.study : null, saw = strs(n.saw);
    return { src: S(n.src), lang: n.lang === "ar" ? "ar" : "en", title: S(n.title), passage: S(n.passage), saw, me: strs(n.me), verses: saw.map((_, k) => ver((n.verses || [])[k])), added: strs(n.added), chapters: strs(n.chapters), checked: n.checked === true,
      study: s && S(s.principle) ? { lang: s.lang === "ar" ? "ar" : "en", title: S(s.title), principle: S(s.principle), question: S(s.question), checked: s.checked === true,
        sections: (Array.isArray(s.sections) ? s.sections : []).filter(Boolean).map(o => ({ heading: S(o.heading), verse: ver(o.verse), observation: S(o.observation), points: strs(o.points), apply: S(o.apply) })),
        live: (Array.isArray(s.live) ? s.live : []).filter(Boolean).map(o => ({ word: S(o.word), text: S(o.text) })), connect: s.connect && Number.isInteger(s.connect.day) && S(s.connect.text) ? { day: s.connect.day, text: s.connect.text } : null } : null };
  }
  const vnOf = i => { const id = snOf(i); if (!id) return null; if (!vnCache.has(id)) { const n = vnClean(store.get(vnKey(id))); if (n) vnCache.set(id, n); } return vnCache.get(id) || null; };
  const vnKeep = (id, n) => { vnCache.set(id, vnClean(n)); store.set(vnKey(id), n); };
  const vnDrop = id => { vnCache.delete(id); try { localStorage.removeItem(vnKey(id)); } catch (e) {} };
  const rawOf = i => F.mdPlain(noteOf(i)).trim();
  const vHash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36) + "-" + s.length; };

  const vApi = (method, q, body) => fetch("/api/five-day-plan-voice" + (q ? "?" + new URLSearchParams(q) : ""), {
    method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined,
  }).then(async r => {
    if (r.status === 204) return null;
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    if (r.status === 401) { token = null; syncMsg = "syncAgain"; renderSync(); }
    throw Object.assign(new Error(j.error || "HTTP " + r.status), { status: r.status, say: r.status === 402 ? "ePay" : j.error === "daily limit" ? "eLimit" : r.status === 429 ? "eBusy" : r.status === 422 ? "eNone" : r.status === 413 ? "eLong" : "eNet" });
  });
  // Notes made on another device: fetched once, kept on this one.
  async function loadNotes(days) {
    const ids = days.filter(i => snOf(i) && !vnOf(i)).map(snOf).filter(id => !vnTried.has(id)); if (!ids.length || !token) return;
    ids.forEach(id => vnTried.add(id)); let got = 0;
    for (let k = 0; k < ids.length; k += 40) {
      try { const { notes } = await vApi("GET", { ids: ids.slice(k, k + 40).join(",") }); for (const id of Object.keys(notes)) { vnKeep(id, notes[id]); got++; } }
      catch (e) { ids.slice(k, k + 40).forEach(id => vnTried.delete(id)); break; }
    }
    if (got) isNote(document.activeElement) ? renderNotes() : render();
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
  const vDir = l => `lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}"`;
  function reflHtml(n, print) {
    const ar = n.lang === "ar", L = NL[n.lang], sec = (h, items, vs, cls) => items.length ? `<h4 class="${cls}">${esc(h)}</h4><ul>${items.map((s, k) => `<li>${esc(s)}${vs && vs[k] ? verseHtml(vs[k], ar, print) : ""}</li>`).join("")}</ul>` : "";
    return `<div class="vnote" ${vDir(n.lang)}>${n.title ? `<h3>${esc(n.title)}</h3>` : ""}${sec(n.passage ? L.sawIn + " " + n.passage : L.saw, n.saw, n.verses, "")}${sec(L.me, n.me, null, "me")}</div>`;
  }
  function studyHtml(s, print) {
    const ar = s.lang === "ar", L = NL[s.lang];
    return `<div class="vnote study" ${vDir(s.lang)}>${s.title ? `<h3>${esc(s.title)}</h3>` : ""}<div class="principle"><h4 class="me">${esc(L.principle)}</h4><p>${esc(s.principle)}</p></div>
      ${s.sections.map((o, k) => `<section><h5>${k + 1}. ${esc(o.heading)}</h5>${o.verse ? verseHtml(o.verse, ar, print) : ""}${o.observation ? `<p>${esc(o.observation)}</p>` : ""}${o.points.length ? `<ul>${o.points.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${o.apply ? `<p><b>${esc(L.apply)}</b> ${esc(o.apply)}</p>` : ""}</section>`).join("")}
      ${s.connect ? `<section><h5>${esc(L.connect(s.connect.day))}</h5><p>${esc(s.connect.text)}</p>${print ? "" : `<button type="button" class="vref" data-goday="${s.connect.day - 1}" ${vDir(lang)}>${esc(vt().day(s.connect.day))}</button>`}</section>` : ""}
      ${s.live.length ? `<section><h5>${esc(L.live)}</h5><ul>${s.live.map(x => `<li>${x.word ? `<b>${esc(x.word)}:</b> ` : ""}${esc(x.text)}</li>`).join("")}</ul></section>` : ""}
      ${s.question ? `<section><h5>${esc(L.question)}</h5><p>${esc(s.question)}</p></section>` : ""}</div>`;
  }
  // The day's reflection, then its Study Notes. The raw words come before it, in the writing box or `rawHtml`.
  function notesHtml(i) {
    const n = vnOf(i); if (!n) return ""; const x = vt();
    return `<div class="vpanel"><span class="label">${esc(x.refl)}</span>${reflHtml(n)}${n.added.length || !n.checked ? `<p class="small vfoot">${esc([n.checked ? "" : x.unchecked, n.added.length ? x.added + " " + n.added.join(lang === "ar" ? "، " : ", ") : ""].filter(Boolean).join(" "))}</p>` : ""}</div>
      ${n.study ? `<div class="vpanel"><span class="label">${esc(x.notes)}</span>${studyHtml(n.study)}<p class="small vfoot">${esc(x.foot + (n.study.checked ? "" : " " + x.unchecked))}</p></div>` : ""}`;
  }
  const rawHtml = i => `<div class="rtext md" dir="auto">${F.mdToHtml(noteOf(i))}</div>`;
  // Reader: raw words folded on top when there are notes, then the notes. Without notes, the words as before.
  const readHtml = i => !vnOf(i) ? (noteOf(i).trim() ? rawHtml(i) : "") : (noteOf(i).trim() ? `<details class="vraw"><summary>${esc(vt().raw)}</summary>${rawHtml(i)}</details>` : "") + notesHtml(i);
  // Journal list: the tidied reflection and its Kingdom Principle, instead of the raw words.
  const listHtml = i => { const n = vnOf(i); if (!n) return noteOf(i).trim() ? `<div class="et md" dir="auto">${F.mdToHtml(noteOf(i))}</div>` : "";
    return `<div class="et">${reflHtml(n)}${n.study ? `<div class="vnote" ${vDir(n.study.lang)}><div class="principle"><h4 class="me">${esc(NL[n.study.lang].principle)}</h4><p>${esc(n.study.principle)}</p></div></div>` : ""}</div>`; };
  const vnText = i => { const n = vnOf(i); if (!n) return ""; const s = n.study; return [n.title, n.passage, ...n.saw, ...n.me, ...(s ? [s.title, s.principle, s.question, ...s.sections.flatMap(o => [o.heading, o.observation, ...o.points, o.apply]), ...s.live.map(o => o.word + " " + o.text)] : [])].join(" "); };
  // Export: the same three parts, as Markdown or for the printed booklet.
  function vnMd(i) {
    const n = vnOf(i); if (!n) return []; const L = NL[n.lang], s = n.study, out = [], ref = (v, ar) => v ? ` (${ar ? v.ar : v.en} ${v.ch}${v.from ? ":" + v.from + (v.to > v.from ? "-" + v.to : "") : ""})` : "";
    out.push(`### ${n.title || vt().refl}`, "", `**${n.passage ? L.sawIn + " " + n.passage : L.saw}**`, "", ...n.saw.map((x, k) => "- " + x + ref(n.verses[k], n.lang === "ar")), "");
    if (n.me.length) out.push(`**${L.me}**`, "", ...n.me.map(x => "- " + x), "");
    if (s) { const M = NL[s.lang], ar = s.lang === "ar"; out.push(`### Study Notes: ${s.title}`, "", `**${M.principle}**`, "", s.principle, "");
      s.sections.forEach((o, k) => out.push(`**${k + 1}. ${o.heading}**${ref(o.verse, ar)}`, "", ...(o.observation ? [o.observation, ""] : []), ...o.points.map(x => "- " + x), "", ...(o.apply ? [`**${M.apply}** ${o.apply}`, ""] : [])));
      if (s.connect) out.push(`**${M.connect(s.connect.day)}**`, "", s.connect.text, "");
      if (s.live.length) out.push(`**${M.live}**`, "", ...s.live.map(x => `- ${x.word ? `**${x.word}:** ` : ""}${x.text}`), "");
      if (s.question) out.push(`**${M.question}**`, "", s.question, ""); }
    return out;
  }
  const vnPrint = i => { const n = vnOf(i); return n ? reflHtml(n, true) + (n.study ? `<p class="r sn">STUDY NOTES</p>` + studyHtml(n.study, true) : "") : ""; };
  const VPRINT = ".vnote h3{font-size:18px;margin:14px 0 6px}.vnote h4{font-size:13px;margin:10px 0 2px;color:#666}.vnote h5{font-size:15px;margin:14px 0 2px}.vnote p{margin:4px 0}.vnote ul{margin:4px 0;padding-inline-start:22px}.vref{color:#0978be;font-size:13px}.principle{border-inline-start:3px solid #2EA8F5;padding-inline-start:12px;margin:8px 0}.sn{margin-top:18px}";

  // ---------- the controls under the writing box ----------
  function voiceBar(i) {
    const x = vt(), j = vJobs.get(i), on = vRec && vRec.i === i, busy = !!(j && !j.err), n = vnOf(i), raw = rawOf(i), stale = !!(n && raw && n.src !== vHash(raw));
    const msg = on ? x.recOn : j ? x[j.err || j.st] : stale ? x.changed : n || raw ? "" : x.hint;
    const b = (id, cls, inner, dis) => `<button type="button" class="${cls} vbtn" id="${id}" data-i="${i}"${dis ? " disabled" : ""}>${inner}</button>`;
    const act = on || busy ? "" : j && j.err && (j.mp3 || raw) && j.err !== "eMic" ? b("vRetry", "solid", esc(x.retry)) : raw && (!snOf(i) || stale) ? b("vMake", "solid", esc(n ? x.again : x.make)) : n && !n.study ? b("vStudy", "solid", esc(x.study)) : "";
    return `<div class="vrow">${busy ? "" : on ? b("vStop", "solid vrec", `${VSTOP}<span>${esc(x.stop)}</span><span class="num" id="vTime" dir="ltr">0:00</span>`) : b("vMic", act ? "ghost" : "solid", `${VMIC}<span>${esc(x.rec)}</span>`, !!vRec) + act + `<label class="ghost vfile">${esc(x.file)}<input type="file" id="vFile" data-i="${i}" accept="audio/*,.m4a,.mp3,.wav"></label>`}</div>
      <p class="small vmsg${j && j.err ? " bad" : ""}" role="status">${busy ? '<i class="vspin" aria-hidden="true"></i>' : ""}<span>${esc(msg)}</span></p>${n ? "" : `<p class="small vai">${esc(x.ai)} <a href="/privacy">${esc(x.priv)}</a></p>`}`;
  }
  const voiceHtml = i => GOOGLE_CLIENT_ID ? `<div class="vx" id="vx" data-i="${i}">${voiceBar(i)}</div>` : "";
  const notesBox = i => `<div id="vn" data-i="${i}">${notesHtml(i)}</div>`;
  function renderVoice() { const e = $("vx"); if (e) e.innerHTML = voiceBar(+e.dataset.i); }
  function renderNotes() { const e = $("vn"); if (e) e.innerHTML = notesHtml(+e.dataset.i); renderVoice(); }
  const job = (i, j) => { if (j) vJobs.set(i, j); else vJobs.delete(i); renderVoice(); };
  const shownDay = () => { const e = $("vx"); return view === "today" && e ? +e.dataset.i : -1; };

  // ---------- recording ----------
  async function vStart(i) {
    if (vRec || needSignIn(() => vStart(i))) return;
    vRec = { i }; vJobs.delete(i); renderVoice();
    const stopAll = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stopAll.push(() => stream.getTracks().forEach(x => x.stop()));
      const mr = new MediaRecorder(stream), chunks = [], t0 = performance.now();
      if (navigator.wakeLock) navigator.wakeLock.request("screen").then(l => { if (vRec && vRec.mr === mr) stopAll.push(() => l.release().catch(() => {})); else l.release(); }).catch(() => {});
      const tick = setInterval(() => { const s = (performance.now() - t0) / 1000, e = $("vTime"); if (e) e.textContent = Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); if (s >= VMAX - 1) vStop(); }, 250);
      stopAll.push(() => clearInterval(tick));
      mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = () => { stopAll.forEach(f => f()); vRec = null; vTake(i, new Blob(chunks, { type: mr.mimeType })); };
      vRec = { i, mr }; mr.start(1000); renderVoice();
    } catch (e) { stopAll.forEach(f => f()); vRec = null; job(i, { err: "eMic" }); }
  }
  const vStop = () => { if (vRec && vRec.mr && vRec.mr.state !== "inactive") vRec.mr.stop(); };
  let lameP = null;
  const lame = () => lameP || (lameP = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/five-day-plan/voice-lame.js"; s.onload = ok; s.onerror = () => { lameP = null; s.remove(); no(new Error("lame")); }; document.head.appendChild(s); }));
  // Any recording → 16 kHz mono 32 kbps MP3: small enough to send, and the speech service reads it.
  async function vEncode(blob) {
    try { await lame(); } catch (e) { throw Object.assign(e, { say: "eNet" }); }
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = await new Off(1, 1, 16000).decodeAudioData(await blob.arrayBuffer());
    if (a.duration > VMAX + 1) throw Object.assign(new Error("long"), { say: "eLong" });
    const chans = Array.from({ length: a.numberOfChannels }, (_, c) => a.getChannelData(c)), enc = new window.lamejs.Mp3Encoder(1, a.sampleRate, 32), out = [], N = 1152;
    for (let k = 0; k < a.length; k += N) {
      const n = Math.min(N, a.length - k), pcm = new Int16Array(n);
      for (let m = 0; m < n; m++) { let v = 0; for (const c of chans) v += c[k + m]; pcm[m] = Math.max(-1, Math.min(1, v / chans.length)) * 32767; }
      const b = enc.encodeBuffer(pcm); if (b.length) out.push(b);
      if (k % (N * 400) === 0) await new Promise(r => setTimeout(r));
    }
    const end = enc.flush(); if (end.length) out.push(end);
    return new Blob(out, { type: "audio/mpeg" });
  }
  const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = no; r.readAsDataURL(blob); });

  // ---------- recording → words → notes ----------
  // The recording stays only in memory (job.mp3 or job.blob) until its words are written down, so a failed step can be tried again.
  async function vTake(i, blob) {
    if (needSignIn(() => vTake(i, blob))) { job(i, { err: "eNet", mp3: { blob } }); return; }
    const gen = vGen; let mp3 = blob.mp3 || null; job(i, { st: "prep" });
    try {
      if (!mp3) mp3 = await vEncode(blob.blob || blob);
      if (gen !== vGen) return; job(i, { st: "hear" });
      const { transcript } = await vApi("POST", null, { audio: await b64(mp3) });
      if (gen !== vGen) return;
      const old = noteOf(i).trim(), all = (old ? old + "\n\n" : "") + transcript;
      delete drafts[i]; vPatch(i, { note: all.slice(0, F.NOTE_MAX) }); reflOpen.add(i);
      vJobs.set(i, { st: "shape" });
      if (shownDay() === i) renderToday();
      if (all.length > F.NOTE_MAX) toast(vt().eFull);
      vMake(i);
    } catch (e) { if (gen === vGen) job(i, { err: e.say || "eRead", mp3: ["eNet", "ePay", "eLimit", "eBusy"].includes(e.say) ? (mp3 ? { mp3 } : { blob: blob.blob || blob }) : null }); }
  }
  const vPatch = (i, p) => { state.days[i] = { ...(state.days[i] || { done: false, note: "" }), ...p, t: Date.now() }; state = F.cleanState(state); save(); };
  // Saves the note, points the day at it, then removes the one it replaces.
  async function vnSave(i, n, gen) {
    const { id } = await vApi("POST", null, { note: n }); if (gen !== vGen) { vApi("DELETE", { id }).catch(() => {}); return false; }
    const old = snOf(i); vnKeep(id, n); vPatch(i, { sn: id });
    if (old) { vnDrop(old); vApi("DELETE", { id: old }).catch(() => {}); }
    return true;
  }
  const bare = s => s.replace(/[\u2066\u2069]/g, "");
  async function vMake(i) {
    if (needSignIn(() => vMake(i))) return;
    const raw = rawOf(i), gen = vGen; if (!raw) return job(i);
    job(i, { st: "shape" });
    try {
      const n = await vApi("POST", null, { transcript: raw, reading: bare(otP(i) + " · " + ntP(i)) }); if (gen !== vGen) return;
      if (!await vnSave(i, { ...n, src: vHash(raw), study: null }, gen)) return;
      job(i); vnShow(i); vStudy(i, raw);
    } catch (e) { if (gen === vGen) job(i, { err: e.say || "eNet" }); }
  }
  async function vStudy(i, words) {
    if (needSignIn(() => vStudy(i, words))) return;
    const n = vnOf(i), gen = vGen, transcript = words || rawOf(i); if (!n) return;
    job(i, { st: "studying" });
    // Other days' reflections, newest first: a second source, used only where two lessons truly meet.
    const others = jIds().filter(k => k !== i && rawOf(k)).slice(0, 12).map(k => { const o = vnOf(k); return { day: k + 1, passage: bare((o && o.passage) || otP(k) + " · " + ntP(k)), text: (o ? [...o.saw, ...o.me].join(" ") : rawOf(k)).slice(0, 800) }; });
    try {
      const study = await vApi("POST", null, { study: { transcript, saw: n.saw, chapters: n.chapters, others } }); if (gen !== vGen) return;
      if (!await vnSave(i, { ...n, study }, gen)) return;
      job(i); vnShow(i);
    } catch (e) { if (gen === vGen) job(i, { err: ["ePay", "eLimit", "eBusy"].includes(e.say) ? e.say : "eStudy", study: true }); }
  }
  // Never redraw the writing box while they type in it.
  const vnShow = i => { if (shownDay() === i) renderNotes(); if (view === "journal") renderJournal(); };
  function vRetry(i) {
    const j = vJobs.get(i) || {}, n = vnOf(i);
    if (j.mp3) vTake(i, j.mp3); else if (j.study && n && n.src === vHash(rawOf(i))) vStudy(i); else vMake(i);
  }
  function voiceReset() { vGen++; vStop(); Object.values(state.days).forEach(d => { if (d.sn) vnDrop(d.sn); }); vJobs.clear(); vnCache.clear(); vnTried.clear(); if (token) vApi("DELETE", { all: "1" }).catch(() => {}); }
  // Pressing a button here must not take the focus out of the writing box first: that redraws the day and loses the press.
  document.addEventListener("mousedown", e => { if (e.target.closest(".vbtn")) e.preventDefault(); });
  document.addEventListener("click", e => {
    const g = e.target.closest("[data-goday]"); if (g) { const r = $("reader"); if (r.open) r.close(); selDay = +g.dataset.goday; stripMove = "center"; go("today"); window.scrollTo({ top: 0 }); return; }
    const b = e.target.closest(".vbtn"); if (!b) return; const i = +b.dataset.i, a = document.activeElement; if (isNote(a)) a.blur();
    ({ vMic: vStart, vStop, vMake, vStudy: k => vStudy(k), vRetry })[b.id](i);
  });
  document.addEventListener("change", e => { if (e.target.id !== "vFile" || !e.target.files.length) return; const f = e.target.files[0], i = +e.target.dataset.i; e.target.value = ""; vTake(i, f); });
