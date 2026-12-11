// Reading-plan sync: GET / PUT / DELETE one person's progress.
// Auth: a Google Sign-In ID token in "Authorization: Bearer <token>", checked with Google and
// required to be issued for our client (PUBLIC_GOOGLE_CLIENT_ID). Data is keyed by the Google
// account id (sub) in Upstash Redis (Vercel Marketplace env vars). Stores only {days, start, done}.
import Plan from "../books/reading-plan/src/plan.cjs";

const env = (...names) => names.map(n => process.env[n]).find(Boolean) || "";

async function verify(req, fetchImpl) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  const clientId = env("PUBLIC_GOOGLE_CLIENT_ID");
  if (!m || !clientId) return null;
  const r = await fetchImpl("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(m[1]));
  if (!r.ok) return null;
  const info = await r.json();
  const issuer = info.iss === "accounts.google.com" || info.iss === "https://accounts.google.com";
  const fresh = Number(info.exp) * 1000 > Date.now();
  return info.aud === clientId && issuer && fresh && info.sub ? info.sub : null;
}

async function redis(cmd, fetchImpl) {
  const url = env("KV_REST_API_URL", "UPSTASH_REDIS_REST_URL"), token = env("KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");
  if (!url || !token) throw Object.assign(new Error("storage not configured"), { status: 503 });
  const r = await fetchImpl(url, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  if (!r.ok) throw Object.assign(new Error("storage error"), { status: 502 });
  return (await r.json()).result;
}

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  let raw = "";
  for await (const chunk of req) { raw += chunk; if (raw.length > 20000) throw Object.assign(new Error("too large"), { status: 413 }); }
  return JSON.parse(raw || "null");
}

export function makeHandler(fetchImpl = fetch) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const send = (status, obj) => { res.statusCode = status; if (obj === undefined) return res.end(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    try {
      if (!["GET", "PUT", "DELETE"].includes(req.method)) { res.setHeader("Allow", "GET, PUT, DELETE"); return send(405, { error: "method not allowed" }); }
      const sub = await verify(req, fetchImpl);
      if (!sub) return send(401, { error: "sign in required" });
      const key = "reading-plan:" + sub;
      if (req.method === "GET") {
        const raw = await redis(["GET", key], fetchImpl);
        let saved = null; try { saved = Plan.cleanState(JSON.parse(raw)); } catch (e) {}
        return send(200, { state: saved });
      }
      if (req.method === "DELETE") { await redis(["DEL", key], fetchImpl); return send(204); }
      let body; try { body = await readBody(req); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      const clean = Plan.cleanState(body);
      if (!clean) return send(400, { error: "invalid plan" });
      await redis(["SET", key, JSON.stringify(clean)], fetchImpl);
      return send(200, { state: clean });
    } catch (e) {
      return send(e.status || 500, { error: e.status ? e.message : "server error" });
    }
  };
}

export default makeHandler();
