// Sends the WhatsApp reminder, morning and evening. Vercel Schedules calls it ("schedules" in vercel.json, Cairo time); on the
// Hobby plan a run can start up to 15 minutes late. The function is private: it has no address.
import { make } from "./five-day-plan-whatsapp.js";
export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  if (req.headers["ce-type"] !== "com.vercel.schedule.v1beta") { res.statusCode = 400; return res.end(); }
  try { console.log("whatsapp", JSON.stringify(await make().remind())); res.statusCode = 200; } catch (e) { console.error("whatsapp reminder failed:", e.message); res.statusCode = 500; }
  res.end();
}
