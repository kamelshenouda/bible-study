// Sends the daily reminders. Vercel Schedules calls it every 15 minutes ("schedules" in vercel.json); on the Hobby plan a run
// can start up to 15 minutes late, so a reminder comes a little after its time. The function is private: it has no address.
import { redis } from "./_sync.js";
import { DEVICES, siteKey, sendPush, localTime, minutes, reminder } from "./_push.js";
const LATE = 180; // after a longer breakdown, better no reminder than a stale one

export async function run(fetchImpl = fetch, now = new Date()) {
  const flat = await redis(["HGETALL", DEVICES], fetchImpl) || [], all = Array.isArray(flat) ? flat.reduce((a, v, i) => i % 2 ? a : [...a, [v, flat[i + 1]]], []) : Object.entries(flat);
  const key = all.length ? await siteKey(fetchImpl) : null, plans = new Map(), out = { devices: all.length, sent: 0, gone: 0, failed: 0 };
  const plan = sub => { if (!plans.has(sub)) plans.set(sub, redis(["GET", "five-day-plan:" + sub], fetchImpl).then(JSON.parse)); return plans.get(sub); };
  async function one([field, raw]) {
    let claim = "";
    try {
      const r = JSON.parse(raw), t = localTime(now, r.tz), late = t.min - minutes(r.at);
      if (late < 0 || late > LATE || r.skip === t.iso) return;
      const mark = `five-day-plan-push-sent:${field}:${t.iso}`; // once a day, also when a run is delivered twice
      if (await redis(["SET", mark, "1", "NX", "EX", 172800], fetchImpl) !== "OK") return; claim = mark;
      const msg = reminder(await plan(r.sub), t.iso, r.lang); if (!msg) return;
      const st = await sendPush(r.d, msg, key, fetchImpl);
      if (st === 404 || st === 410) { await redis(["HDEL", DEVICES, field], fetchImpl); out.gone++; }
      else if (st >= 200 && st < 300) out.sent++;
      else throw new Error("push status " + st);
    } catch (e) { out.failed++; console.error("reminder failed:", e.message); if (claim) await redis(["DEL", claim], fetchImpl).catch(() => {}); } // the next run tries again
  }
  for (let i = 0; i < all.length; i += 20) await Promise.all(all.slice(i, i + 20).map(one));
  return out;
}
export default async function handler(req, res) {
  if (req.headers["ce-type"] !== "com.vercel.schedule.v1beta") { res.statusCode = 400; return res.end(); }
  const out = await run(); console.log("reminders", JSON.stringify(out)); res.statusCode = 200; res.end();
}
