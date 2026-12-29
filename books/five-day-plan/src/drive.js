  // ---------- the backup in my Google Drive (Kamel, 28 Dec 2026) ----------
  // api/_drive.js does the work, on the server: once a night, when the plan is opened, and 15 seconds after something changed.
  // This is the row in the menu, and the page taking in what I changed in the files. Shown to Kamel's own accounts first.
  const GDT = {
    en: { l: "Google Drive backup", on: "Turn on", stop: "Turn off", again: "Connect again", busy: "Backing up…", first: "The first backup is on its way.", at: d => `Backed up ${d}.`, open: "Open my folder", now: "Back up now", ok: "Google Drive is connected", gone: "The backup is off. My files stay in my Drive.", other: "I need to choose the same Google account I’m signed in with here.", no: "Google Drive isn’t connected. On Google’s page I need to tick the box for Drive.", got: n => n === 1 ? "One change came in from my Drive" : `${n} changes came in from my Drive`,
      reconnect: "Google Drive needs connecting again.", full: "My Google Drive is full, so the backup is waiting.", "api off": "The Drive API isn’t turned on yet in Google Cloud.", later: "The last backup didn’t finish. It tries again by itself.", long: "One file is longer than the app can hold. All of it stays in my Drive.",
      yes: "On", no0: "Off", wait: "Waiting", often: "Every night and each change", oftenH: "How often", okH: "Everything is backed up", offH: "The backup is off", offP: "My journal as files in my Drive, to read and change there.", waitH: "The backup is waiting", againH: "Google Drive needs connecting again", last: d => `Last backup: ${d}`, day: "today, ", end: "Turn off the backup", how: [["moon", "Every night", "Even if I don’t open the plan"], ["pen", "After each change", "In a few seconds"], ["open", "When I open the plan", "It also brings in what I changed in Drive"]] },
    ar: { l: "نسخة على Google Drive", on: "شغّل", stop: "اقفل", again: "وصّل تاني", busy: "بيتحفظ…", first: "أول نسخة بتتعمل دلوقتي.", at: d => `اتحفظ ${d}.`, open: "افتح الفولدر بتاعي", now: "احفظ دلوقتي", ok: "Google Drive اتوصّل", gone: "النسخ وقف. ملفاتي لسه عندي في Drive.", other: "محتاج أختار نفس حساب جوجل اللي داخل بيه هنا.", no: "Google Drive ما اتوصّلش. في صفحة جوجل محتاج أعلّم على المربع بتاع Drive.", got: n => n === 1 ? "فيه تعديل واحد جه من Drive" : `جه من Drive ${n} تعديلات`,
      reconnect: "محتاج أوصّل Google Drive تاني.", full: "مساحة Google Drive بتاعتي خلصت، والنسخ مستني.", "api off": "الـ Drive API لسه مش متفعّل في Google Cloud.", later: "آخر نسخة ما كملتش. هيجرّب تاني لوحده.", long: "فيه ملف أطول من اللي التطبيق يقدر يشيله. كله محفوظ في Drive.",
      yes: "شغّال", no0: "مقفول", wait: "مستني", often: "كل ليلة، وبعد كل تعديل", oftenH: "كل قد إيه", okH: "كل حاجة محفوظة", offH: "النسخ مقفول", offP: "كل اللي كتبته، ملفات في Drive أقراها وأعدّل فيها.", waitH: "النسخ مستني", againH: "محتاج أوصّل Google Drive تاني", last: d => `آخر نسخة: ${d}`, day: "النهارده، ", end: "اقفل النسخ", how: [["moon", "كل ليلة", "حتى لو ما فتحتش الخطة"], ["pen", "بعد كل تعديل", "في ثواني"], ["open", "لما أفتح الخطة", "وبيجيب اللي عدّلته في Drive"]] },
  };
  const GDK = "five-day-plan-drive"; let gdAllowed = false, gd = store.get(GDK), gdBusy = false, gdLast = 0, gdWait = null;
  const gdSet = r => { gd = r && r.on ? { on: true, last: r.last, folder: r.folder, err: r.err, long: r.long } : null; store.set(GDK, gd); };
  const gdApi = (method, body) => fetch("/api/five-day-plan-drive", { method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.status === 204 ? null : r.json(); });
  const gdWhen = (at, now = "") => { const d = new Date(at), day = F.iso(d) === F.iso(new Date()) ? now : new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short" }).format(d) + (lang === "ar" ? "، " : ", "); return day + new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", { hour: "numeric", minute: "2-digit" }).format(d); };
  // Its row in the menu, with how often it runs.
  const gdRow = () => { const x = GDT[lang]; return $("gdr").hidden ? "" : lkTo("gdr", "cloud", x.l, !gd ? x.no0 : gd.err ? x.wait : x.yes, gd && !gd.err, gd ? x.often : ""); };
  // Its page in the menu: does it work, how often, and what I can do.
  function gdPage(x, re) {
    const link = gd && /^[\w-]+$/.test(gd.folder || "") ? `<a class="lkb l" href="https://drive.google.com/drive/folders/${gd.folder}" target="_blank" rel="noopener">${esc(x.open)}</a>` : "", last = gd && gd.last ? x.last(gdWhen(gd.last, x.day)) : "";
    const [h, p] = !gd ? [x.offH, x.offP] : gdBusy ? [x.busy, last] : re ? [x.againH, last] : gd.err ? [x.waitH, x[gd.err]] : gd.last ? [x.okH, last + (gd.long ? ". " + x.long : "")] : [x.first, ""];
    return `${lkHero(gd && !gdBusy && !gd.err && gd.last ? "tick" : "cloud", h, p, gd && !gd.err)}<span class="label">${esc(x.oftenH)}</span><div class="lkg">${x.how.map(([i, l, s]) => `<div class="lkr">${lkRow(i, l, "", s)}</div>`).join("")}</div>${!gd || re ? `<button type="button" id="gdBtn" class="lkb go">${esc(re ? x.again : x.on)}</button>${link}` : `<button type="button" id="gdNow" class="lkb"${gdBusy ? " disabled" : ""}>${esc(x.now)}</button>${link}<button type="button" id="gdBtn" class="lkb q">${esc(x.end)}</button>`}`;
  }
  function gdDraw() { gdDraw0(); lkDayDraw(); }
  function gdDraw0() {
    const b = $("gdr"), x = GDT[lang]; b.hidden = !token || !gdAllowed || !state.on; if (b.hidden) { b.innerHTML = ""; b.dataset.s = ""; return; }
    const s = JSON.stringify([lang, gd, gdBusy, lkIn("gdr")]); if (b.dataset.s === s) return; b.dataset.s = s;
    const re = gd && gd.err === "reconnect", say = !gd ? "" : gdBusy ? x.busy : gd.err ? x[gd.err] : gd.last ? x.at(gdWhen(gd.last)) + (gd.long ? " " + x.long : "") : x.first;
    if (lkIn("gdr")) { b.innerHTML = gdPage(x, re); return; }
    b.innerHTML = `<div class="rmd"><span>${esc(x.l)}</span><span class="rc"><button type="button" id="gdBtn" class="${gd && !re ? "" : "go"}">${esc(re ? x.again : gd ? x.stop : x.on)}</button></span></div>${gd ? `<p class="rmdn" role="status">${esc(say)}</p><p class="rmdn">${esc(x.oftenH)}: ${esc(x.often)}</p><p class="rmdn gdl">${/^[\w-]+$/.test(gd.folder || "") ? `<a class="link" href="https://drive.google.com/drive/folders/${gd.folder}" target="_blank" rel="noopener">${esc(x.open)}</a>` : ""}${re ? "" : `<button type="button" class="link" id="gdNow"${gdBusy ? " disabled" : ""}>${esc(x.now)}</button>`}</p>` : ""}`;
  }
  // Backs up and takes in what I changed in Drive. Not more than twice a minute by itself.
  async function gdSync(force) {
    if (!token || !gdAllowed || gdBusy || !force && Date.now() - gdLast < 30000) return;
    clearTimeout(gdWait); gdBusy = !!gd; gdLast = Date.now(); gdDraw(); const tk = token;
    try { await queue; const r = await gdApi("POST", { sync: true }); if (tk !== token && !token) return; gdSet(r); if (r.changed) { await pull(); toast(GDT[lang].got(r.changed)); } } catch (e) { if (gd) gd = { ...gd, err: "later" }; }
    finally { gdBusy = false; gdDraw(); }
  }
  const gdSoon = () => { if (!gd || !gdAllowed) return; clearTimeout(gdWait); gdWait = setTimeout(() => gdSync(true), 15000); };
  function gdAllow(on) { gdAllowed = on === true; if (!gdAllowed) clearTimeout(gdWait); gdDraw(); gdSync(); }
  $("gdr").addEventListener("click", async e => {
    if (e.target.closest("#gdNow")) return gdSync(true);
    const b = e.target.closest("#gdBtn"); if (!b) return; b.disabled = true;
    try { if (gd && gd.err !== "reconnect") { await gdApi("DELETE"); gdSet(null); toast(GDT[lang].gone); } else { location.href = (await gdApi("POST", { connect: true })).url; return; } } catch (x) { toast(GDT[lang].later); }
    b.disabled = false; gdDraw();
  });
  // Back from Google's permission page.
  { const how = new URLSearchParams(location.search).get("drive"); if (how) { history.replaceState(null, "", location.pathname + location.hash); if (["ok", "other", "no"].includes(how)) setTimeout(() => toast(GDT[lang][how]), 600); } }
