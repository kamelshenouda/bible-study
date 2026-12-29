  // ---------- the backup in my Google Drive (Kamel, 28 Dec 2026) ----------
  // api/_drive.js does the work, on the server: once a night, when the plan is opened, and 15 seconds after something changed.
  // This is the row in the menu, and the page taking in what I changed in the files. Shown to Kamel's own accounts first.
  const GDT = {
    en: { l: "Google Drive backup", on: "Turn on", stop: "Turn off", again: "Connect again", busy: "Backing up…", first: "The first backup is on its way.", at: d => `Backed up ${d}.`, open: "Open my folder", now: "Back up now", ok: "Google Drive is connected", gone: "The backup is off. My files stay in my Drive.", other: "I need to choose the same Google account I’m signed in with here.", no: "Google Drive isn’t connected. On Google’s page I need to tick the box for Drive.", got: n => n === 1 ? "One change came in from my Drive" : `${n} changes came in from my Drive`,
      reconnect: "Google Drive needs connecting again.", full: "My Google Drive is full, so the backup is waiting.", "api off": "The Drive API isn’t turned on yet in Google Cloud.", later: "The last backup didn’t finish. It tries again by itself.", long: "One file is longer than the app can hold. All of it stays in my Drive." },
    ar: { l: "نسخة على Google Drive", on: "شغّل", stop: "اقفل", again: "وصّل تاني", busy: "بيتحفظ…", first: "أول نسخة بتتعمل دلوقتي.", at: d => `اتحفظ ${d}.`, open: "افتح الفولدر بتاعي", now: "احفظ دلوقتي", ok: "Google Drive اتوصّل", gone: "النسخ وقف. ملفاتي لسه عندي في Drive.", other: "محتاج أختار نفس حساب جوجل اللي داخل بيه هنا.", no: "Google Drive ما اتوصّلش. في صفحة جوجل محتاج أعلّم على المربع بتاع Drive.", got: n => n === 1 ? "فيه تعديل واحد جه من Drive" : `جه من Drive ${n} تعديلات`,
      reconnect: "محتاج أوصّل Google Drive تاني.", full: "مساحة Google Drive بتاعتي خلصت، والنسخ مستني.", "api off": "الـ Drive API لسه مش متفعّل في Google Cloud.", later: "آخر نسخة ما كملتش. هيجرّب تاني لوحده.", long: "فيه ملف أطول من اللي التطبيق يقدر يشيله. كله محفوظ في Drive." },
  };
  const GDK = "five-day-plan-drive"; let gdAllowed = false, gd = store.get(GDK), gdBusy = false, gdLast = 0, gdWait = null;
  const gdSet = r => { gd = r && r.on ? { on: true, last: r.last, folder: r.folder, err: r.err, long: r.long } : null; store.set(GDK, gd); };
  const gdApi = (method, body) => fetch("/api/five-day-plan-drive", { method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.status === 204 ? null : r.json(); });
  const gdWhen = at => { const d = new Date(at), day = F.iso(d) === F.iso(new Date()) ? "" : new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short" }).format(d) + (lang === "ar" ? "، " : ", "); return day + new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", { hour: "numeric", minute: "2-digit" }).format(d); };
  function gdDraw() {
    const b = $("gdr"), x = GDT[lang]; b.hidden = !token || !gdAllowed || !state.on; if (b.hidden) { b.innerHTML = ""; b.dataset.s = ""; return; }
    const s = JSON.stringify([lang, gd, gdBusy]); if (b.dataset.s === s) return; b.dataset.s = s;
    const re = gd && gd.err === "reconnect", say = !gd ? "" : gdBusy ? x.busy : gd.err ? x[gd.err] : gd.last ? x.at(gdWhen(gd.last)) + (gd.long ? " " + x.long : "") : x.first;
    b.innerHTML = `<div class="rmd"><span>${esc(x.l)}</span><span class="rc"><button type="button" id="gdBtn" class="${gd && !re ? "" : "go"}">${esc(re ? x.again : gd ? x.stop : x.on)}</button></span></div>${gd ? `<p class="rmdn" role="status">${esc(say)}</p><p class="rmdn gdl">${/^[\w-]+$/.test(gd.folder || "") ? `<a class="link" href="https://drive.google.com/drive/folders/${gd.folder}" target="_blank" rel="noopener">${esc(x.open)}</a>` : ""}${re ? "" : `<button type="button" class="link" id="gdNow"${gdBusy ? " disabled" : ""}>${esc(x.now)}</button>`}</p>` : ""}`;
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
