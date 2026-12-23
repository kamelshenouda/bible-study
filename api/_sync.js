// Shared by the sync endpoints: Google Sign-In check + one JSON value per person in Upstash Redis.
// Files starting with "_" in api/ are not routes on Vercel.
const env = (...names) => names.map(n => process.env[n]).find(Boolean) || "";

export async function identify(req, fetchImpl) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  const clientId = env("PUBLIC_GOOGLE_CLIENT_ID");
  if (!m || !clientId) return null;
  const r = await fetchImpl("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(m[1]));
  if (!r.ok) return null;
  const info = await r.json();
  const issuer = info.iss === "accounts.google.com" || info.iss === "https://accounts.google.com";
  const fresh = Number(info.exp) * 1000 > Date.now();
  return info.aud === clientId && issuer && fresh && info.sub ? info : null;
}
export const verify = async (req, fetchImpl) => { const who = await identify(req, fetchImpl); return who ? who.sub : null; };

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

// merge(incoming, saved): keeps changes made elsewhere since this device last read. onUser(who): runs on each GET.
export function makeSyncHandler({ prefix, clean, maxBytes = 20000, merge, onUser }, fetchImpl = fetch) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const send = (status, obj) => { res.statusCode = status; if (obj === undefined) return res.end(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    try {
      if (!["GET", "PUT", "DELETE"].includes(req.method)) { res.setHeader("Allow", "GET, PUT, DELETE"); return send(405, { error: "method not allowed" }); }
      const who = await identify(req, fetchImpl);
      if (!who) return send(401, { error: "sign in required" });
      const key = prefix + ":" + who.sub;
      const read = async () => { const raw = await redis(["GET", key], fetchImpl); try { return clean(JSON.parse(raw)); } catch (e) { return null; } };
      if (req.method === "GET") {
        const saved = await read();
        if (onUser) await onUser(who, fetchImpl);
        return send(200, { state: saved });
      }
      if (req.method === "DELETE") { await redis(["DEL", key], fetchImpl); return send(204); }
      let body; try { body = await readBody(req, maxBytes); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      let ok = clean(body);
      if (!ok) return send(400, { error: "invalid plan" });
      if (merge) ok = merge(ok, await read());
      await redis(["SET", key, JSON.stringify(ok)], fetchImpl);
      return send(200, { state: ok });
    } catch (e) {
      return send(e.status || 500, { error: e.status ? e.message : "server error" });
    }
  };
}
