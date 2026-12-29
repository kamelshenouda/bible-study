// Five-Day Bible Plan: the backup in someone's own Google Drive (Kamel, 28 Dec 2026). How it works: api/_drive.js.
//   POST {connect: true}  → {url}      Google's permission page, for the account that is signed in
//   GET  ?code=…&state=…  → back to the plan   (Google sends the browser here)
//   POST {sync: true}     → {on, last, folder, err, long, changed}   backs up, and brings in what changed in Drive
//   DELETE                → 204        ends it; the files stay in the person's Drive
// For now only Kamel's own accounts (REFLECTION_EMAILS), like everything he tries first.
import { randomBytes } from "node:crypto";
import { verifyPerson, isOwner, redis, readBody } from "./_sync.js";
import { ready, askUrl, connect, disconnect, sync, stateKey, ORIGIN } from "./_drive.js";

export const config = { maxDuration: 300 };

export function makeHandler(fetchImpl = fetch, env = process.env) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const send = (status, obj) => { res.statusCode = status; if (obj === undefined) return res.end(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    try {
      if (!["GET", "POST", "DELETE"].includes(req.method)) { res.setHeader("Allow", "GET, POST, DELETE"); return send(405, { error: "method not allowed" }); }
      if (req.method === "GET") {
        // Google's answer carries no sign-in of ours. The one-time state says who asked, and connect() checks it is the same Google account.
        const q = req.query || Object.fromEntries(new URL(req.url || "/", "http://x").searchParams), st = String(q.state || "");
        const back = how => { res.statusCode = 302; res.setHeader("Location", `${ORIGIN}/five-day-plan/?drive=${how}`); res.end(); };
        const sub = /^[A-Za-z0-9_-]{43}$/.test(st) ? await redis(["GETDEL", stateKey(st)], fetchImpl) : null;
        if (!sub || !q.code) return back("no");
        try { await connect(String(q.code), sub, fetchImpl); } catch (e) { console.error("five-day-plan-drive connect", e.message); return back(e.message === "another account" ? "other" : "no"); }
        return back("ok");
      }
      const who = await verifyPerson(req, fetchImpl);
      if (!who) return send(401, { error: "sign in required" });
      if (req.method === "DELETE") { await disconnect(who.sub, fetchImpl); return send(204); }
      if (!isOwner(who, env)) return send(403, { error: "not open yet" });
      if (!ready()) return send(503, { error: "not set up" });
      let body; try { body = await readBody(req, 1000); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      if (body && body.connect) { const st = randomBytes(32).toString("base64url"); await redis(["SET", stateKey(st), who.sub, "EX", 900], fetchImpl); return send(200, { url: askUrl(st, who.email) }); }
      if (body && body.sync) return send(200, await sync(who.sub, fetchImpl));
      return send(400, { error: "send connect or sync" });
    } catch (e) {
      console.error("five-day-plan-drive", e.status || 500, e.message);
      return send(e.status || 500, { error: e.status ? e.message : "server error" });
    }
  };
}
export default makeHandler();
