// Staying signed in on a device. Google's own sign-in token lasts an hour, so it is swapped once for a session:
//   POST   (Authorization: Bearer <Google token>) → starts a session on this device
//   PUT    (Authorization: Bearer session, body = the profile cookie's content) → keeps it going for another DAYS
//   DELETE (Authorization: Bearer session) → signs this device out
// Two cookies: the secret one (HttpOnly, sent only to /api, which the page can't read) and the profile one, which the page
// reads to know someone is signed in and show their name, email and photo. Redis keeps only a hash of the secret, with the
// account ID and whether it is one of Kamel's own accounts. Name, email and photo stay in the person's browser.
import { randomBytes } from "node:crypto";
import { verifyPerson, isOwner, redis, readBody, sessionKey, SESSION_COOKIE } from "./_sync.js";

const DAYS = 180, AGE = DAYS * 86400;
const cookies = (id, me, age) => [
  `${SESSION_COOKIE}=${id}; Path=/api; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`,
  `fdp-me=${me}; Path=/five-day-plan; Max-Age=${age}; Secure; SameSite=Strict`,
];
const text = (v, max) => typeof v === "string" ? v.slice(0, max) : "";
// t: when the session was last renewed, so the page renews it now and then, not on every visit.
const profile = p => encodeURIComponent(JSON.stringify({ name: text(p.name, 80), given: text(p.given, 60), email: text(p.email, 200), pic: /^https:\/\/[^\s"'<>]+$/.test(p.pic || "") ? text(p.pic, 400) : "", t: Date.now() }));

export function makeHandler(fetchImpl = fetch, env = process.env, rand = () => randomBytes(32).toString("base64url")) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const send = (status, obj) => { res.statusCode = status; if (obj === undefined) return res.end(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    try {
      if (!["POST", "PUT", "DELETE"].includes(req.method)) { res.setHeader("Allow", "POST, PUT, DELETE"); return send(405, { error: "method not allowed" }); }
      if (req.method === "DELETE") {
        res.setHeader("Set-Cookie", cookies("", "", 0)); // first, so this device is signed out even if storage fails
        const who = await verifyPerson(req, fetchImpl);
        if (who && who.session) await redis(["DEL", who.session], fetchImpl);
        return send(204);
      }
      const who = await verifyPerson(req, fetchImpl);
      if (!who) return send(401, { error: "sign in required" });
      if (req.method === "POST") {
        if (who.session) return send(400, { error: "already in a session" });
        const id = rand();
        await redis(["SET", sessionKey(id), JSON.stringify({ sub: who.sub, owner: isOwner(who, env) }), "EX", AGE], fetchImpl);
        res.setHeader("Set-Cookie", cookies(id, profile(who), AGE)); return send(204);
      }
      if (!who.session) return send(400, { error: "no session" });
      let me; try { me = await readBody(req, 4000); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      await redis(["EXPIRE", who.session, AGE], fetchImpl);
      res.setHeader("Set-Cookie", cookies(who.id, profile(me || {}), AGE)); return send(204);
    } catch (e) { return send(e.status || 500, { error: e.status ? e.message : "server error" }); }
  };
}
export default makeHandler();
