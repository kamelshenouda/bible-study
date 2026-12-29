// The daily Google Drive backup, for everyone who turned it on, also when the app was not opened. Vercel Schedules calls it
// once a night ("schedules" in vercel.json). The function is private: it has no address.
import { redis } from "./_sync.js";
import { USERS, ready, sync } from "./_drive.js";
export const config = { maxDuration: 300 };

export async function run(fetchImpl = fetch, now = Date.now()) {
  const subs = ready() ? await redis(["SMEMBERS", USERS], fetchImpl) || [] : [], out = { people: subs.length, done: 0, failed: 0 }, began = Date.now();
  for (const sub of subs) { const left = 270000 - (Date.now() - began); if (left < 10000) break; try { const r = await sync(sub, fetchImpl, { now, limit: Math.min(240000, left - 5000) }); r.err ? out.failed++ : out.done++; } catch (e) { out.failed++; console.error("drive backup failed:", e.message); } }
  return out;
}
export default async function handler(req, res) {
  if (req.headers["ce-type"] !== "com.vercel.schedule.v1beta") { res.statusCode = 400; return res.end(); }
  const out = await run(); console.log("drive backup", JSON.stringify(out)); res.statusCode = 200; res.end();
}
