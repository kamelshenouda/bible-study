// The Google Drive backup: signing in to Drive, and keeping the app and the person's own folder the same, both ways.
// Permission is "drive.file": Google only lets this site see files it made itself, never the rest of the Drive.
// What was the same last time is kept on the Drive files themselves (appProperties): h, a hash of what the app had, and
// m, Google's checksum of the file (w, a hash of my own words, tells a moved entry from a removed one). So a run can stop anywhere and the next one goes on, also after connecting again.
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";
import F from "../books/five-day-plan/src/fiveday.cjs";
import { redis } from "./_sync.js";
import { render, nameOf, apply } from "./_drive_md.js";

export const USERS = "five-day-plan-drive-users", SCOPE = "https://www.googleapis.com/auth/drive.file", ORIGIN = "https://bible.kamelnabil.com";
export const REDIRECT = ORIGIN + "/api/five-day-plan-drive";
export const recKey = sub => "five-day-plan-drive:" + sub, stateKey = s => "five-day-plan-drive-state:" + s;
const planKey = sub => "five-day-plan:" + sub, noteKey = (sub, id) => "five-day-plan-note:" + sub + ":" + id, noteSet = sub => "five-day-plan-notes:" + sub;
const API = "https://www.googleapis.com/drive/v3/files", UP = "https://www.googleapis.com/upload/drive/v3/files", FOLDER = "application/vnd.google-apps.folder";
const FIELDS = "id,name,mimeType,md5Checksum,modifiedTime,parents,appProperties";
const FOLDERS = { root: ["Five-Day Bible Plan"], bible: ["Bible journal", "root"], mine: ["Personal journal", "root"], removed: ["Removed from the app", "root"], other: ["Other versions", "root"], photos: ["Photos", "root"], safety: ["Safety copies", "root"] };
const DAILY = 30, SECRET = () => process.env.GOOGLE_CLIENT_SECRET || "", CLIENT = () => process.env.PUBLIC_GOOGLE_CLIENT_ID || "";
export const ready = () => !!(SECRET() && CLIENT());
const fail = (status, message) => Object.assign(new Error(message), { status }), md5 = s => createHash("md5").update(s).digest("hex"), hash = s => createHash("sha256").update(s).digest("hex").slice(0, 32);

