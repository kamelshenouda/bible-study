  // ---------- a recording is kept on this device until its words are written down ----------
  // Kamel (25 Dec 2026) reads in his Bible app while recording here, and a phone may close a page that is not in front. So
  // every second of a recording also goes to IndexedDB, and comes back after a reload. It never leaves the device from here,
  // and is deleted as soon as its words are saved, it is cancelled, the plan starts over or they sign out.
  // A recording has parts: one for each time the microphone was opened. Each part is its own audio file.
  const RDB = "five-day-plan-rec", RDAYS = 14; let rdbP = null, rLock = false;
  const rdb = () => rdbP || (rdbP = new Promise((ok, no) => { const q = indexedDB.open(RDB, 1); q.onupgradeneeded = () => { q.result.createObjectStore("recs", { keyPath: "id" }); q.result.createObjectStore("chunks", { keyPath: ["id", "n"] }); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
  const rTx = async (mode, f) => { const d = await rdb(); return new Promise((ok, no) => { const x = d.transaction(["recs", "chunks"], mode), r = f(x.objectStore("recs"), x.objectStore("chunks")); x.oncomplete = () => ok(r && r.result); x.onerror = x.onabort = () => no(x.error); }); };
  const rRange = id => IDBKeyRange.bound([id, 0], [id, Infinity]), rLive = new Set(); // rLive: the recordings this page knows
  // Another open tab must not offer a recording that is still running here. The lock goes when this page does.
  const rHold = () => { if (rLock || !navigator.locks) return; rLock = true; navigator.locks.request(RDB, () => new Promise(() => {})).catch(() => {}); };
  const recNew = i => { const r = { id: Date.now() + "-" + Math.random().toString(36).slice(2, 8), i, n: 0, q: Promise.resolve(), gone: false }; rLive.add(r); rHold(); return r; };
  // Written one after the other. Without storage (a private window, a full phone) recording works as before.
  function recAdd(r, part, blob, secs) {
    const n = r.n++, type = blob.type;
    r.q = r.q.then(async () => { const buf = await blob.arrayBuffer(); if (r.gone) return; await rTx("readwrite", (recs, chunks) => { recs.put({ id: r.id, i: r.i, at: Date.now(), secs }); chunks.put({ id: r.id, n, part, type, buf }); }); }).catch(() => {});
  }
  const rWipe = id => rTx("readwrite", (recs, chunks) => { recs.delete(id); chunks.delete(rRange(id)); }).catch(() => {});
  function recDrop(i) { for (const r of rLive) if (i === undefined || r.i === i) { r.gone = true; rLive.delete(r); r.q = r.q.then(() => rWipe(r.id)); } }
  function recDropAll() { recDrop(); rTx("readwrite", (recs, chunks) => { recs.clear(); chunks.clear(); }).catch(() => {}); }
  // What an earlier page left behind, newest first: [{ i, secs, parts: [Blob], r }]
  async function recLeft() {
    const all = await rTx("readonly", recs => recs.getAll()), out = [];
    for (const m of all.sort((a, b) => b.at - a.at)) {
      const cs = await rTx("readonly", (recs, chunks) => chunks.getAll(rRange(m.id)));
      if (!cs.length || m.secs < 1 || Date.now() - m.at > RDAYS * 864e5 || out.some(o => o.i === m.i)) { rWipe(m.id); continue; }
      const parts = [...new Set(cs.map(c => c.part))].map(p => { const own = cs.filter(c => c.part === p); return new Blob(own.map(c => c.buf), { type: own[0].type }); });
      const r = { id: m.id, i: m.i, n: cs[cs.length - 1].n + 1, q: Promise.resolve(), gone: false }; rLive.add(r); out.push({ i: m.i, secs: m.secs, parts, r });
    }
    return out;
  }
  async function recBack() {
    try {
      const left = navigator.locks ? await navigator.locks.request(RDB, { ifAvailable: true }, l => l ? recLeft() : []) : await recLeft();
      const back = left.filter(k => !vRec && !vJobs.has(k.i)); if (!back.length) return; rHold();
      for (const k of back) vJobs.set(k.i, { kept: k, why: "back", idle: true });
      if (isMine(back[0].i)) return mineOpen(back[0].i, true);
      const d = dayOf(back[0].i); selDay = d === Math.min(pos().idx, DAYS - 1) ? null : d; stripMove = "center"; render();
    } catch (e) {} // no storage here
  }
