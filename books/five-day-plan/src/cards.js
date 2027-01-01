  // ---------- the Journal as cards, and a card that becomes the page ----------
  // Kamel (29 Dec 2026): "one list by date, recent first, with the word Personal … each in a separate beautiful card that has a
  // maximum height and then the text inside will look like fading and it has a … for the actions … tap on any card to open in a full
  // screen with a fluid smooth beautiful natural animation and scrolling down would turn it back in a card". All and Personal are
  // cards; Bible keeps its own list.
  const cardPrev = k => { const n = nOf(k); if (!n) { const s = noteNow(k); return `<div class="rtext md" dir="${dirOf(s)}">${F.mdToHtml(s)}</div>`; }
    if (n.parts) return mineHtml(n); const s = n.study, l = [...n.saw, ...n.me].slice(0, 8); return `<div class="vnote" ${vDir(n.lang)}>${s ? `<p class="jkey">${esc(s.principle)}</p>` : ""}${l.map(x => `<p>${esc(x)}</p>`).join("")}</div>`; };
  // The card's few lines: the words alone, without their headings and marks, so the title stands out.
  const cardSum = k => { const n = nOf(k); if (!n) { const s = F.mdPlain(noteNow(k)).trim(); return s ? `<div class="vnote jsum" ${vDir(dirOf(s) === "rtl" ? "ar" : "en")}><p>${esc(s)}</p></div>` : ""; }
    const s = n.study, l = n.parts ? n.parts.flatMap(o => o.items.map((x, q) => (x.k === "b" && q && o.items[q - 1].k === "b" ? "· " : "") + x.s)) : [...(s ? [keyLine(n)] : []), ...n.saw, ...n.me];
    // One running text on one side, the title's: lines in the other language wait for the open page.
    const f = l.find(x => dirOf(x) === dirOf(n.title || "")) || l[0], w = f && dirOf(f); return f ? `<div class="vnote jsum" ${vDir(w === "rtl" ? "ar" : "en")}><p>${l.filter(x => (dirOf(x) || w) === w).slice(0, 7).map(mineLine).join(" ")}</p></div>` : ""; };
  // Framed like Apple Journal (Kamel, 29 Dec 2026, "Let's try r1"): the entry's photos stand in a frame at the top of its card. Only
  // photos: a banner with the chapters and the principle meant two titles, "a banner inside banner" (the same evening).
  const cardTop = pics => pics.length ? `<div class="jcov n${Math.min(3, pics.length)}" inert>${pics.slice(0, 3).map(x => `<img data-pid="${x}" alt="">`).join("")}${pics.length > 3 ? `<span>+${pics.length - 3}</span>` : ""}</div>` : "";
  const CLIP = ICO("M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"); // or only this, at its foot, with their number when there are more
  const cardClip = n => n ? `<span class="jclip" role="img" aria-label="${esc(`${lk().photos}: ${n}`)}">${CLIP}${n > 1 ? `<b>${n}</b>` : ""}</span>` : "";
  const BOOKIC = ICO("M12 6.5C10 5 7 4.5 3.5 4.7v13.6c3.5-.2 6.5.3 8.5 1.8 2-1.5 5-2 8.5-1.8V4.7C17 4.5 14 5 12 6.5zM12 6.5V20");
  const CALIC = ICO("M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4");
  // ---------- pinned ones ----------
  // TKS (1 Jan 2027): "pin a reflection to be always on top and have a tab for the pinned ones", and "pinned ones to have a
  // different look". On top in every tab, newest first like the rest. In the open page, Earlier and Later still go by date.
  const PINIC = ICO("M8.5 4h7l-1 6.2 3.5 3.6H6l3.5-3.6zM12 13.8V20.5"), pinned = k => !!recOf(k).pin, pinTop = ks => [...ks.filter(pinned), ...ks.filter(k => !pinned(k))];
  const keysOf = i => refs(i).length ? refs(i).reverse() : [i], pinWord = k => pinned(k) ? mt().unpin : mt().pin; // a day's reflections, or the day of a photo alone
  const pinEmpty = () => `<div class="mempty"><h3>${esc(mt().pin0)}</h3><p class="sub">${esc(mt().pin0P)}</p></div>`;
  function pinSet(k) {
    const on = !pinned(k), r = $("reader"), y = r.scrollTop; noteCommit(k); dots = null; vPatch(k, { pin: on });
    if (view === "journal") renderJournal(); else if (view === "today") renderToday(); if (r.open) { renderReader(); r.scrollTop = y; } toast(on ? mt().pinDone : mt().pinOff);
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-pin]"); if (b) pinSet(+b.dataset.pin); });
  function cardMenu(k) {
    const x = vtOf(k), tr = trNow(k), busy = vBusy(k), item = (a, ic, s) => `<button type="button" ${a}="${k}">${ic}<span>${esc(s)}</span></button>`;
    return (copyParts(k).length ? item("data-copy", COPY, x.copy) : "") + (!busy && vCanMake(k) && !(vJobs.get(k) || {}).err ? item("data-mk", PAGEIC, makeWord(k)) : "") + (!busy && phLeft(k).length ? item("data-phr", PAGEIC, mt().phText) : "") + (tr.word ? item("data-tr", GLOBE, tr.word) : "")
      + (busy ? "" : item("data-pin", PINIC, pinWord(k)) + item("data-edit", PENCIL, vnOf(k) ? x.edit : x.edWords) + item("data-date", CALIC, mt().dateW) + item("data-kind", SWAP, isMine(k) ? mt().toBible : mt().toMine) + (GOOGLE_CLIENT_ID ? item("data-rm", BIN, rmArm === k ? x.rm2 : x.rm) : ""));
  }
  function cardOne(k) {
    const i = dayOf(k), n = nOf(k), d = whenOf(k), M = isMine(k), title = n && n.title, pics = refs(i)[0] === k || !refs(i).length ? phOf(i) : [], id = "c" + k, x = vtOf(k), items = cardMenu(k), big = picBig(), sum = cardSum(k);
    const where = n && n.passage || otP(i) + " · " + ntP(i), name = title || F.mdPlain(noteNow(k)).trim().replace(/\s+/g, " ").slice(0, 90) || x.fresh;
    return `<article class="jc${M ? " my" : ""}${pinned(k) ? " pinned" : ""}${pics.length && big ? " pic" : ""}" data-ck="${k}">${big ? cardTop(pics) : ""}<button type="button" class="jo" data-co="${k}" aria-label="${esc(t().rOpen + ": " + name)}"></button>${pinned(k) ? `<span class="jpin" role="img" aria-label="${esc(mt().folds.pin)}">${PINIC}</span>` : ""}
      <div class="jb" inert>${title ? `<h3 dir="${dirOf(title)}">${esc(title)}</h3>` : ""}${sum || (pics.length && !big && !title ? `<div class="vnote jsum" ${vDir(lang)}><p>${esc(mt().phOnly)}</p></div>` : "")}</div><div class="vx jv" data-i="${k}">${GOOGLE_CLIENT_ID && vJobs.has(k) ? voiceBar(k, true) : ""}</div>
      <div class="jh"><span class="jw">${M ? PENCIL : BOOKIC}${M ? `<i>${esc(mt().name)}</i>` : `<bdi>${esc(where)}</bdi>`}<small>${esc(fmtDay(d))}</small></span><span class="jmk">${trMark(k)}${big ? "" : cardClip(pics.length)}</span>
      <details class="pop cmore" data-dots="${id}"${dots === id ? " open" : ""}><summary aria-label="${esc(x.more2)}" title="${esc(x.more2)}">${DOTS}</summary><div class="popm">${items}</div></details></div></article>`;
  }
  function drawCards(keys) {
    lkList = keys; $("journal").innerHTML = keys.length ? `<div class="jcs">${pinTop(keys).map(cardOne).join("")}</div>` : `<p class="sub jnone">${esc(t().jNone)}</p>`;
    hydratePhotos();
  }
  // The three dots stand at the card's foot: their menu opens upwards, or down where only that has room; never past the screen's top.
  $("journal").addEventListener("toggle", e => { const d = e.target; if (!d.open || !d.matches(".jc .cmore")) return; const r = d.getBoundingClientRect(), m = d.querySelector(".popm"), h = m.offsetHeight + 12, dn = r.top < h && innerHeight - ($("tabbar").offsetHeight || 0) - r.bottom > h;
    d.classList.toggle("dn", dn); m.style.marginBottom = dn ? "" : Math.min(0, r.top - h) + "px"; }, true);
  const cardOf = k => document.querySelector(`#journal .jc[data-ck="${k}"]`);
  const readNow = () => { const k = rIds[rAt]; return !look() && dayOf(zFrom) === k ? zFrom : k; }; // the entry on the page
  function readKey(k) { const d = $("reader"); zFrom = k; if (!look()) return openReader(dayOf(k)); rIds = lkList.includes(k) ? lkList.slice() : lookKeys(); rAt = rIds.indexOf(k); if (!d.open) d.showModal(); renderReader(); }

  // One number, p, moves everything: 0 is the full page, 1 is the card in the list. A spring drives it, so it can be caught and let
  // go at any moment. pull is how far the finger has taken the page (0 to 1), dir where to: 1 down, -1 up.
  let zFrom = null, z = null, zHeld = false;
  const mix = (a, b, p) => a + (b - a) * p, ramp = (p, a, b) => { const x = Math.min(1, Math.max(0, (p - a) / (b - a))); return x * x * (3 - 2 * x); };
  function zReady(k) { // finds the card and lays a copy of it over the page. No card, or no motion wanted: nothing to do
    const c = !calm && view === "journal" && cardOf(k), d = $("reader"), body = d.querySelector(".rbody"); if (!c || !body) return null;
    let r = c.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight - 120) { c.scrollIntoView({ block: "center", behavior: "instant" }); r = c.getBoundingClientRect(); }
    zClear(); const ghost = c.cloneNode(true); ghost.classList.add("jghost"); ghost.inert = true; ghost.querySelectorAll("details").forEach(e => { e.open = false; }); ghost.querySelectorAll("[data-dots]").forEach(e => delete e.dataset.dots); ghost.removeAttribute("data-ck");
    ghost.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; const dim = document.createElement("div"); dim.className = "jdim"; document.body.append(dim); d.append(ghost); c.style.visibility = "hidden"; d.classList.add("zoom", "moving");
    const b = body.getBoundingClientRect(); body.style.transformOrigin = `${-b.left}px ${-b.top}px`;
    return z = { c, r, d, body, ghost, dim, rad: parseFloat(getComputedStyle(c).borderTopLeftRadius) || 0, bars: [...d.querySelectorAll(".rtop,.rnav,.ktabs,.kszr")], bx: b.left, bw: b.width, p: 0, v: 0, pull: 0, dir: 1, px: 0, W: innerWidth, H: d.clientHeight };
  }
  function zClear() {
    if (!z) return; cancelAnimationFrame(z.raf); z.ghost.remove(); z.dim.remove(); z.c.style.visibility = ""; z.body.style.cssText = ""; z.d.style.clipPath = ""; z.d.classList.remove("moving"); z.bars.forEach(b => { b.style.opacity = ""; }); z = null;
  }
  function zDraw() {
    const { r, W, H, p, pull, dir, px } = z, side = W * .05 * pull, far = px * .45, near = 18 * pull;
    const x = mix(side, r.left, p), w = mix(W - 2 * side, r.width, p), y = mix(dir > 0 ? far : near, r.top, p), bot = mix(H - (dir > 0 ? near : far), r.bottom, p);
    z.d.style.clipPath = `inset(${y}px ${W - x - w}px ${H - bot}px ${x}px round ${mix(Math.max(30 * pull, 30 * ramp(p, 0, .2)), z.rad, ramp(p, .4, 1))}px)`;
    // The page's column and the card's copy travel together inside the window; one fades into the other on the way.
    const cw = mix(z.bw * (1 - .1 * pull), r.width, p), cx = mix(z.bx + z.bw * .05 * pull, r.left, p), sc = cw / z.bw;
    const up = dir < 0 ? (bot - H) * (1 - p) : y; z.body.style.transform = `translate(${cx - z.bx * sc}px,${dir < 0 ? mix(up, y, p) : y}px) scale(${sc})`; z.body.style.opacity = 1 - ramp(p, .1, .6);
    z.ghost.style.transform = `translate(${cx - r.left}px,${y - r.top}px) scale(${cw / r.width})`; z.ghost.style.opacity = ramp(p, .3, .85);
    z.bars.forEach(b => { b.style.opacity = 1 - Math.min(1, Math.max(pull * 5, p * 5)); }); z.dim.style.opacity = (1 - p) * (1 - .45 * pull);
  }
  function zGo(to, done) { // to: 1 into the card, 0 back to the page
    const me = z; let last = performance.now(); cancelAnimationFrame(me.raf);
    const step = now => { if (z !== me) return; let dt = Math.min(.04, (now - last) / 1000); last = now;
      for (; dt > 0; dt -= .004) { const h = Math.min(.004, dt); me.v += (210 * (to - me.p) - 27 * me.v) * h; me.p += me.v * h; if (!to) { me.pull *= 1 - 14 * h; me.px *= 1 - 14 * h; } }
      if (Math.abs(to - me.p) < .002 && Math.abs(me.v) < .03 && (to || me.px < .5)) { me.p = to; zDraw(); return done(); }
      zDraw(); me.raf = requestAnimationFrame(step); };
    me.raf = requestAnimationFrame(step);
  }
  function cardOpen(k) {
    const d = $("reader"); d.classList.toggle("zoom", !calm); readKey(k); if (!zReady(k)) return;
    z.p = 1; zDraw(); zGo(0, zClear);
  }
  // Every way back (the arrow, Escape, the finger, the wheel) ends in the card, wherever the page is by then.
  function readBack() {
    const d = $("reader"); if (!d.open || z && z.out) return; const k = readNow(); if (!z) { if (!calm && cardOf(k)) renderJournal(); if (!zReady(k)) return d.close(); }
    z.out = true; zGo(1, () => { d.close(); zClear(); });
  }
  $("journal").addEventListener("click", e => { const b = e.target.closest("[data-co]"); if (b) cardOpen(+b.dataset.co); });
  $("reader").addEventListener("close", () => { zClear(); $("reader").classList.remove("zoom"); });
  {
    const d = $("reader"), top = () => d.scrollTop <= 0, end = () => d.scrollTop + d.clientHeight >= d.scrollHeight - 1, shut = () => $("lbox") && !$("lbox").hidden || !!d.querySelector(".pop[open]"), inCards = () => !!cardOf(readNow());
    const pullBy = (px, dir) => { if (calm) return; if (!z) { renderJournal(); if (!zReady(readNow())) return; } if (z.out) return; cancelAnimationFrame(z.raf); z.p = 0; z.v = 0; z.dir = dir; z.px = px; z.pull = Math.min(1, px / 240); zDraw(); };
    const letGo = () => { if (z && !z.out) zGo(0, zClear); };
    let s = null;
    d.addEventListener("touchstart", e => { zHeld = false; s = e.touches.length === 1 && !shut() && inCards() ? { x: e.touches[0].clientX, y: e.touches[0].clientY, up: top(), low: end(), at: e.timeStamp } : null; }, { passive: true });
    d.addEventListener("touchmove", e => {
      if (!s) return; const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
      if (!s.dir) { if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return; if (Math.abs(dx) >= Math.abs(dy) || e.touches.length > 1 || !(dy > 0 ? s.up : s.low) || !e.cancelable) { s = null; return; } s.dir = dy > 0 ? 1 : -1; s.y += 5 * s.dir; zHeld = true; }
      e.preventDefault(); const px = Math.max(0, (e.touches[0].clientY - s.y) * s.dir); s.v = (px - (s.px || 0)) / Math.max(1, e.timeStamp - s.at); s.px = px; s.at = e.timeStamp; pullBy(px, s.dir); if (px >= 240) { s = null; readBack(); }
    }, { passive: false });
    const lift = go => { const q = s; s = null; if (!q || !q.dir) return; go && (q.px > 100 || q.px > 24 && q.v > .5) ? readBack() : letGo(); };
    d.addEventListener("touchend", () => lift(true)); d.addEventListener("touchcancel", () => lift(false));
    // A mouse wheel or trackpad: only a new push at the edge counts, never the tail of scrolling to it.
    let last = 0, sum = 0, way = 0, idle;
    d.addEventListener("wheel", e => {
      const rest = e.timeStamp - last, fresh = rest > (way && sum ? 600 : 160); last = e.timeStamp; if (e.ctrlKey || !e.deltaY || shut() || !inCards() || z && z.out) return; const w = e.deltaY < 0 ? 1 : -1; if (fresh) { sum = 0; way = (w > 0 ? top() : end()) ? w : 0; }
      if (!way || w !== way) return; e.preventDefault(); sum += Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1); pullBy(Math.min(240, sum), way); clearTimeout(idle); if (sum >= 180) { way = 0; readBack(); } else idle = setTimeout(() => { sum = 0; letGo(); }, 420);
    }, { passive: false });
  }

  // ---------- a personal entry becomes a Bible reflection, or the other way round ----------
  // Kamel (29 Dec 2026): "allow me to edit any reflection that was created before to change it to personal or vice versa". The words
  // move as they are. What had been made from them doesn't fit the other kind, so it is made again there.
  const SWAP = ICO("M7 4L3.5 7.5L7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7"), dayFor = k => { const d = F.iso(dateOf(k)); let i = 0; while (i < DAYS - 1 && F.iso(dateOf(i + 1)) <= d) i++; return i; };
  // A new one goes after the last of its day, so the order stays the order of writing even when an earlier one was removed.
  const slotFree = i => { const u = refs(i), all = Array.from({ length: F.REFL_MAX }, (_, n) => keyOf(i, n)), last = u.length ? all.indexOf(u.at(-1)) : -1; return [...all.slice(last + 1), ...all].find(q => !u.includes(q)); };
  function kindAsk(k, box) { // box: from the writing box
    if (vBusy(k)) return; const x = mt(), d = $("askSheet"), M = isMine(k), now = M ? dayFor(k) : 0, last = Math.max(now, Math.min(pos().idx, DAYS - 1)); if (!M && !snOf(k)) return kindMove(k);
    d.innerHTML = `<h3 id="askH">${esc(M ? x.kDay : x.kMine)}</h3>${M ? `<select id="kDay" aria-labelledby="askH">${Array.from({ length: last + 1 }, (_, n) => last - n).map(i => `<option value="${i}"${i === now ? " selected" : ""}>${esc(bare(`${t().dayRow(i + 1)}: ${otP(i)} · ${ntP(i)}`))}</option>`).join("")}</select>` : `<p>${esc(x.kLose)}</p>`}<button type="button" class="solid vbtn" data-kgo="${k}"${box ? " data-box" : ""}>${esc(M ? x.toBible : x.toMine)}</button><button type="button" class="ghost vbtn" data-kno>${esc(x.kNo)}</button>`;
    if (!d.open) d.showModal(); d.focus();
  }
  function kindMove(k, day, box) { // box: still being written, so it goes on in the other box
    noteCommit(k); const M = isMine(k), own = M && F.iso(dateOf(k)) !== F.iso(new Date(k)) ? F.iso(dateOf(k)) : "", when = F.iso(whenOf(k)), note = noteOf(k), pin = pinned(k), made = !!snOf(k), old = snOf(k), i = dayOf(k), pics = M ? phOf(k) : refs(i).length < 2 ? phOf(i) : []; let to;
    if (M) { to = slotFree(day); if (to === undefined) return toast(lk().full); if (phOf(day).length + pics.length > F.PHOTO_MAX) return toast(mt().phMax); }
    else { const w = recOf(k).t, d = whenOf(k); to = w && F.iso(new Date(w)) === F.iso(d) ? w : new Date(d).setHours(12, 0, 0, 0); while ((state.mine || {})[to]) to++; }
    if ($("reader").open) $("reader").close(); if (old) { vnDrop(old); vApi("DELETE", { id: old }).catch(() => {}); }
    pendSet(k); vJobs.delete(k); delete drafts[k]; edit.delete(dayOf(k)); trPick.delete(k);
    if (!M || (state.mine || {})[k]) recSet(k, { note: "", sn: "", pin: false, ...(M ? { ph: [] } : {}) }); if (!M && pics.length) setPhotos(i, []);
    if (note.trim() || !M) recSet(to, { note, pin, ...(M ? own ? { dt: own } : {} : { d: when, ph: pics, ax: pics }) }); if (M && pics.length) setPhotos(day, [...phOf(day), ...pics]);
    if (pics.length) phApi("POST", null, { move: pics, mine: !M }).catch(() => {}); state = F.cleanState(state); save();
    if (box) return openEdit(to); if (made && token) vMake(to, true); render(); toast(M ? mt().kDone(day + 1) : mt().kDoneMine);
  }
  // ---------- the date of an entry ----------
  // Kamel (30 Dec 2026): "Allow me to edit the date of a reflection". It moves in the Journal; the reading day it is about, and
  // what I ticked there, stay as they are. Never a day that hasn't come, except the one it already has.
  function dateAsk(k) {
    const x = mt(), d = $("askSheet"), at = F.iso(whenOf(k)), today = F.iso(new Date());
    d.innerHTML = `<h3 id="askH">${esc(x.dateW)}</h3><input type="date" id="kDate" aria-labelledby="askH" value="${at}" max="${at > today ? at : today}" required><button type="button" class="solid vbtn" data-dgo="${k}">${esc(x.dateGo)}</button><button type="button" class="ghost vbtn" data-kno>${esc(x.kNo)}</button>`;
    $("kDate").oninput = () => { d.querySelector("[data-dgo]").disabled = !$("kDate").validity.valid; };
    if (!d.open) d.showModal(); d.focus();
  }
  function dateSet(k, v) {
    if (v === F.iso(whenOf(k))) return; noteCommit(k); vPatch(k, isMine(k) ? { d: v } : { dt: v === F.iso(dateOf(dayOf(k))) ? "" : v });
    const r = $("reader"), y = r.scrollTop; if (view === "journal") renderJournal(); if (r.open) { renderReader(); r.scrollTop = y; } toast(mt().dateDone(fmtLong(whenOf(k))));
  }
  document.addEventListener("click", e => {
    const q = e.target.closest("[data-date]"); if (q) return dateAsk(+q.dataset.date);
    const s = e.target.closest("[data-dgo]"); if (s) { const i = $("kDate"); if (!i.validity.valid) return; $("askSheet").close(); return dateSet(+s.dataset.dgo, i.value); }
    const a = e.target.closest("[data-kind]"); if (a) { return kindAsk(+a.dataset.kind, !!a.closest(".redit")); }
    const g = e.target.closest("[data-kgo]"); if (g) { const s = $("kDay"), day = s ? +s.value : 0; $("askSheet").close(); return kindMove(+g.dataset.kgo, day, "box" in g.dataset); }
    if (e.target.closest("[data-kno]")) $("askSheet").close();
    const m = e.target.closest("[data-gomine]"); if (m) { const k = +m.dataset.gomine; if ($("reader").open) $("reader").close(); foldSet("all"); go("journal"); const c = cardOf(k); if (c) { c.scrollIntoView({ block: "center" }); cardOpen(k); } }
  });
