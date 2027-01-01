  // ---------- the photos of a reflection: a collage, and a full screen to go through them ----------
  // TKS (1 Jan 2027): "see the attachments in a more beautiful visual … navigate through them when I open any of them to go left and
  // right by scrolling even … beautifully animated and immersive". In an open reflection the photos fill its width in rows, each in
  // its own shape. A tapped photo grows out of its place; the others are a swipe away, over a glow made of their own colours.
  const GL = { en: { of: (a, b) => `Photo ${a} of ${b}`, next: "Next photo", prev: "Previous photo", all: "Photos" }, ar: { of: (a, b) => `صورة ${a} من ${b}`, next: "الصورة اللي بعدها", prev: "الصورة اللي قبلها", all: "الصور" } };
  const phRatio = new Map(), phSeen = new Set(); // id → width / height; the photos that have already risen in
  // Every way to cut the photos into rows is tried (at most 32); the one whose rows are closest to an even, comfortable height wins.
  function phRows(r, w) {
    const aim = Math.min(300, Math.max(150, w * .52)), n = r.length; let best = null, least = Infinity;
    for (let m = 0; m < 1 << (n - 1); m++) {
      const rows = [[0]]; for (let k = 1; k < n; k++) m >> (k - 1) & 1 ? rows.push([k]) : rows.at(-1).push(k);
      const cost = rows.reduce((s, q) => s + Math.log(w / q.reduce((a, k) => a + r[k], 0) / aim) ** 2 + (q.length > 3 ? 1 : 0), 0); if (cost < least) { least = cost; best = rows; }
    }
    return best;
  }
  function mosaic(b) {
    const cells = [...b.querySelectorAll(".ph")], ids = cells.map(c => c.querySelector("img").dataset.pid), alone = cells.length === 1; let was = "", raf = 0;
    const lay = () => {
      if (!b.isConnected) return; const r = ids.map(x => Math.min(1.9, Math.max(alone ? .75 : .68, phRatio.get(x) || 1))), sig = r.join(); if (sig === was) return; was = sig;
      b.replaceChildren(...phRows(r, b.clientWidth || 340).map(q => { const d = document.createElement("div"); d.className = "phr"; q.forEach(k => { cells[k].style.cssText = `flex:${r[k]} 1 0;aspect-ratio:${r[k]}`; d.append(cells[k]); }); return d; }));
    };
    b.classList.add("mos"); lay();
    const left = new Set(ids), shown = c => c.classList.contains("in"), show = (c, k) => { c.style.transitionDelay = k * 70 + "ms"; c.classList.add("in"); phSeen.add(c.querySelector("img").dataset.pid); };
    cells.forEach((c, k) => { if (calm || phSeen.has(ids[k])) c.classList.add("in"); });
    let on = false; const rise = () => { if (on || !b.isConnected) return; on = true; const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting && !shown(e.target)).forEach((e, k) => { io.unobserve(e.target); show(e.target, k); }), { threshold: .12 }); cells.forEach(c => shown(c) || io.observe(c)); };
    cells.forEach((c, k) => { const im = c.querySelector("img"), ok = () => { if (im.naturalWidth) phRatio.set(ids[k], im.naturalWidth / im.naturalHeight); left.delete(ids[k]); cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { lay(); if (!left.size) rise(); }); }; if (im.complete && im.src) ok(); else im.addEventListener("load", ok, { once: true }); });
    setTimeout(rise, 700); // one that is slow to arrive doesn't keep the others waiting
  }
  const mosaics = () => document.querySelectorAll(".rph:not(.mos)").forEach(mosaic);
  $("reader").addEventListener("close", () => phSeen.clear());

  let gal = null;
  async function openPhoto(id, from) {
    if (gal) return; const day = +from.dataset.pd, ids = phOf(day).includes(id) ? phOf(day).slice() : [id], x = GL[lang], many = ids.length > 1, g = gal = { ids, n: -1, s: 1, x: 0, y: 0, from, root: from.closest(".phs") || document };
    const first = await getPhoto(id); if (!first) { gal = null; return; }
    let d = $("lbox"); if (!d) { d = document.createElement("dialog"); d.id = "lbox"; document.body.append(d); galHands(d); }
    d.setAttribute("aria-label", x.all); d.className = many ? "many" : "";
    d.innerHTML = `<div class="gbg" aria-hidden="true">${ids.map(() => `<canvas width="24" height="24"></canvas>`).join("")}</div>
      <div class="gtrack" tabindex="-1">${ids.map((_, k) => `<div class="gs"><div class="gf"><img alt="${esc(x.of(k + 1, ids.length))}" draggable="false"></div></div>`).join("")}</div>
      <div class="gtop"><span class="gn num" role="status"></span><button type="button" class="gb" data-g="x" aria-label="${esc(t().close)}">${ICO("M6.5 6.5l11 11M17.5 6.5l-11 11")}</button></div>
      ${many ? `<button type="button" class="gb gside gprev" data-g="-1" aria-label="${esc(x.prev)}">${ICO("M14.5 6l-6 6 6 6")}</button><button type="button" class="gb gside gnext" data-g="1" aria-label="${esc(x.next)}">${ICO("M9.5 6l6 6-6 6")}</button>
      <div class="gstrip">${ids.map((_, k) => `<button type="button" data-gn="${k}" aria-label="${esc(x.of(k + 1, ids.length))}"><img alt=""></button>`).join("")}</div>` : ""}`;
    Object.assign(g, { d, track: d.querySelector(".gtrack"), bg: d.querySelector(".gbg"), slides: [...d.querySelectorAll(".gs")], imgs: [...d.querySelectorAll(".gf img")], glow: [...d.querySelectorAll("canvas")], dots: [...d.querySelectorAll(".gstrip button")] });
    const fill = async (k, src) => { const im = g.imgs[k]; if (!src) return g.slides[k].classList.add("gone"); im.src = src; if (many) g.dots[k].firstChild.src = src; await im.decode().catch(() => {}); if (gal !== g) return; try { g.glow[k].getContext("2d").drawImage(im, 0, 0, 24, 24); } catch (e) {} };
    const at = ids.indexOf(id); await fill(at, first); if (gal !== g) return;
    d.hidden = false; d.showModal(); g.track.scrollTo({ left: galX(at), behavior: "instant" }); galDraw(); d.querySelector("[data-g=x]").focus({ preventScroll: true });
    const bar = document.querySelector('meta[name="theme-color"]'); if (bar) { g.bar = bar.content; bar.content = "#07090f"; }
    ids.forEach((q, k) => { if (k !== at) getPhoto(q).then(s => gal === g && fill(k, s)); });
    const ease = "cubic-bezier(.22,1,.36,1)", th = galThumb();
    d.querySelectorAll(".gbg,.gtop,.gstrip,.gside").forEach(e => e.animate([{ opacity: 0 }, {}], { duration: calm ? 150 : 380, easing: "ease-out" }));
    if (calm || !th) { g.track.animate([{ opacity: 0 }, {}], { duration: 150 }); return; }
    th.style.visibility = "hidden"; g.imgs[at].animate([galOn(th), { transform: "none", clipPath: "inset(0px 0px round 10px)" }], { duration: 520, easing: ease }); setTimeout(() => { th.style.visibility = ""; }, 520);
    g.slides.forEach((s, k) => { if (k !== at) s.animate([{ opacity: 0 }, {}], { duration: 500 }); });
  }
  const galX = n => n * gal.track.clientWidth * (lang === "ar" ? -1 : 1), galImg = () => gal.imgs[gal.n];
  const galThumb = () => { const b = gal.root.isConnected ? gal.root : gal.from.isConnected ? gal.from.parentNode : $("reader").open ? $("reader") : document, v = b.querySelector(`.phv[data-pv="${gal.ids[gal.n]}"]`); return v && v.offsetWidth ? v.parentNode : null; };
  // How the open photo has to sit to cover its small one exactly: moved, smaller, and cut to the same shape.
  function galOn(th) {
    const im = galImg(), was = im.style.cssText; im.style.transition = "none"; im.style.transform = "none"; const f = im.getBoundingClientRect(); im.style.cssText = was;
    const b = th.getBoundingClientRect(), s = Math.max(b.width / f.width, b.height / f.height), r = parseFloat(getComputedStyle(th).borderTopLeftRadius) || 0;
    return { transform: `translate(${b.x + b.width / 2 - f.x - f.width / 2}px,${b.y + b.height / 2 - f.y - f.height / 2}px) scale(${s})`, clipPath: `inset(${(f.height - b.height / s) / 2}px ${(f.width - b.width / s) / 2}px round ${r / s}px)` };
  }
  // Where the row of photos stands moves everything else: each photo turns and steps back as it leaves, and the glow changes with it.
  function galDraw() {
    const g = gal; if (!g || g.shut) return; const w = g.track.clientWidth || 1, p = Math.abs(g.track.scrollLeft) / w, side = lang === "ar" ? -1 : 1, n = Math.min(g.ids.length - 1, Math.max(0, Math.round(p)));
    g.slides.forEach((s, k) => { const o = k - p, a = Math.min(1, Math.abs(o)), f = s.firstChild; if (!calm) { f.style.transform = a < .002 ? "" : `perspective(1100px) translateX(${-o * side * 7}%) rotateY(${-Math.max(-1, Math.min(1, o)) * side * 16}deg) scale(${1 - a * .16})`; f.style.opacity = 1 - a * .55; }
      g.glow[k].style.opacity = 1 - a; g.glow[k].style.display = a < 1 ? "" : "none"; });
    if (n === g.n) return; if (g.n >= 0) galZoom(1, 0, 0, false); g.n = n;
    g.d.querySelector(".gn").textContent = g.ids.length > 1 ? `${n + 1} / ${g.ids.length}` : ""; g.dots.forEach((b, k) => k === n ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    g.slides.forEach((s, k) => { s.inert = k !== n; }); const e = g.d.querySelectorAll(".gside"); if (e[0]) { e[0].disabled = !n; e[1].disabled = n === g.ids.length - 1; if (document.activeElement === document.body) g.track.focus({ preventScroll: true }); }
  }
  let galAim = null, galAimT; // where it is already on its way to, for quick taps
  function galGo(n) { const g = gal; n = Math.min(g.ids.length - 1, Math.max(0, n)); if (g.s > 1) galZoom(1, 0, 0, false); galAim = n; clearTimeout(galAimT); galAimT = setTimeout(() => { galAim = null; }, 600); g.track.scrollTo({ left: galX(n), behavior: calm ? "instant" : "smooth" }); }
  const galStep = k => galGo((galAim ?? gal.n) + k);
  function galZoom(s, x, y, soft = true) { const g = gal, im = galImg(); if (!im) return; g.s = s; g.x = x; g.y = y; im.style.transition = soft && !calm ? "transform .38s cubic-bezier(.22,1,.36,1)" : "none"; im.style.transform = s === 1 && !x && !y ? "" : `translate(${x}px,${y}px) scale(${s})`; g.track.classList.toggle("hold", s > 1.01); g.d.classList.toggle("near", s > 1.01); }
  // Kept so that a bigger photo always fills what it can of the screen; `over`: how far past its edge it was pulled.
  function galFit(s, x, y) { const im = galImg(), mx = Math.max(0, (im.offsetWidth * s - innerWidth) / 2), my = Math.max(0, (im.offsetHeight * s - innerHeight) / 2), cx = Math.min(mx, Math.max(-mx, x)); return { x: cx, y: Math.min(my, Math.max(-my, y)), over: x - cx }; }
  const galMid = () => { const s = gal.slides[gal.n].getBoundingClientRect(), c = getComputedStyle(gal.slides[gal.n]); return { x: s.x + s.width / 2, y: (s.y + parseFloat(c.paddingTop) + s.bottom - parseFloat(c.paddingBottom)) / 2 }; };
  function galNear(s, px, py, soft) { const g = gal, m = galMid(), k = s / g.s, f = galFit(s, px - m.x - (px - m.x - g.x) * k, py - m.y - (py - m.y - g.y) * k); galZoom(s, s === 1 ? 0 : f.x, s === 1 ? 0 : f.y, soft); }
  function closePhoto() {
    const g = gal; if (!g || g.shut || !g.d || !g.d.open) return; g.shut = true; const d = g.d, im = galImg(), now = im.style.transform || "none", ms = calm ? 130 : 400; if (g.bar) document.querySelector('meta[name="theme-color"]').content = g.bar;
    let th = galThumb(); if (th && !calm) { const b = th.getBoundingClientRect(); if (b.top < 60 || b.bottom > innerHeight - 90) th.scrollIntoView({ block: "center", behavior: "instant" }); }
    const o = { duration: ms, easing: "cubic-bezier(.3,.9,.3,1)", fill: "forwards" }, bg = getComputedStyle(g.bg).opacity; im.style.transition = "none";
    d.querySelectorAll(".gbg,.gtop,.gstrip,.gside").forEach(e => e.animate([{ opacity: e === g.bg ? bg : getComputedStyle(e).opacity }, { opacity: 0 }], { ...o, duration: ms * .8 }));
    g.slides.forEach((s, k) => { if (k !== g.n) s.style.visibility = "hidden"; });
    if (th && !calm && im.naturalWidth) { th.style.visibility = "hidden"; im.animate([{ transform: now, clipPath: "inset(0px 0px round 10px)" }, galOn(th)], o); } else g.track.animate([{ opacity: 1 }, { opacity: 0 }], o);
    setTimeout(() => { if (th) th.style.visibility = ""; d.close(); d.hidden = true; d.innerHTML = ""; gal = null; const f = th && th.querySelector(".phv") || g.from; if (f.isConnected) f.focus({ preventScroll: true }); }, ms);
  }
  // Fingers, mouse and keys. Left and right is the browser's own scrolling, so it feels like the phone; the rest is here: down or up
  // to put the photo back, two fingers or two taps to come closer, one finger to move around in it.
  function galHands(d) {
    const ready = () => gal && gal.d && !gal.shut, inTrack = e => e.target.closest(".gtrack"), fine = matchMedia("(hover:hover) and (pointer:fine)"); let s = null, tap = 0, moved = false, raf = 0;
    d.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(galDraw); }, true);
    addEventListener("resize", () => { if (ready() && gal.n >= 0) { galZoom(1, 0, 0, false); gal.track.scrollTo({ left: galX(gal.n), behavior: "instant" }); galDraw(); } });
    d.addEventListener("cancel", e => { e.preventDefault(); closePhoto(); });
    d.addEventListener("keydown", e => { if (!ready()) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); galStep(lang === "ar" ? -k : k); } else if (e.key === "Home" || e.key === "End") { e.preventDefault(); galGo(e.key === "Home" ? 0 : 9); } });
    d.addEventListener("click", e => {
      if (!ready()) return; const b = e.target.closest("[data-g]"), n = e.target.closest("[data-gn]"); if (b) return b.dataset.g === "x" ? closePhoto() : galStep(+b.dataset.g); if (n) return galGo(+n.dataset.gn); if (moved) { moved = false; return; }
      if (!e.target.matches(".gf img")) { if (inTrack(e)) closePhoto(); return; }
      const near = () => gal.s > 1.01 ? galZoom(1, 0, 0) : galNear(2.5, e.clientX, e.clientY); if (fine.matches) return near();
      if (tap) { clearTimeout(tap); tap = 0; near(); } else tap = setTimeout(() => { tap = 0; if (ready()) d.classList.toggle("bare"); }, 260); // one tap: only the photo
    });
    const two = l => ({ x: (l[0].clientX + l[1].clientX) / 2, y: (l[0].clientY + l[1].clientY) / 2, r: Math.hypot(l[0].clientX - l[1].clientX, l[0].clientY - l[1].clientY) || 1 });
    const begin = l => { s = !ready() ? null : l.length > 1 ? { pinch: two(l), s: gal.s, gx: gal.x, gy: gal.y } : { x: l[0].clientX, y: l[0].clientY, gx: gal.x, gy: gal.y, way: gal.s > 1.01 ? "pan" : "", v: 0 }; };
    d.addEventListener("touchstart", e => { e.stopPropagation(); moved = false; if (inTrack(e)) begin(e.touches); else s = null; }, { passive: true });
    d.addEventListener("touchmove", e => {
      e.stopPropagation(); if (!s || !ready()) return;
      if (s.pinch) { if (e.touches.length < 2) return; if (e.cancelable) e.preventDefault(); const q = two(e.touches), m = galMid(), z = Math.min(5, Math.max(.75, s.s * q.r / s.pinch.r)), k = z / s.s; galZoom(z, q.x - m.x - (s.pinch.x - m.x - s.gx) * k, q.y - m.y - (s.pinch.y - m.y - s.gy) * k, false); return; }
      const p = e.touches[0], dx = p.clientX - s.x, dy = p.clientY - s.y;
      if (!s.way) { if (Math.hypot(dx, dy) < 7) return; s.way = Math.abs(dy) > Math.abs(dx) * 1.1 && e.cancelable ? "drop" : "row"; if (s.way === "drop") d.classList.add("drag"); }
      if (s.way === "row") return; if (e.cancelable) e.preventDefault();
      if (s.way === "pan") { const f = galFit(gal.s, s.gx + dx, s.gy + dy); s.over = f.over; galZoom(gal.s, f.x + f.over * .35, f.y, false); return; }
      s.v = (dy - (s.dy || 0)) / Math.max(1, e.timeStamp - (s.at || e.timeStamp - 16)); s.at = e.timeStamp; s.dy = dy; const a = Math.min(1, Math.abs(dy) / 420), im = galImg(); im.style.transition = "none"; im.style.transform = `translate(${dx}px,${dy}px) scale(${1 - a * .3})`; gal.bg.style.opacity = 1 - a * .9;
    }, { passive: false });
    const lift = (e, ok) => {
      e.stopPropagation(); const q = s; s = null; d.classList.remove("drag"); if (!q || !ready()) return;
      if (q.pinch) { if (gal.s < 1.05) galZoom(1, 0, 0); else { const f = galFit(gal.s, gal.x, gal.y); galZoom(gal.s, f.x, f.y); } if (e.touches.length === 1) begin(e.touches); moved = true; return; }
      if (q.way === "pan" && q.over !== undefined) { if (ok && Math.abs(q.over) > 80 && gal.ids.length > 1) return galStep(q.over < 0 === (lang !== "ar") ? 1 : -1); const f = galFit(gal.s, gal.x, gal.y); galZoom(gal.s, f.x, f.y); }
      if (q.way === "drop") { if (ok && (Math.abs(q.dy) > 110 || Math.abs(q.dy) > 30 && Math.abs(q.v) > .55 && q.v > 0 === q.dy > 0)) return closePhoto(); galZoom(1, 0, 0); gal.bg.style.opacity = ""; }
    };
    d.addEventListener("touchend", e => lift(e, true)); d.addEventListener("touchcancel", e => lift(e, false)); d.addEventListener("gesturestart", e => e.preventDefault());
    // A mouse: hold and move around in a close photo; the wheel goes through the photos, with Ctrl (or a trackpad's pinch) closer.
    let m = null; d.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") { moved = false; m = ready() && gal.s > 1.01 && inTrack(e) ? { x: e.clientX, y: e.clientY, gx: gal.x, gy: gal.y } : null; } });
    d.addEventListener("pointermove", e => { if (!m || !ready()) return; if (Math.hypot(e.clientX - m.x, e.clientY - m.y) > 4) moved = true; const f = galFit(gal.s, m.gx + e.clientX - m.x, m.gy + e.clientY - m.y); galZoom(gal.s, f.x, f.y, false); }); addEventListener("pointerup", () => { m = null; });
    let last = 0, went = 0, sum = 0;
    d.addEventListener("wheel", e => {
      e.stopPropagation(); if (!ready()) return; if (e.ctrlKey) { e.preventDefault(); const z = Math.min(5, Math.max(1, gal.s * Math.exp(-e.deltaY * (e.deltaMode ? .1 : .008)))); return galNear(z < 1.02 ? 1 : z, e.clientX, e.clientY, false); }
      if (gal.s > 1.01) { e.preventDefault(); const f = galFit(gal.s, gal.x - e.deltaX, gal.y - e.deltaY); return galZoom(gal.s, f.x, f.y, false); }
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return; e.preventDefault(); if (e.timeStamp - last > 160) { sum = 0; went = 0; } last = e.timeStamp; sum += e.deltaY * (e.deltaMode ? 30 : 1); if (Math.abs(sum) > 40 && e.timeStamp - went > 650) { went = e.timeStamp; galStep(sum > 0 ? 1 : -1); sum = 0; }
    }, { passive: false });
  }
