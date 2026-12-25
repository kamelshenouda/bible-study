// My daily reminder on this device: GET the site's public key, PUT { device, at, tz, lang, hello } to turn it on or change it,
// DELETE { endpoint } to turn it off. api/five-day-plan-remind.js sends the reminders.
import { verifyPerson, redis, readBody } from "./_sync.js";
import { DEVICES, MAX_DEVICES, siteKey, cleanDevice, deviceField, sendPush, localTime, minutes, hello } from "./_push.js";

export function makeHandler(fetchImpl = fetch, clock = () => new Date()) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const send = (status, obj) => { res.statusCode = status; if (obj === undefined) return res.end(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    try {
      if (!["GET", "PUT", "DELETE"].includes(req.method)) { res.setHeader("Allow", "GET, PUT, DELETE"); return send(405, { error: "method not allowed" }); }
      const who = await verifyPerson(req, fetchImpl); if (!who) return send(401, { error: "sign in required" });
      if (req.method === "GET") return send(200, { key: (await siteKey(fetchImpl)).pub });
      let b; try { b = await readBody(req, 5000); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
      if (req.method === "DELETE") { if (typeof (b && b.endpoint) !== "string") return send(400, { error: "bad body" }); await redis(["HDEL", DEVICES, deviceField(who.sub, b.endpoint)], fetchImpl); return send(204); }
      const d = cleanDevice(b && b.device), at = b && b.at, lang = b && b.lang === "ar" ? "ar" : "en"; let now;
      try { now = localTime(clock(), String(b.tz)); } catch (e) { return send(400, { error: "bad time zone" }); }
      if (!d || minutes(at) < 0) return send(400, { error: "bad reminder" });
      const field = deviceField(who.sub, d.endpoint), mine = (await redis(["HKEYS", DEVICES], fetchImpl) || []).filter(k => k.startsWith(who.sub + ":"));
      if (!mine.includes(field) && mine.length >= MAX_DEVICES) return send(409, { error: "too many devices" });
      if (b.hello) { const st = await sendPush(d, hello(lang, at), await siteKey(fetchImpl), fetchImpl); if (st < 200 || st > 299) { console.error("push refused", st); return send(502, { error: "push refused" }); } }
      // A time that has already passed today starts tomorrow.
      await redis(["HSET", DEVICES, field, JSON.stringify({ sub: who.sub, d, at, tz: String(b.tz), lang, ...(minutes(at) <= now.min ? { skip: now.iso } : {}) })], fetchImpl);
      return send(204);
    } catch (e) { return send(e.status || 500, { error: e.status ? e.message : "server error" }); }
  };
}
export default makeHandler();
