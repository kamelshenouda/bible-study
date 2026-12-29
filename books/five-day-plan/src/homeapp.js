  // ---------- the Home Screen app: no internet, colours, and the daily reminder (Kamel, 25 Dec 2026) ----------
  const RMT = {
    en: { l: "My daily reminder", off: "Off", on: "Turn on", stop: "Turn off", at: "Reminder time", note: at => `Around ${at} every day, with what I have to read. Nothing if I already read it.`, ios: "To get a daily reminder, add this page to my Home Screen: Share, then Add to Home Screen.", no: "Notifications are blocked for this app. I can allow them in the phone’s settings.", err: "The reminder couldn’t be saved. I can try again.", done: "My reminder is on", gone: "My reminder is off", onH: at => `Around ${at} every day`, onP: "With what I have to read. Nothing if I already read it.", offH: "The reminder is off", offP: "One message a day, with what I have to read.", time: "Time", end: "Turn off the reminder" },
    ar: { l: "التذكير اليومي", off: "مقفول", on: "شغّل", stop: "اقفل", at: "معاد التذكير", note: at => `كل يوم حوالي ${at}، وفيه اللي عليّ أقراه. ولو قريته خلاص مش هيوصلني حاجة.`, ios: "علشان يوصلني تذكير كل يوم، أضيف الصفحة دي لشاشة الموبايل: مشاركة، وبعدين إضافة إلى الشاشة الرئيسية.", no: "الإشعارات مقفولة للتطبيق ده. أقدر أفتحها من إعدادات الموبايل.", err: "التذكير ماتحفظش. أقدر أجرّب تاني.", done: "التذكير اتفعّل", gone: "التذكير اتقفل", onH: at => `كل يوم حوالي ${at}`, onP: "وفيه اللي عليّ أقراه. ولو قريته خلاص مش هيوصلني حاجة.", offH: "التذكير مقفول", offP: "رسالة واحدة كل يوم، فيها اللي عليّ أقراه.", time: "الساعة", end: "اقفل التذكير" },
  };
  const RMK = "five-day-plan-remind", installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const isIos = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const canPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  let rmBusy = false, rmChecked = false, rmQ = Promise.resolve();
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Cairo";
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("/five-day-plan/sw.js", { scope: "/five-day-plan/" }).catch(() => {});
  addEventListener("online", () => pull());

  // The phone's own bar takes the page's colour; the name under the icon follows the language it was added in.
  function homeLook() {
    document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#0a0a0b" : "#fcfcfd";
    document.querySelector('meta[name="apple-mobile-web-app-title"]').content = lang === "ar" ? "الخمس أيام" : "Five-Day";
    rmDraw(); rmCheck();
  }
  const rmGet = () => { const r = store.get(RMK); return r && /^\d\d:\d\d$/.test(r.at) ? r : null; };
  const rmTime = at => new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(2026, 0, 1, +at.slice(0, 2), +at.slice(3)));
  const rmOn = () => canPush && Notification.permission !== "denied" && rmGet();
  // Its row in the menu, and its page there.
  const rmRow = () => { const x = RMT[lang], r = rmOn(); return $("rmd").hidden ? "" : lkTo("rmd", "bell", x.l, r ? rmTime(r.at) : x.off, !!r); };
  function rmPage(x, on, blocked) {
    const r = rmGet(); if (!canPush || blocked) return lkHero("bell", x.offH, canPush ? x.no : x.ios);
    return `${lkHero("bell", on ? x.onH(rmTime(r.at)) : x.offH, on ? x.onP : x.offP, on)}<div class="lkg"><div class="lkr">${lkRow("time", x.time, `<input type="time" id="rmAt" required value="${on ? r.at : "07:00"}" aria-label="${esc(x.at)}"${rmBusy ? " disabled" : ""}>`)}</div></div><button type="button" id="rmBtn" class="lkb ${on ? "q" : "go"}"${rmBusy ? " disabled" : ""}>${esc(on ? x.end : x.on)}</button>`;
  }
  function rmDraw() { rmDraw0(); lkDayDraw(); }
  function rmDraw0() {
    const b = $("rmd"), x = RMT[lang], r = rmGet(), blocked = canPush && Notification.permission === "denied";
    b.hidden = !token || !state.on || !canPush && !(isIos && !installed); if (b.hidden) { b.innerHTML = ""; b.dataset.s = ""; return; }
    const on = r && !blocked, s = [lang, canPush, blocked, on && r.at, rmBusy, lkIn("rmd")].join("|"); if (b.dataset.s === s) return; b.dataset.s = s;
    if (lkIn("rmd")) { b.innerHTML = rmPage(x, on, blocked); return; }
    b.innerHTML = !canPush ? `<p class="rmdn">${esc(x.ios)}</p>`
      : `<div class="rmd"><span>${esc(x.l)}</span><span class="rc">${blocked ? esc(x.off) : `<input type="time" id="rmAt" required value="${on ? r.at : "07:00"}" aria-label="${esc(x.at)}"${rmBusy ? " disabled" : ""}><button type="button" id="rmBtn" class="${on ? "" : "go"}"${rmBusy ? " disabled" : ""}>${esc(on ? x.stop : x.on)}</button>`}</span></div>${blocked ? `<p class="rmdn">${esc(x.no)}</p>` : on ? `<p class="rmdn">${esc(x.note(r.at))}</p>` : ""}`;
  }
  const rmApi = (method, body) => fetch("/api/five-day-plan-push", { method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.status === 204 ? null : r.json(); });
  const rmSub = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
  // Saves this device's reminder; "hello" also sends one notification at once, so it is seen to work.
  async function rmSave(at, hello) {
    let sub = await rmSub();
    if (!sub) { const { key } = await rmApi("GET"); sub = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)) }); }
    const now = { at, tz: zone(), lang, who }; await rmApi("PUT", { device: sub.toJSON(), at, tz: now.tz, lang, hello: !!hello }); store.set(RMK, now);
  }
  async function rmTurn(at, hello) {
    rmBusy = true; rmDraw();
    try { await rmSave(at, hello); if (hello) toast(RMT[lang].done); } catch (e) { toast(Notification.permission === "denied" ? RMT[lang].no : RMT[lang].err); }
    rmBusy = false; $("rmd").dataset.s = ""; rmDraw();
  }
  // Off on this device. Also when signing out and starting over: before the sign-in ends.
  function rmOff() {
    if (!rmGet()) return Promise.resolve(); try { localStorage.removeItem(RMK); } catch (e) {} rmDraw();
    const tk = token;
    return Promise.race([rmSub().then(s => s && Promise.all([fetch("/api/five-day-plan-push", { method: "DELETE", keepalive: true, headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: s.endpoint }) }), s.unsubscribe()])), new Promise(ok => setTimeout(ok, 3000))]).catch(() => {}); // never holds up signing out
  }
  // Once a visit, and when the language changes: the server knows the same reminder as this device.
  function rmCheck() {
    const r = rmGet(); if (!r || !token || !canPush || Notification.permission !== "granted" || rmBusy) return;
    const same = r.lang === lang && r.tz === zone() && r.who === who; if (rmChecked && same) return; rmChecked = true;
    rmQ = rmQ.then(async () => { if (rmGet() && (!same || !(await rmSub()))) await rmSave(rmGet().at); }).catch(() => {});
  }
  $("rmd").addEventListener("click", e => {
    if (!e.target.closest("#rmBtn")) return;
    if (rmGet()) { rmOff(); toast(RMT[lang].gone); return; }
    const at = $("rmAt").value || "07:00"; Notification.requestPermission().then(p => { if (p === "granted") rmTurn(at, true); else { $("rmd").dataset.s = ""; rmDraw(); } }); // asked inside the tap, or iPhone refuses
  });
  $("rmd").addEventListener("change", e => { if (e.target.id === "rmAt" && rmGet() && /^\d\d:\d\d$/.test(e.target.value)) rmTurn(e.target.value); });
