// Five-Day Bible Plan: a day's reflection, spoken or typed, becomes a tidied reflection and Study Notes.
//   GET ?ids=a,b,…     → {notes: {id: note}}   (at most 40)
//   POST {audio}       → {transcript}          (base64 MP3; never stored)
//   POST {transcript, reading} → the tidied reflection
//   POST {study: {transcript, saw, chapters, others}} → the Study Notes
//   POST {translate: {lines, to: "ar" | "en"}} → {lines}  (the same lines in the other language)
//   POST {egyptian: {lines}} → {lines}      (Arabic lines in simple Egyptian, the meaning unchanged)
//   POST {group: {saw, me, title}} → {title, groups}   (which points belong to one idea, as places in the two lists, and a clear title)
//   Any POST but {note} may carry `job`, 24 hex characters made by the page. The answer is then also kept for 20 minutes:
//   GET ?job=…         → {job: {status, body} | {running: true} | null}
//   Phones need it: Safari gives up on a request after 60 quiet seconds, and drops it when the screen locks.
//   POST {note}        → {id}                  (keeps what was made)
//   DELETE ?id=… or ?all=1 → 204
// Open to everyone who signs in. The Google accounts in REFLECTION_EMAILS (comma separated) are Kamel's own: their
// Study Notes speak to a "man of God" and they have no limits. The free AI credit ($5 every 30 days, about 125
// reflections at $0.04) is shared, so everyone else has a daily limit each and one monthly limit together.
import { randomBytes } from "node:crypto";
import { verifyPerson, isOwner, redis, readBody } from "./_sync.js";
import { transcribe, shape, study, translate, egyptian, group, addedWords } from "./_voice.js";

export const config = { maxDuration: 300 };
const MAX_AUDIO = 4000000, MAX_TEXT = 40000, MAX_NOTE = 160000, MAX_NOTES = 1600; // Vercel accepts bodies up to 4.5 MB
const PER_DAY = 6, PER_MONTH = 90; // of each step: writing down, reflection, Study Notes, translation
const ID_RE = /^[a-f0-9]{24}$/;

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
      if (req.method === "DELETE") {
        if (q.all === "1") {
          const ids = ((await redis(["SMEMBERS", set], fetchImpl)) || []).filter(i => ID_RE.test(i));
          if (ids.length) await redis(["DEL", ...ids.map(key)], fetchImpl);
          await redis(["DEL", set], fetchImpl);
          return send(204);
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

      const jobKey = id => "five-day-plan-job:" + who.sub + ":" + id;
      if (req.method === "GET" && q.job !== undefined) {
        const raw = ID_RE.test(String(q.job)) ? await redis(["GET", jobKey(q.job)], fetchImpl) : null;
        return send(200, { job: raw ? JSON.parse(raw) : null });
      }
      if (req.method === "GET") {
        const ids = [...new Set(String(q.ids || "").split(","))].filter(i => ID_RE.test(i)).slice(0, 40), notes = {};
        if (ids.length) ((await redis(["MGET", ...ids.map(key)], fetchImpl)) || []).forEach((raw, k) => { try { if (raw) notes[ids[k]] = JSON.parse(raw); } catch (e) {} });
        return send(200, { notes });
      }

      let body; try { body = await readBody(req, MAX_AUDIO + 1000); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      const { audio, transcript, reading, study: s, translate: tr, egyptian: eg, group: gr, note } = body || {};
      if (note !== undefined) {
        const raw = note && typeof note === "object" && !Array.isArray(note) ? JSON.stringify(note) : "";
        if (!raw || raw.length > MAX_NOTE) return send(400, { error: "bad note" });
        if (Number(await redis(["SCARD", set], fetchImpl)) >= MAX_NOTES) return send(409, { error: "note limit reached" });
        const id = [...rand()].map(b => b.toString(16).padStart(2, "0")).join("");
        await redis(["SET", key(id), raw], fetchImpl); await redis(["SADD", set, id], fetchImpl);
        return send(200, { id });
      }
      const token = req.headers["x-vercel-oidc-token"];
      if (!token) return send(503, { error: "AI Gateway sign-in is not available" });
      // "running" ends by itself once the function can no longer be alive (maxDuration).
      if (typeof body.job === "string" && ID_RE.test(body.job)) { await redis(["SET", jobKey(body.job), JSON.stringify({ running: true }), "EX", 330], fetchImpl); job = jobKey(body.job); }
      if (typeof audio === "string") {
        if (audio.length > MAX_AUDIO) return send(413, { error: "too long" });
        if (!audio || !/^[A-Za-z0-9+/]+={0,2}$/.test(audio)) return send(400, { error: "bad audio" });
        await spend("hear");
        const t = await transcribe(audio, token, fetchImpl);
        return t.text ? send(200, { transcript: t.text }) : send(422, { error: "no speech" });
      }
      if (typeof transcript === "string" && transcript.trim() && transcript.length <= MAX_TEXT) {
        await spend("shape");
        const n = await shape(transcript, token, fetchImpl, typeof reading === "string" ? reading : "");
        return send(200, { ...n, added: addedWords(transcript, [n.title, n.passage, ...n.saw, ...n.me].join("\n")) });
      }
      if (s && typeof s.transcript === "string" && s.transcript.trim() && JSON.stringify(s).length <= 2 * MAX_TEXT) { await spend("study"); return send(200, await study(s, token, fetchImpl, owner)); }
      const good = l => Array.isArray(l) && l.length && l.length <= 400 && l.every(x => typeof x === "string") && l.some(x => x.trim()) && l.join("").length <= MAX_TEXT;
      if (eg && good(eg.lines)) { await spend("egyptian"); return send(200, { lines: await egyptian(eg.lines, token, fetchImpl) }); }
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
