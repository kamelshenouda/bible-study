// Bible Reading Plan page. Plan logic is window.Plan (src/plan.cjs).
// Sync: when the site is built with PUBLIC_GOOGLE_CLIENT_ID, people can sign in with Google and
// their progress is kept by /api/reading-plan. Without it the page works on this device only.
(function () {
  const P = window.Plan;
  const GOOGLE_CLIENT_ID = "%ENV:PUBLIC_GOOGLE_CLIENT_ID%";
  const KEY = "reading-plan-v1";
  const T = {
    en: { back: "← All studies", eyebrow: "Bible studies · Reading plan", h1: 'Read the whole Bible, <span class="grad">day by day</span>.',
      setupH: "Choose your plan", setupP: "All 1,189 chapters in order, split evenly across the days you choose.",
      lenL: "Plan length", dateL: "Start date", begin: "Start plan",
      today: d => `Today · Day ${d}`, notStarted: s => `Starts ${s}`, finished: "Plan complete",
      done: "Read ✓", mark: "Mark as read", sDone: "Days read", sLeft: "Days left", sPace: "Pace",
      ahead: n => `▲ ${n} ahead`, behind: n => `▼ ${n} behind`, ontrack: "On track",
      schedule: "Schedule", day: "Day", more: "Show all days →", less: "Show fewer ←",
      reset: "Start over", confirm: "Tap again to delete progress",
      syncH: "Sync", syncOff: "Saved on this device.", syncIn: e => `Synced with ${e}.`, syncOut: "Sign in with Google to keep your progress on all your devices.",
      syncBusy: "Syncing…", syncErr: "Couldn’t sync just now. Saved on this device.", syncAgain: "Please sign in again to keep syncing.", signout: "Sign out",
      days: n => `${n} days`, perDay: n => `about ${n} chapters a day`,
      foot: "Chapters follow the Protestant canon order, Genesis to Revelation.", gateH: "Sign in to save", gateP: "Sign in with Google so your ticks and reflections are saved and follow you to all your devices.", gateClose: "Not now", lang: "عربي", light: "Light", dark: "Dark" },
    ar: { back: "كل الدراسات →", eyebrow: "دراسات في الكتاب المقدس · خطة قراءة", h1: 'اقرا الكتاب المقدس كله، <span class="grad">يوم بيوم</span>.',
      setupH: "اختار خطتك", setupP: "كل الأصحاحات (1,189) بالترتيب، متقسّمة بالتساوي على عدد الأيام اللي تختاره.",
      lenL: "مدة الخطة", dateL: "تاريخ البداية", begin: "ابدأ الخطة",
      today: d => `النهارده · يوم ${d}`, notStarted: s => `هتبدأ ${s}`, finished: "خلّصت الخطة",
      done: "قريته ✓", mark: "علّم إني قريته", sDone: "أيام قريتها", sLeft: "أيام فاضلة", sPace: "ماشي إزاي",
      ahead: n => `▲ سابق بـ ${n}`, behind: n => `▼ متأخر ${n}`, ontrack: "ماشي في معادك",
      schedule: "الجدول", day: "يوم", more: "اعرض كل الأيام ←", less: "اعرض أقل →",
      reset: "ابدأ من الأول", confirm: "دوس تاني علشان تمسح تقدّمك",
      syncH: "المزامنة", syncOff: "محفوظ على الجهاز ده.", syncIn: e => `متزامن مع ${e}.`, syncOut: "ادخل بجوجل علشان تقدّمك يبقى على كل أجهزتك.",
      syncBusy: "بيتزامن…", syncErr: "مقدرناش نزامن دلوقتي. محفوظ على الجهاز ده.", syncAgain: "ادخل تاني علشان المزامنة تكمّل.", signout: "اخرج",
      days: n => `${n} يوم`, perDay: n => `حوالي ${n} أصحاحات في اليوم`,
      foot: "الأصحاحات بترتيب أسفار الكتاب المقدس، من التكوين للرؤيا.", gateH: "ادخل علشان تحفظ", gateP: "ادخل بجوجل علشان علاماتك وتأملاتك تتحفظ وتبقى معاك على كل أجهزتك.", gateClose: "مش دلوقتي", lang: "English", light: "فاتح", dark: "غامق" },
  };

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const $ = id => document.getElementById(id);
  let state = P.cleanState(store.get(KEY));
  let lang = store.get("reading-plan-lang") === "ar" ? "ar" : "en";
  let theme = store.get("reading-plan-theme") === "light" ? "light" : "dark";
  let showAll = false;
  const t = () => T[lang];
  const todayIndex = () => P.daysBetween(state.start, P.isoDate(new Date()));

  // ---------- sync ----------
  let token = null, who = "", syncMsg = GOOGLE_CLIENT_ID ? "syncOut" : "syncOff", queue = Promise.resolve();
  const api = (method, body) => fetch("/api/reading-plan", {
    method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).then(r => {
    if (r.status === 401) { token = null; syncMsg = "syncAgain"; throw new Error("signed out"); }
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.status === 204 ? null : r.json();
  });
  function push() {
    if (!token) return;
    const body = state;
    queue = queue.then(() => body ? api("PUT", body) : api("DELETE"))
      .then(() => { syncMsg = "syncIn"; }, () => { if (syncMsg !== "syncAgain") syncMsg = "syncErr"; })
      .then(renderSync);
  }
  async function pull() {
    if (!token) return;
    syncMsg = "syncBusy"; renderSync();
    try {
      const { state: cloud } = await api("GET");
      const merged = P.mergeState(cloud, state); // same plan: union of days; different plan: the cloud copy wins
      const changed = JSON.stringify(merged) !== JSON.stringify(state);
      state = merged; store.set(KEY, state);
      if (JSON.stringify(merged) !== JSON.stringify(P.cleanState(cloud))) push();
      syncMsg = "syncIn";
      setTimeout(afterSignIn);
      changed ? render() : renderSync();
    } catch (e) { if (syncMsg !== "syncAgain") syncMsg = "syncErr"; renderSync(); }
  }
  function onCredential(resp) {
    token = resp.credential;
    try { who = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email || ""; } catch (e) { who = ""; }
    pull();
  }
  function startGoogle() {
    if (!GOOGLE_CLIENT_ID) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => {
      google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onCredential, auto_select: true, use_fedcm_for_prompt: true });
      google.accounts.id.prompt(); // signs a returning person in quietly
      renderSync();
    };
    document.head.appendChild(s);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pull(); });
  }
  function renderSync() {
    const m = t()[syncMsg];
    $("sync").textContent = typeof m === "function" ? m(who || "Google") : m;
    $("signout").hidden = !token;
    const box = $("signin");
    box.hidden = !GOOGLE_CLIENT_ID || !!token;
    if (!box.hidden && window.google && google.accounts && box.dataset.lang !== lang) {
      box.dataset.lang = lang; box.innerHTML = "";
      google.accounts.id.renderButton(box, { theme: theme === "dark" ? "filled_black" : "outline", shape: "pill", text: "signin_with", locale: lang });
    }
  }


  // ---------- sign in before saving ----------
  // With sign-in available, every change is saved to the account, so changes wait for sign-in.
  let pending = null;
  function needSignIn(then) {
    if (!GOOGLE_CLIENT_ID || token) return false;
    pending = then;
    const d = $("gate"), box = $("gateBtn");
    if (window.google && google.accounts) {
      box.innerHTML = "";
      google.accounts.id.renderButton(box, { theme: theme === "dark" ? "filled_black" : "outline", shape: "pill", text: "signin_with", locale: lang });
    }
    if (!d.open) d.showModal();
    return true;
  }
  function afterSignIn() {
    const f = pending; pending = null;
    const d = $("gate"); if (d.open) d.close();
    if (f) f();
  }
  $("gateClose").onclick = () => { pending = null; $("gate").close(); };
  $("gate").addEventListener("close", () => { pending = null; });

  // ---------- page ----------
  function save() { store.set(KEY, state); push(); }

  function render() {
    const tx = t(), a = lang === "ar", root = document.documentElement;
    root.lang = lang; root.dir = a ? "rtl" : "ltr"; root.dataset.theme = theme;
    document.querySelectorAll("[data-t]").forEach(el => { el.textContent = tx[el.dataset.t]; });
    $("back").textContent = tx.back; $("eyebrow").textContent = tx.eyebrow; $("h1").innerHTML = tx.h1; $("foot").textContent = tx.foot;
    $("lang").textContent = tx.lang; $("theme").textContent = theme === "dark" ? tx.light : tx.dark;
    const len = $("len"), keep = len.value || "365";
    len.innerHTML = P.LENGTHS.map(n => `<option value="${n}">${tx.days(n)} — ${tx.perDay(Math.round(P.CHAPTERS.length / n * 10) / 10)}</option>`).join("");
    len.value = keep;
    $("setup").hidden = !!state; $("app").hidden = !state;
    if (!state) { if (!$("startDate").value) $("startDate").value = P.isoDate(new Date()); return; }

    const plan = P.buildPlan(state.days), done = new Set(state.done);
    const ti = todayIndex(), cur = Math.min(Math.max(ti, 0), state.days - 1);
    const num = n => `<span class="num">${n}</span>`;
    $("todayLabel").innerHTML = done.size === state.days ? tx.finished
      : ti < 0 ? tx.notStarted(num(state.start)) : tx.today(`${num(cur + 1)} / ${num(state.days)}`);
    $("todayReading").textContent = P.formatDay(plan[cur], lang);
    const isDone = done.has(cur), mark = $("markToday");
    mark.textContent = isDone ? tx.done : tx.mark; mark.classList.toggle("done", isDone); mark.setAttribute("aria-pressed", isDone);
    $("pct").textContent = Math.round(done.size / state.days * 100) + "%";
    $("arc").style.strokeDashoffset = 301.59 * (1 - done.size / state.days);
    $("sDone").textContent = done.size.toLocaleString("en-US");
    $("sLeft").textContent = (state.days - done.size).toLocaleString("en-US");
    // Days before today are overdue; today's reading isn't late until tomorrow.
    const overdue = Math.min(Math.max(ti, 0), state.days), through = Math.min(Math.max(ti + 1, 0), state.days);
    const diff = done.size < overdue ? done.size - overdue : Math.max(0, done.size - through);
    const pace = $("sPace");
    pace.className = "big " + (diff < 0 ? "behind" : "up");
    pace.innerHTML = diff === 0 ? tx.ontrack : (diff > 0 ? tx.ahead : tx.behind)(num(Math.abs(diff)));
    const from = showAll ? 0 : Math.max(0, cur - 3), to = showAll ? state.days : Math.min(state.days, cur + 8);
    const ul = $("days"); ul.innerHTML = "";
    for (let i = from; i < to; i++) {
      const li = document.createElement("li");
      if (i === cur) li.className = "now";
      li.innerHTML = `<span class="d">${tx.day} ${num(i + 1)}</span><span class="r"></span>
        <button class="check" type="button" aria-pressed="${done.has(i)}" aria-label="${tx.day} ${i + 1}" data-i="${i}">✓</button>`;
      li.querySelector(".r").textContent = P.formatDay(plan[i], lang);
      ul.appendChild(li);
    }
    $("more").textContent = showAll ? tx.less : tx.more;
    renderSync();
  }

  function toggle(i) {
    if (needSignIn(() => toggle(i))) return;
    const s = new Set(state.done);
    s.has(i) ? s.delete(i) : s.add(i);
    state = P.cleanState({ ...state, done: [...s] });
    save(); render();
  }

  $("begin").onclick = () => {
    if (needSignIn(() => $("begin").onclick())) return;
    state = P.cleanState({ days: Number($("len").value), start: $("startDate").value || P.isoDate(new Date()), done: [] });
    save(); render();
  };
  $("markToday").onclick = () => toggle(Math.min(Math.max(todayIndex(), 0), state.days - 1));
  $("days").onclick = e => { const b = e.target.closest(".check"); if (b) toggle(Number(b.dataset.i)); };
  $("more").onclick = () => { showAll = !showAll; render(); };
  let armed = null;
  $("reset").onclick = () => { // two taps, no browser dialog
    const b = $("reset");
    if (!armed) {
      b.classList.add("armed"); b.textContent = t().confirm;
      armed = setTimeout(() => { armed = null; b.classList.remove("armed"); b.textContent = t().reset; }, 4000);
      return;
    }
    clearTimeout(armed); armed = null; b.classList.remove("armed");
    state = null; save(); store.del(KEY); render(); // save() also deletes the synced copy
  };
  $("signout").onclick = () => {
    token = null; who = ""; syncMsg = "syncOut";
    try { google.accounts.id.disableAutoSelect(); } catch (e) {}
    renderSync();
  };
  $("lang").onclick = () => { lang = lang === "en" ? "ar" : "en"; store.set("reading-plan-lang", lang); render(); };
  $("theme").onclick = () => { theme = theme === "dark" ? "light" : "dark"; store.set("reading-plan-theme", theme); $("signin").dataset.lang = ""; render(); };
  render();
  startGoogle();
})();
