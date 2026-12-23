// Trial of spoken reflections: POST {audio: base64 MP3} → {transcript}, then POST {transcript} → {text, added}.
// Works only on Vercel preview deployments, which only Kamel's Vercel login can open. On the public site it answers 404.
import { readBody } from "./_sync.js";
import { transcribe, shape, addedWords } from "./_voice.js";

export const config = { maxDuration: 120 };
const MAX_AUDIO = 4000000, MAX_TEXT = 40000; // Vercel accepts bodies up to 4.5 MB: about 12 minutes of 32 kbps MP3

export function makeHandler(fetchImpl = fetch, env = process.env) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const send = (status, obj) => { res.statusCode = status; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    try {
      if (env.VERCEL_ENV !== "preview") return send(404, { error: "not found" });
      if (req.method !== "POST") { res.setHeader("Allow", "POST"); return send(405, { error: "method not allowed" }); }
      const token = req.headers["x-vercel-oidc-token"];
      if (!token) return send(503, { error: "AI Gateway sign-in is not available" });
      let body; try { body = await readBody(req, MAX_AUDIO + 1000); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      const { audio, transcript } = body || {};
      if (typeof audio === "string") {
        if (audio.length > MAX_AUDIO) return send(413, { error: "too long" });
        if (!audio || !/^[A-Za-z0-9+/]+={0,2}$/.test(audio)) return send(400, { error: "bad audio" });
        const t = await transcribe(audio, token, fetchImpl);
        return t.text ? send(200, { transcript: t.text, seconds: t.seconds }) : send(422, { error: "no speech" });
      }
      if (typeof transcript === "string" && transcript.trim() && transcript.length <= MAX_TEXT) {
        const text = await shape(transcript, token, fetchImpl);
        return send(200, { text, added: addedWords(transcript, text) });
      }
      return send(400, { error: "send audio or a transcript" });
    } catch (e) {
      return send(e.status || 500, { error: e.status ? e.message : "server error" });
    }
  };
}
export default makeHandler();