// ---------- Google's permission ----------
// The lasting key to the Drive folder is kept encrypted: the database alone can't open it.
const lock = () => Buffer.from(hkdfSync("sha256", SECRET(), "five-day-plan-drive", "refresh token", 32));
export function seal(text) { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", lock(), iv), b = Buffer.concat([c.update(text, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString("base64url"); }
function unseal(s) { const b = Buffer.from(s, "base64url"), d = createDecipheriv("aes-256-gcm", lock(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); }
const token = (fetchImpl, body) => fetchImpl("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: CLIENT(), client_secret: SECRET(), ...body }).toString() });
export const askUrl = (state, email) => "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: CLIENT(), redirect_uri: REDIRECT, response_type: "code", scope: "openid " + SCOPE, access_type: "offline", prompt: "consent", state, ...(email ? { login_hint: email } : {}) });
// The code Google sent back → the lasting key. Only for the account that is signed in here, and only with the Drive box ticked.
export async function connect(code, sub, fetchImpl) {
  const r = await token(fetchImpl, { grant_type: "authorization_code", code, redirect_uri: REDIRECT }); if (!r.ok) throw fail(502, "google refused the code");
  const j = await r.json(), drop = () => fetchImpl("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: j.refresh_token || j.access_token }).toString() }).catch(() => {});
  let who = ""; try { who = JSON.parse(Buffer.from(j.id_token.split(".")[1], "base64url")).sub; } catch (e) {}
  if (who !== sub) { await drop(); throw fail(403, "another account"); }
  if (!String(j.scope || "").split(" ").includes(SCOPE) || !j.refresh_token) throw fail(403, "no drive permission");
  await redis(["SET", recKey(sub), JSON.stringify({ key: seal(j.refresh_token), since: Date.now() })], fetchImpl);
  await redis(["SADD", USERS, sub], fetchImpl);
}
export async function disconnect(sub, fetchImpl) {
  const rec = await record(sub, fetchImpl); await redis(["DEL", recKey(sub)], fetchImpl); await redis(["SREM", USERS, sub], fetchImpl);
  if (rec && rec.key) try { await fetchImpl("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: unseal(rec.key) }).toString() }); } catch (e) {}
}
export async function record(sub, fetchImpl) { try { return JSON.parse(await redis(["GET", recKey(sub)], fetchImpl)); } catch (e) { if (e.status) throw e; return null; } }
export const tell = rec => rec ? { on: true, last: rec.last || 0, folder: rec.folder || "", err: rec.err || "", long: rec.long || 0 } : { on: false };

async function access(rec, fetchImpl) {
  let key; try { key = unseal(rec.key); } catch (e) { throw fail(403, "reconnect"); }
  const r = await token(fetchImpl, { grant_type: "refresh_token", refresh_token: key });
  if (r.ok) return (await r.json()).access_token;
  const j = await r.json().catch(() => ({})); throw j.error === "invalid_grant" ? fail(403, "reconnect") : fail(502, "google sign-in " + r.status);
}

// ---------- the few things asked of Drive ----------
function drive(bearer, fetchImpl) {
  async function call(url, o = {}, n = 0) {
    const r = await fetchImpl(url, { ...o, headers: { Authorization: "Bearer " + bearer, ...o.headers } });
    if (r.ok) return r;
    const why = await r.text().catch(() => "");
    if ((r.status === 429 || r.status >= 500 || r.status === 403 && /rateLimitExceeded/i.test(why)) && n < 3) { await new Promise(k => setTimeout(k, 500 * 2 ** n)); return call(url, o, n + 1); }
    throw fail(502, /storageQuotaExceeded/.test(why) ? "full" : /accessNotConfigured|SERVICE_DISABLED/.test(why) ? "api off" : "drive " + r.status);
  }
  const json = (method, url, body) => call(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(r => r.json());
  function multi(method, url, meta, data, type) {
    const b = "fdp" + randomBytes(12).toString("hex"), body = Buffer.concat([Buffer.from(`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n`), Buffer.from(data), Buffer.from(`\r\n--${b}--`)]);
    return call(`${url}?uploadType=multipart&fields=${FIELDS}`, { method, headers: { "Content-Type": "multipart/related; boundary=" + b }, body }).then(r => r.json());
  }
  return {
    async list() { const all = []; let page = ""; do { const j = await (await call(`${API}?${new URLSearchParams({ q: "trashed = false and appProperties has { key='fdp' and value='1' }", pageSize: "1000", fields: `nextPageToken,files(${FIELDS})`, ...(page ? { pageToken: page } : {}) })}`)).json(); all.push(...j.files); page = j.nextPageToken || ""; } while (page); return all; },
    folder: (name, parent, k) => json("POST", `${API}?fields=${FIELDS}`, { name, mimeType: FOLDER, ...(parent ? { parents: [parent] } : {}), appProperties: { fdp: "1", k } }),
    create: (name, parent, props, data, type) => multi("POST", UP, { name, parents: [parent], appProperties: { fdp: "1", ...props } }, data, type),
    write: (id, name, props, data, type) => multi("PATCH", `${UP}/${id}`, { name, appProperties: props }, data, type),
    mark: (id, props) => json("PATCH", `${API}/${id}?fields=${FIELDS}`, { appProperties: props }),
    move: (f, to, props) => json("PATCH", `${API}/${f.id}?${new URLSearchParams({ addParents: to, removeParents: (f.parents || []).join(","), fields: FIELDS })}`, { appProperties: props }),
    read: id => call(`${API}/${id}?alt=media`).then(r => r.text()),
    remove: id => call(`${API}/${id}`, { method: "DELETE" }),
  };
}

// ---------- what there is to back up ----------
const parseJson = s => { try { return JSON.parse(s); } catch (e) { return null; } };
export async function gather(sub, fetchImpl) {
  const s = F.cleanState(parseJson(await redis(["GET", planKey(sub)], fetchImpl))); if (!s) return null;
  const items = new Map(), photos = [], add = (k, it) => { if (String(it.note || "").trim() || it.sn) items.set(k, it); };
  for (const i of Object.keys(s.days).map(Number)) {
    const d = s.days[i], at = { kind: "bible", i, day: i + 1, date: F.iso(F.dateOf(s.start, i, s.lag)), t: d.t, reading: { en: [F.passage(F.otDay(i, s.ot), F.OT, "en"), F.passage(F.ntDay(i, s.nt), F.NT, "en")].join("; "), ar: [F.passage(F.otDay(i, s.ot), F.OT, "ar"), F.passage(F.ntDay(i, s.nt), F.NT, "ar")].join("؛ ") } };
    add("r:" + i, { ...at, date: d.dt || at.date, slot: 0, note: d.note, sn: d.sn }); for (const q of Object.keys(d.more || {})) add(`r:${i}.${q}`, { ...at, date: d.more[q].dt || at.date, slot: +q, note: d.more[q].note, sn: d.more[q].sn });
    for (const id of d.ph || []) if (id[0] !== "l") photos.push(id);
  }
  for (const id of Object.keys(s.mine || {})) { const e = s.mine[id]; add("m:" + id, { kind: "mine", id, date: e.d || new Date(+id).toISOString().slice(0, 10), t: e.t, note: e.note, sn: e.sn }); for (const p of e.ph || []) if (p[0] !== "l") photos.push(p); }
  const ids = [...items.values()].map(x => x.sn).filter(Boolean), notes = {};
  for (let a = 0; a < ids.length; a += 40) (await redis(["MGET", ...ids.slice(a, a + 40).map(id => noteKey(sub, id))], fetchImpl) || []).forEach((raw, q) => { const n = parseJson(raw); if (n && typeof n === "object") notes[ids[a + q]] = n; });
  for (const [k, it] of items) { it.n = notes[it.sn] || null; if (it.sn && !it.n) it.lost = true;
    const own = it.kind === "mine" && it.n && F.mdPlain(it.note || "").trim(); if (own && ![it.n.src, it.n.kept].includes(F.wordsId(own))) it.n = null; // changed since it was organized: the file has my words alone, like the app
    if (!it.n && !String(it.note || "").trim()) items.delete(k); }
  return { state: s, items, notes, photos };
}

// Puts one item changed in Drive into the plan. The plan is read again just before, so a tick made meanwhile stays.
async function bring(sub, it, got, fetchImpl, now) {
  let sn = it.sn || "";
  if (got.nChanged) {
    const old = sn; sn = "";
    if (got.n) { sn = randomBytes(12).toString("hex"); await redis(["SET", noteKey(sub, sn), JSON.stringify(got.n)], fetchImpl); await redis(["SADD", noteSet(sub), sn], fetchImpl); }
    if (old) { await redis(["EXPIRE", noteKey(sub, old), 30 * 86400], fetchImpl); await redis(["SREM", noteSet(sub), old], fetchImpl); } // the version before, for a month
  }
  const s = F.cleanState(parseJson(await redis(["GET", planKey(sub)], fetchImpl))); if (!s) throw fail(502, "the plan is gone");
  const mine = it.kind === "mine", d = mine ? (s.mine || {})[it.id] : s.days[it.i]; if (!d) return false;
  const cur = it.slot ? (d.more || {})[it.slot] || {} : d; if ((cur.sn || "") !== (it.sn || "") || (cur.note || "") !== (it.note || "")) return false; // changed in the app this very moment: next time
  const p = { note: got.note, sn }, t = Math.max(now, (d.t || 0) + 1);
  if (mine) s.mine[it.id] = { ...d, ...p, t }; else s.days[it.i] = it.slot ? { ...d, more: { ...d.more, [it.slot]: { ...cur, ...p } }, t } : { ...d, ...p, t };
  await redis(["SET", planKey(sub), JSON.stringify(F.cleanState(s))], fetchImpl);
  return true;
}

const words = it => { const s = String(it.note || "").trim(); return s ? hash(s) : null; };

// ---------- one run ----------
// → { changed: reflections changed here because of Drive, ... } and the saved record. One run at a time for each person.
export async function sync(sub, fetchImpl = fetch, { now = Date.now(), limit = 240000 } = {}) {
  const rec = await record(sub, fetchImpl); if (!rec) return { on: false };
  const busy = recKey(sub) + ":busy", me = randomBytes(8).toString("hex"), began = Date.now();
  if (await redis(["SET", busy, me, "NX", "EX", 300], fetchImpl) !== "OK") return { ...tell(rec), busy: true };
  let changed = 0, long = 0, err = "", folder = rec.folder || "", over = false;
  try {
    const g = drive(await access(rec, fetchImpl), fetchImpl), files = await g.list(), byK = new Map(), dirs = {};
    // Twice the same one (a copy made in Drive): the one touched last counts; a folder is always the same one of the two.
    for (const f of files) { const k = (f.appProperties || {}).k, o = byK.get(k); if (k && (!o || (/^[rm]:/.test(k) ? f.modifiedTime > o.modifiedTime : f.id < o.id))) byK.set(k, f); }
    const dir = async name => dirs[name] ??= (async () => { const [label, up] = FOLDERS[name], f = byK.get("d:" + name); return f ? f.id : (await g.folder(label, up && await dir(up), "d:" + name)).id; })();
    folder = await dir("root");
    const data = await gather(sub, fetchImpl);
    if (data) {
      // An entry that changed its kind (personal or Bible) has a new key and the same words: its file goes along with it.
      const left = [...byK].filter(([k, f]) => /^[rm]:/.test(k) && !data.items.has(k) && f.appProperties.w), moved = new Set();
      for (const [k, it] of data.items) { const w = !byK.has(k) && words(it), at = w ? left.findIndex(([, f]) => f.appProperties.w === w) : -1; if (at < 0) continue; const [[old, f]] = left.splice(at, 1); byK.delete(old); byK.set(k, f); moved.add(k); }
      const todo = [...data.items].map(([k, it]) => async () => {
        if (it.lost) return; // its Study Notes could not be read: leave the file as it is
        const f = byK.get(k), text = render(it), h = hash(text), a = f ? f.appProperties : {}, name = nameOf(it), home = it.kind === "mine" ? "mine" : "bible", props = { k, h, m: md5(text), w: words(it) };
        if (!f) { if (!props.w) delete props.w; return void await g.create(name, await dir(home), props, text, "text/markdown"); }
        const save = () => g.write(f.id, name, props, text, "text/markdown"), keep = (what, body) => dir("other").then(to => g.create(`${name.replace(/\.md$/, "")} (${what}, ${new Date(now).toISOString().slice(0, 16).replace("T", " ").replace(":", ".")}).md`, to, {}, body, "text/markdown"));
        if (moved.has(k)) { // the page wrote it anew in its other kind; a change waiting in Drive is kept beside it
          if (a.m !== f.md5Checksum) await keep("from Drive", await g.read(f.id));
          await g.move(f, await dir(home), { k }); return void await save();
        }
        const inApp = a.h !== h, inDrive = a.m !== f.md5Checksum; if (!inApp && !inDrive) return;
        if (!inDrive) return void await save();
        const md = await g.read(f.id), got = apply(it, md);
        if (!got) { if (md.trim()) await keep("from Drive", md); return void await save(); } // emptied in Drive: the words come back
        if (!got.noteChanged && !got.nChanged) return void (inApp ? await save() : await g.mark(f.id, { h, m: f.md5Checksum, w: props.w }));
        if (inApp && a.h) { // changed in both places: the newer one stays, the other one is kept in its own folder
          if (it.t > Date.parse(f.modifiedTime)) { await keep("from Drive", md); return void await save(); }
          await keep("from the app", text);
        }
        if (got.note.length > F.NOTE_MAX || got.n && JSON.stringify(got.n).length > 160000) { long++; return; } // more than the app can hold: the file keeps all of it
        if (!await bring(sub, it, got, fetchImpl, now)) return;
        changed++; await g.mark(f.id, { h: "0", m: f.md5Checksum }); // h is filled in below, from what the app now has
        again.push(k);
      }), again = [];
      await each(todo, 4);
      if (again.length) { const after = await gather(sub, fetchImpl); await each(again.map(k => async () => { const it = after.items.get(k); if (it) await g.mark(byK.get(k).id, { h: hash(render(it)), w: words(it) }); }), 4); data.state = after.state; data.notes = after.notes; }
      // Removed in the app (or started over): the file moves aside, it is never deleted.
      const gone = [...byK].filter(([k]) => /^[rm]:/.test(k) && !data.items.has(k)); await each(gone.map(([, f]) => async () => { await g.move(f, await dir("removed"), { k: null, h: null, m: null, w: null }); }), 4);
      await each([...new Set(data.photos)].filter(id => !byK.has("p:" + id)).map(id => async () => {
        const m = /^data:(image\/(\w+));base64,(.+)$/.exec(await redis(["GET", `five-day-plan-photo:${sub}:${id}`], fetchImpl) || ""); if (m) await g.create(`${id}.${m[2] === "jpeg" ? "jpg" : m[2]}`, await dir("photos"), { k: "p:" + id }, Buffer.from(m[3], "base64"), m[1]);
      }), 4);
      // Once a day everything in one file, exactly as the app keeps it. The last 30 days stay, and the first one of every month.
      const today = new Date(now).toISOString().slice(0, 10);
      if (!over && !byK.has("s:" + today)) {
        await g.create(`${today} everything.json`, await dir("safety"), { k: "s:" + today }, JSON.stringify({ made: new Date(now).toISOString(), about: "Five-Day Bible Plan: the whole plan (state) and the notes of every reflection (notes), as the app keeps them.", state: data.state, notes: data.notes }, null, 1), "application/json");
        const days = [...byK.keys()].filter(k => k.startsWith("s:")).map(k => k.slice(2)).concat(today).sort(), first = new Set(days.filter((d, q) => !q || days[q - 1].slice(0, 7) !== d.slice(0, 7)));
        for (const d of days.slice(0, -DAILY)) if (!first.has(d)) await g.remove(byK.get("s:" + d).id);
      }
    }
  } catch (e) { err = ["reconnect", "full", "api off"].includes(e.message) ? e.message : "later"; console.error("five-day-plan-drive", e.status || 500, e.message); }
  async function each(list, n) { const q = list.slice(); let bad = null; await Promise.all(Array.from({ length: n }, async () => { while (q.length && !bad) { if (Date.now() - began > limit) { over = true; return; } try { await q.shift()(); } catch (e) { bad = e; } } })); if (bad) throw bad; }
  const next = await record(sub, fetchImpl); // turned off meanwhile: it stays off
  let out = { on: false };
  if (next) { Object.assign(next, { folder, err: err || (over ? "later" : ""), long }, err || over ? {} : { last: now }); await redis(["SET", recKey(sub), JSON.stringify(next)], fetchImpl); out = tell(next); }
  if (await redis(["GET", busy], fetchImpl) === me) await redis(["DEL", busy], fetchImpl);
  return { ...out, changed };
}
