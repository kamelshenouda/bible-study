// Shared by the sync endpoints: Google Sign-In check + one JSON value per person in Upstash Redis.
// Files starting with "_" in api/ are not routes on Vercel.
import { createHash } from "node:crypto";
const env = (...names) => names.map(n => process.env[n]).find(Boolean) || "";

// The Google accounts in REFLECTION_EMAILS (comma separated) are Kamel's own.
// In a session the answer was worked out at sign-in, because the email itself is not kept.
export const isOwner = (who, e = process.env) => who.session ? who.owner === true : !!who.email && String(e.REFLECTION_EMAILS || "").toLowerCase().split(",").map(s => s.trim()).includes(who.email);

export const verify = async (req, fetchImpl) => { const p = await verifyPerson(req, fetchImpl); return p && p.sub; };

export const SESSION_COOKIE = "__Secure-fdp-session";
export const sessionKey = id => "five-day-plan-session:" + createHash("sha256").update(id).digest("hex");
// "Bearer session": the page is signed in with the cookie from api/five-day-plan-session.js. The page has to say so in this
// header, which other sites can't add to a request, so a cookie alone never counts.
async function fromSession(req, fetchImpl) {
  const id = (String(req.headers.cookie || "").split(/;\s*/).find(c => c.startsWith(SESSION_COOKIE + "=")) || "").slice(SESSION_COOKIE.length + 1);
  if (!/^[A-Za-z0-9_-]{43}$/.test(id)) return null;
  const session = sessionKey(id), raw = await redis(["GET", session], fetchImpl);
  let s = null; try { s = JSON.parse(raw); } catch (e) {}
  return s && s.sub ? { sub: s.sub, email: "", owner: s.owner === true, session, id } : null;
}

// → { sub, email } of the signed-in person, or null. The email is only there when Google has verified it.
export async function verifyPerson(req, fetchImpl) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  if (m && m[1] === "session") return fromSession(req, fetchImpl);
  const clientId = env("PUBLIC_GOOGLE_CLIENT_ID");
  if (!m || !clientId) return null;
  const r = await fetchImpl("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(m[1]));
  if (!r.ok) return null;
  const info = await r.json();
  const issuer = info.iss === "accounts.google.com" || info.iss === "https://accounts.google.com";
  const fresh = Number(info.exp) * 1000 > Date.now();
  return info.aud === clientId && issuer && fresh && info.sub ? { sub: info.sub, email: String(info.email_verified) === "true" ? String(info.email || "").toLowerCase() : "", name: info.name, given: info.given_name, pic: info.picture } : null;
}

export async function redis(cmd, fetchImpl) {
  const url = env("KV_REST_API_URL", "UPSTASH_REDIS_REST_URL"), token = env("KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");
  if (!url || !token) throw Object.assign(new Error("storage not configured"), { status: 503 });
  const r = await fetchImpl(url, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  if (!r.ok) throw Object.assign(new Error("storage error"), { status: 502 });
  return (await r.json()).result;
}

export async function readBody(req, maxBytes) {
  if (req.body !== undefined) return typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  let raw = "";
  for await (const chunk of req) { raw += chunk; if (raw.length > maxBytes) throw Object.assign(new Error("too large"), { status: 413 }); }
  return JSON.parse(raw || "null");
}

// extra(who): more fields for the GET answer, about the person who asks. seen(who, state): runs after each GET.
export function makeSyncHandler({ prefix, clean, keep, merge, extra, seen, maxBytes = 20000 }, fetchImpl = fetch) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const send = (status, obj) => { res.statusCode = status; if (obj === undefined) return res.end(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    try {
      if (!["GET", "PUT", "DELETE"].includes(req.method)) { res.setHeader("Allow", "GET, PUT, DELETE"); return send(405, { error: "method not allowed" }); }
      const who = await verifyPerson(req, fetchImpl), sub = who && who.sub;
      if (!sub) return send(401, { error: "sign in required" });
      const key = prefix + ":" + sub;
      if (req.method === "GET") {
        const raw = await redis(["GET", key], fetchImpl);
        let saved = null; try { saved = clean(JSON.parse(raw)); } catch (e) {}
        if (seen) await seen(who, saved, fetchImpl);
        return send(200, { state: saved, ...(extra ? extra(who) : {}) });
      }
      if (req.method === "DELETE") { await redis(["DEL", key], fetchImpl); return send(204); }
      let body; try { body = await readBody(req, maxBytes); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      let ok = clean(body);
      if (!ok) return send(400, { error: "invalid plan" });
      let old = null; if (keep || merge) try { old = clean(JSON.parse(await redis(["GET", key], fetchImpl))); } catch (e) { if (e.status) throw e; }
      if (keep) ok = keep(old, body, ok);
      if (merge) ok = merge(old, ok); // the server changes the plan too (the Drive backup), so an open page never writes over what is newer
      await redis(["SET", key, JSON.stringify(ok)], fetchImpl);
      return send(200, { state: ok });
    } catch (e) {
      return send(e.status || 500, { error: e.status ? e.message : "server error" });
    }
  };
}
