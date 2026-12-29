  // ---------- the story in the looks: words that light up at a reading pace, under a sky that brightens card by card ----------
  // Kamel's text stays word for word; it is only wrapped, so each word can light up in its turn.
  // On a phone each card's words also grow until they fill the card, so a short card doesn't leave half the screen empty.
  function lookStory() {
    const box = $("cards"), h = box.clientHeight; if (!h) return;
    const phone = look() && innerWidth <= 640;
    box.querySelectorAll(".scard:not(.send)").forEach(c => {
      const words = c.firstElementChild, fits = () => words.offsetHeight <= h * .92 && c.scrollWidth <= c.clientWidth;
      let k = phone ? 1.6 : 1; c.style.setProperty("--k", k);
      while (phone && k > .85 && !fits()) c.style.setProperty("--k", k = +(k - .05).toFixed(2));
    });
  }
  new ResizeObserver(lookStory).observe($("cards")); if (document.fonts) document.fonts.ready.then(lookStory);

  // Each word gets the moment it lights up (--d, seconds). A comma is a short breath, a full stop a longer one.
  const WORD = .26, BREATH = .18, STOP = .42;
  function storyWords() {
    if (!look()) return;
    sCards().forEach(c => {
      let at = .5; const rest = s => /[.!?؟:]["”»]?$/.test(s) ? STOP : /[,،]$/.test(s) ? BREATH : 0;
      const parts = [...c.firstElementChild.children].flatMap(e => e.tagName === "BLOCKQUOTE" ? [...e.children] : e);
      if (!c.classList.contains("send")) parts.forEach(e => {
        e.style.setProperty("--d", at.toFixed(2) + "s");
        if (e.matches(".areas")) { [...e.children].forEach(li => { li.style.setProperty("--d", at.toFixed(2) + "s"); at += .4; }); return; }
        const n = e.textContent.trim().split(/\s+/).length;
        if (e.matches(".hq,.cite,a")) { e.classList.add("w"); at += e.matches(".hq") ? n * WORD + STOP : .5; return; }
        e.innerHTML = e.innerHTML.replace(/(?:<b class="em">.*?<\/b>|[^\s<])+/g, m => {
          const s = m.replace(/<[^>]+>/g, ""), w = `<span class="w" style="--d:${at.toFixed(2)}s">${m}</span>`; at += s.split(/\s+/).length * WORD + rest(s); return w;
        });
        at += .2;
      });
      c.dataset.ms = Math.round(at * 1000 + 2400);
    });
  }
  // Called for every card shown: where each card waits (before or after this one), and how far the dawn has come.
  function storyLive() {
    const cs = sCards(); if (!look() || !cs.length) return;
    cs.forEach((c, k) => c.style.setProperty("--side", (k < sIdx ? -1 : k > sIdx ? 1 : 0) * fwd()));
    $("sky").style.setProperty("--dawn", sIdx / (cs.length - 1)); document.body.classList.remove("hold"); motesPush = -(sIdx - motesAt) * fwd() * 9; motesAt = sIdx;
    if (!motesOn && !RM.matches) { motesOn = true; requestAnimationFrame(motesDraw); }
  }
  // Small lights that rise slowly behind the words, and drift aside when the card changes.
  let motes = [], motesOn = false, motesPush = 0, motesAt = 0, motesV = 0, motesT = 0;
  function motesDraw(now) {
    const cv = $("motes"), live = look() && storyOn() && !document.hidden && !RM.matches;
    if (!live) { motesOn = false; motesT = 0; return; }
    const w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio || 1), dt = Math.min(.05, motesT ? (now - motesT) / 1000 : .016); motesT = now;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    if (!motes.length) motes = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, p: Math.random() * 6.3 }));
    const g = cv.getContext("2d"), hold = document.body.classList.contains("hold") ? .15 : 1, dawn = sIdx / (sCards().length - 1);
    motesV += (motesPush - motesV) * Math.min(1, dt * 5); motesPush *= Math.exp(-dt * 2.2);
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = theme === "light" ? "#2EA8F5" : "#bdf6f0";
    motes.forEach(m => {
      m.p += dt * hold * (.5 + m.z * .5); m.y -= dt * hold * m.z * (.016 + dawn * .02); m.x += (motesV * m.z * dt * 9 + Math.sin(m.p) * dt * 4 * hold) / w;
      if (m.y < -.02) { m.y = 1.02; m.x = Math.random(); } m.x = (m.x + 1) % 1;
      g.globalAlpha = (.16 + .3 * dawn) * m.z * (.55 + .45 * Math.sin(m.p * 1.7)); g.beginPath(); g.arc(m.x * w, m.y * h, .7 + m.z * 1.5, 0, 6.3); g.fill();
    });
    requestAnimationFrame(motesDraw);
  }

  // ---------- the birth year, one line for each fact ----------
  function lifeLines(L, to) {
    const x = lk().life, row = (l, v) => `<div class="lln"><span>${esc(l)}</span><b class="num">${esc(v)}</b></div>`;
    if (!L) return `<p class="lempty">${esc(x.ask)}</p>`;
    return row(x.age, L.age) + (L.past ? row(x.past(to), x.ten) : row(x.left(to), L.years)) + `<p class="llb">${esc(L.past ? x.next : x.plan(to))}</p>`
      + [[x.ot, state.ot, L.ot], [x.nt, state.nt, L.nt]].map(([l, a, n]) => `<div class="lln lbig"><span>${esc(l)} <small>${esc(x.year[a])}</small></span><b class="grad num">${n}×</b></div>`).join("");
  }
  // After typing on a phone the page can stay pushed up under the status bar: bring it back.
  document.addEventListener("focusout", e => { if (look() && storyOn() && e.target.matches(".lby")) setTimeout(() => window.scrollTo(0, 0), 60); });
