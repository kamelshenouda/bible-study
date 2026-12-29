// Five-Day Bible Plan photos: small JPEG/PNG/WebP data URLs attached to reflections, one Redis key each.
//   POST {data, mine}  → {id}     (signed in; at most MAX_PHOTOS per person; mine: a personal journal photo)
//   POST {move: [ids], mine} → 204  (an entry changed its kind: its photos go to the personal journal, or leave it)
//   GET ?id=…          → {data}
//   DELETE ?id=…       → 204      DELETE ?all=1 → 204 (start over; the personal journal's photos stay, or go too with &mine=1)
import { randomBytes } from "node:crypto";
import { verify, redis, readBody } from "./_sync.js";

const MAX_BYTES = 420000, MAX_PHOTOS = 400;
const DATA_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const ID_RE = /^[a-f0-9]{24}$/;

export function makeHandler(fetchImpl = fetch, rand = () => randomBytes(12)) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const send = (status, obj) => { res.statusCode = status; if (obj === undefined) return res.end(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    try {
      if (!["GET", "POST", "DELETE"].includes(req.method)) { res.setHeader("Allow", "GET, POST, DELETE"); return send(405, { error: "method not allowed" }); }
      const sub = await verify(req, fetchImpl);
      if (!sub) return send(401, { error: "sign in required" });
      const q = req.query || Object.fromEntries(new URL(req.url || "/", "http://x").searchParams);
      const set = "five-day-plan-photos:" + sub, mine = "five-day-plan-photos-mine:" + sub, key = id => "five-day-plan-photo:" + sub + ":" + id;
      if (req.method === "POST") {
        let body; try { body = await readBody(req, MAX_BYTES + 200); } catch (e) { return send(e.status || 400, { error: "bad body" }); }
        if (body && Array.isArray(body.move)) {
          const ids = body.move.slice(0, 20).filter(i => typeof i === "string" && ID_RE.test(i)), has = (await redis(["SMEMBERS", set], fetchImpl)) || [];
          for (const i of ids) if (has.includes(i)) await redis([body.mine === true ? "SADD" : "SREM", mine, i], fetchImpl);
          return send(204);
        }
        const data = body && body.data;
        if (typeof data !== "string" || data.length > MAX_BYTES || !DATA_RE.test(data)) return send(400, { error: "not a small photo" });
        if (Number(await redis(["SCARD", set], fetchImpl)) >= MAX_PHOTOS) return send(409, { error: "photo limit reached" });
        const id = [...rand()].map(b => b.toString(16).padStart(2, "0")).join("");
        await redis(["SET", key(id), data], fetchImpl);
        await redis(["SADD", set, id], fetchImpl);
        if (body.mine === true) await redis(["SADD", mine, id], fetchImpl);
        return send(200, { id });
      }
      if (req.method === "DELETE" && q.all === "1") {
        const own = q.mine === "1" ? [] : (await redis(["SMEMBERS", mine], fetchImpl)) || [], ids = ((await redis(["SMEMBERS", set], fetchImpl)) || []).filter(i => !own.includes(i));
        if (ids.length) { await redis(["DEL", ...ids.filter(i => ID_RE.test(i)).map(key)], fetchImpl); await redis(["SREM", set, ...ids], fetchImpl); }
        if (q.mine === "1") await redis(["DEL", mine], fetchImpl);
        return send(204);
      }
      const id = String(q.id || "");
      if (!ID_RE.test(id)) return send(400, { error: "bad id" });
      if (req.method === "GET") {
        const data = await redis(["GET", key(id)], fetchImpl);
        return data ? send(200, { data }) : send(404, { error: "not found" });
      }
      await redis(["DEL", key(id)], fetchImpl); await redis(["SREM", set, id], fetchImpl); await redis(["SREM", mine, id], fetchImpl);
      return send(204);
    } catch (e) {
      return send(e.status || 500, { error: e.status ? e.message : "server error" });
    }
  };
}
export default makeHandler();
