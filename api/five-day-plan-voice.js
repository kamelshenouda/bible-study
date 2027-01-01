// Five-Day Bible Plan: a day's reflection, spoken or typed, becomes a tidied reflection and Study Notes.
//   GET ?ids=a,b,…     → {notes: {id: note}}   (at most 40)
//   POST {audio}       → {transcript}          (base64 MP3; never stored)
//   POST {photo}       → {text, unsure}      (a data URL of a written page; its words, line by line, in simple Markdown; the picture isn't kept here)
//   POST {look}        → {text: true | false}   (the same kind of picture: is there writing in it to bring out?)
//   POST {transcript, reading} → the tidied reflection
//   POST {study: {transcript, saw, chapters, others}} → the Study Notes
//   POST {translate: {lines, to: "ar" | "en"}} → {lines}  (the same lines in the other language)
//   POST {egyptian: {lines}} → {lines}      (Arabic lines in simple Egyptian, the meaning unchanged)
//   POST {group: {saw, me, title}} → {title, groups}   (which points belong to one idea, as places in the two lists, and a clear title)
//   POST {tags: {lines}}         → {tags}   (2 to 4 topics from the plan's list)
//   POST {wiersbe: {points, saw, me, chapters, lang}} → {wiersbe}   (what his commentary says about the points, see _wiersbe.js; null: no pages of his)
//   Any POST but {note} may carry `job`, 24 hex characters made by the page. The answer is then also kept for 20 minutes:
//   GET ?job=…         → {job: {status, body} | {running: true} | null}
//   Phones need it: Safari gives up on a request after 60 quiet seconds, and drops it when the screen locks.
//   POST {make: {transcript, reading, others, have}, job} → {job}: the reflection, then its Study Notes, in one go. The work
//     goes on when the page is gone. `have` ({saw, chapters}) asks for the Study Notes alone. Sending the same job again
//     goes on where it stopped, or tells how far it is: {running, tries, note, study, err, why, over}. Kept for 3 days.
//     `mine: true` in make: a personal journal entry. Its words are only organized (kind "mine"), and there are no Study Notes.
//   POST {verses: ["Genesis 1:3-5"]} → {verses: [{code, ch, from, to, en, ar, text} | null]}   (looked up, no AI)
//   POST {note}        → {id}                  (keeps what was made)
//   DELETE ?job=…      → 204                  (cancelled: a {make} job stops before its next step)
//   DELETE ?id=… or ?all=1 → 204          (all: every reflection's notes; the personal journal's stay, or go too with &mine=1)
// Open to everyone who signs in. The Google accounts in REFLECTION_EMAILS (comma separated) are Kamel's own: their
// Study Notes speak to a "man of God" and they have no limits. The free AI credit ($5 every 30 days, about 125
// reflections at $0.04) is shared, so everyone else has a daily limit each and one monthly limit together.
import { createHash, randomBytes } from "node:crypto";
import { verifyPerson, isOwner, redis, readBody } from "./_sync.js";
import { transcribe, tidy, shape, study, live, translate, egyptian, group, tags, readPhoto, lookPhoto, addedWords } from "./_voice.js";
import { verseOf } from "./_drive_md.js";
import { wiersbe } from "./_wiersbe.js";

export const config = { maxDuration: 300 };
const MAX_AUDIO = 4000000, MAX_TEXT = 40000, MAX_NOTE = 160000, MAX_NOTES = 6000; // Vercel accepts bodies up to 4.5 MB
const PER_DAY = 6, PER_MONTH = 90; // of each step: writing down, reflection, Study Notes, translation
const ID_RE = /^[a-f0-9]{24}$/;

const tell = r => ({ running: r.until > Date.now(), tries: r.tries, note: r.note, study: r.study, err: r.err, why: r.why, over: !!r.over });

export function makeHandler(fetchImpl = fetch, env = process.env, rand = () => randomBytes(12)) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    let job = "";
    const send = async (status, obj) => {
      if (job) await redis(["SET", job, JSON.stringify({ status, body: obj }), "EX", 1200], fetchImpl).catch(() => {});
      res.statusCode = status; if (obj === undefined) return res.end(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj));
    };
    try {
      if (!["GET", "POST", "DELETE"].includes(req.method)) { res.setHeader("Allow", "GET, POST, DELETE"); return send(405, { error: "method not allowed" }); }
      const who = await verifyPerson(req, fetchImpl);
      if (!who) return send(401, { error: "sign in required" });
      const q = req.query || Object.fromEntries(new URL(req.url || "/", "http://x").searchParams);
      const set = "five-day-plan-notes:" + who.sub, key = id => "five-day-plan-note:" + who.sub + ":" + id;
      const jobKey = id => "five-day-plan-job:" + who.sub + ":" + id;
      if (req.method === "DELETE") {
        if (q.all === "1") {
          const ids = ((await redis(["SMEMBERS", set], fetchImpl)) || []).filter(i => ID_RE.test(i));
          for (let k = 0; k < ids.length; k += 40) {
            const some = ids.slice(k, k + 40), raws = (await redis(["MGET", ...some.map(key)], fetchImpl)) || [];
            const gone = some.filter((_, n) => { try { return q.mine === "1" || JSON.parse(raws[n]).kind !== "mine"; } catch (e) { return true; } });
            if (gone.length) { await redis(["DEL", ...gone.map(key)], fetchImpl); await redis(["SREM", set, ...gone], fetchImpl); }
          }
          return send(204);
        }
        if (q.job !== undefined) {
          if (!ID_RE.test(String(q.job))) return send(400, { error: "bad id" });
          await redis(["SET", jobKey(q.job) + ":stop", "1", "EX", 3600], fetchImpl); return send(204);
        }
        if (!ID_RE.test(String(q.id || ""))) return send(400, { error: "bad id" });
        await redis(["DEL", key(q.id)], fetchImpl); await redis(["SREM", set, q.id], fetchImpl);
        return send(204);
      }
      const owner = isOwner(who, env);
      const count = async (name, days) => { const k = "five-day-plan-use:" + name, n = Number(await redis(["INCR", k], fetchImpl)); if (n === 1) await redis(["EXPIRE", k, days * 86400], fetchImpl); return n; };
      // Called just before a step that costs credit.
      const spend = async step => {
        if (owner) return;
        const today = new Date().toISOString().slice(0, 10);
        if (await count([today, step, who.sub].join(":"), 2) > PER_DAY) throw Object.assign(new Error("daily limit"), { status: 429 });
        if (await count([today.slice(0, 7), step].join(":"), 40) > PER_MONTH) throw Object.assign(new Error("monthly limit"), { status: 402 });
      };

      if (req.method === "GET" && q.job !== undefined) {
        const raw = ID_RE.test(String(q.job)) ? await redis(["GET", jobKey(q.job)], fetchImpl) : null;
        const rec = raw ? JSON.parse(raw) : null;
        return send(200, { job: rec && rec.make ? tell(rec) : rec });
      }
      if (req.method === "GET") {
        const ids = [...new Set(String(q.ids || "").split(","))].filter(i => ID_RE.test(i)).slice(0, 40), notes = {};
        if (ids.length) ((await redis(["MGET", ...ids.map(key)], fetchImpl)) || []).forEach((raw, k) => { try { if (raw) notes[ids[k]] = JSON.parse(raw); } catch (e) {} });
        return send(200, { notes });
      }

      let body; try { body = await readBody(req, MAX_AUDIO + 1000); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      const { audio, photo, look, transcript, reading, study: s, translate: tr, egyptian: eg, live: lv, group: gr, tags: tg, wiersbe: ww, make: mk, note, verses } = body || {};
      if (note !== undefined) {
        const raw = note && typeof note === "object" && !Array.isArray(note) ? JSON.stringify(note) : "";
        if (!raw || raw.length > MAX_NOTE) return send(400, { error: "bad note" });
        if (Number(await redis(["SCARD", set], fetchImpl)) >= MAX_NOTES) return send(409, { error: "note limit reached" });
        const id = [...rand()].map(b => b.toString(16).padStart(2, "0")).join("");
        await redis(["SET", key(id), raw], fetchImpl); await redis(["SADD", set, id], fetchImpl);
        return send(200, { id });
      }
      if (Array.isArray(verses)) return verses.length && verses.length <= 60 && verses.every(s => typeof s === "string" && s.length <= 80) ? send(200, { verses: verses.map(verseOf) }) : send(400, { error: "bad verses" });
      const token = req.headers["x-vercel-oidc-token"];
      if (!token) return send(503, { error: "AI Gateway sign-in is not available" });
      if (mk) {
        if (typeof mk.transcript !== "string" || !mk.transcript.trim() || mk.transcript.length > MAX_TEXT || JSON.stringify(mk).length > 2 * MAX_TEXT || !ID_RE.test(String(body.job))) return send(400, { error: "bad request" });
        const k = jobKey(body.job), sig = createHash("sha256").update(mk.transcript).digest("hex"), old = JSON.parse(await redis(["GET", k], fetchImpl) || "null");
        if (old && old.sig !== sig) return send(400, { error: "another job" });
        if (old && (old.study || old.over || mk.mine && old.note || old.until > Date.now())) return send(200, { job: tell(old) });
        const rec = { make: true, sig, paid: [], bad: 0, tries: 0, ...old }, put = async p => { Object.assign(rec, p); await redis(["SET", k, JSON.stringify(rec), "EX", 3 * 86400], fetchImpl); };
        // Each step counts once towards someone's limit, however often it has to be tried.
        const step = async (name, make) => { if (await redis(["GET", k + ":stop"], fetchImpl)) throw Object.assign(new Error("cancelled"), { status: 409, stop: true }); if (!rec.paid.includes(name)) { await spend(name); rec.paid.push(name); } for (let n = 0; ; n++) try { return await make(); } catch (e) { if (n || [402, 429].includes(e.status)) throw e; console.error("five-day-plan-voice", name, e.status || 500, e.message); } };
        await put({ tries: rec.tries + 1, until: Date.now() + config.maxDuration * 1000 + 5000, err: 0, why: "" });
        try {
          if (mk.mine === true) { await put({ note: await step("shape", () => tidy(mk.transcript, token, fetchImpl, mk.page === true)), until: 0 }); return send(200, { job: tell(rec) }); }
          const have = mk.have && typeof mk.have === "object" ? mk.have : null;
          if (!have && !rec.note) { const n = await step("shape", () => shape(mk.transcript, token, fetchImpl, typeof mk.reading === "string" ? mk.reading : "")); await put({ note: { ...n, added: addedWords(mk.transcript, [n.title, n.passage, ...n.saw, ...n.me].join("\n")) } }); }
          const from = rec.note || have;
          await put({ study: await step("study", () => study({ transcript: mk.transcript, saw: from.saw, me: from.me, chapters: from.chapters, others: mk.others }, token, fetchImpl, owner)), until: 0 });
        } catch (e) {
          const err = e.status || 500, bad = rec.bad + ([402, 429].includes(err) ? 0 : 1);
          if (!e.stop) console.error("five-day-plan-voice make", err, e.message);
          await put({ until: 0, err, why: e.status ? e.message : "server error", bad, over: bad >= 6 || !!e.stop });
        }
        return send(200, { job: tell(rec) });
      }
      // "running" ends by itself once the function can no longer be alive (maxDuration).
      if (typeof body.job === "string" && ID_RE.test(body.job)) { await redis(["SET", jobKey(body.job), JSON.stringify({ running: true }), "EX", 330], fetchImpl); job = jobKey(body.job); }
      if (typeof audio === "string") {
        if (audio.length > MAX_AUDIO) return send(413, { error: "too long" });
        if (!audio || !/^[A-Za-z0-9+/]+={0,2}$/.test(audio)) return send(400, { error: "bad audio" });
        await spend("hear");
        const t = await transcribe(audio, token, fetchImpl);
        return t.text ? send(200, { transcript: t.text }) : send(422, { error: "no speech" });
      }
      const pic = look === undefined ? photo : look;
      if (typeof pic === "string") {
        if (pic.length > MAX_AUDIO) return send(413, { error: "too big" });
        if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(pic)) return send(400, { error: "bad photo" });
        if (look !== undefined) { await spend("look"); return send(200, await lookPhoto(pic, token, fetchImpl)); }
        await spend("photo"); return send(200, await readPhoto(photo, token, fetchImpl, undefined, env.ANTHROPIC_API_KEY));
      }
      if (typeof transcript === "string" && transcript.trim() && transcript.length <= MAX_TEXT) {
        await spend("shape");
        const n = await shape(transcript, token, fetchImpl, typeof reading === "string" ? reading : "");
        return send(200, { ...n, added: addedWords(transcript, [n.title, n.passage, ...n.saw, ...n.me].join("\n")) });
      }
      if (s && typeof s.transcript === "string" && s.transcript.trim() && JSON.stringify(s).length <= 2 * MAX_TEXT) { await spend("study"); return send(200, await study(s, token, fetchImpl, owner)); }
      const good = l => Array.isArray(l) && l.length && l.length <= 400 && l.every(x => typeof x === "string") && l.some(x => x.trim()) && l.join("").length <= MAX_TEXT;
      if (eg && good(eg.lines)) { await spend("egyptian"); return send(200, { lines: await egyptian(eg.lines, token, fetchImpl) }); }
      if (lv && typeof lv.transcript === "string" && Array.isArray(lv.saw) && Array.isArray(lv.me) && good([lv.transcript, ...lv.saw, ...lv.me])) { await spend("live"); return send(200, { live: await live(lv, token, fetchImpl) }); }
      if (ww && good([].concat(ww.points, ww.saw, ww.me)) && Array.isArray(ww.chapters)) { await spend("wiersbe"); return send(200, { wiersbe: await wiersbe(ww, token, fetchImpl, env) }); }
      if (tg && good(tg.lines)) { await spend("tags"); return send(200, { tags: await tags(tg.lines, token, fetchImpl) }); }
      if (gr && Array.isArray(gr.saw) && Array.isArray(gr.me) && good([...gr.saw, ...gr.me])) { await spend("group"); return send(200, await group(gr.saw, gr.me, typeof gr.title === "string" ? gr.title.slice(0, 300) : "", token, fetchImpl)); }
      if (tr && ["ar", "en"].includes(tr.to) && good(tr.lines)) {
        await spend("translate");
        return send(200, { lines: await translate(tr.lines, tr.to, token, fetchImpl) });
      }
      return send(400, { error: "send audio, a transcript or a note" });
    } catch (e) {
      // What went wrong, never anyone's words: without this a failure can't be explained afterwards.
      if (req.method === "POST") console.error("five-day-plan-voice", e.status || 500, e.message);
      // A gateway "payment required" is about the site's credit, never the person's sign-in.
      return send(e.status || 500, { error: e.status ? e.message : "server error" });
    }
  };
}
export default makeHandler();
