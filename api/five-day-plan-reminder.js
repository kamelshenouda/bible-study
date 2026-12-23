// WhatsApp reminders for the Five-Day plan, sent through a self-hosted OpenWA gateway (see books/five-day-plan/NOTES.md).
//   GET   Vercel Schedules, morning and evening (Bearer CRON_SECRET) → sends today's reminder if one is due
//   POST  OpenWA's message.received webhook (HMAC signed)            → a "done" reply ticks the day last reminded about
// Off until every setting below is present. It only ever writes to, and listens to, REMINDER_PHONE.
import { createHmac, timingSafeEqual } from "node:crypto";
import F from "../books/five-day-plan/src/fiveday.cjs";
import { redis } from "./_sync.js";
import { cairo, reminder, isDone, text } from "./_reminder.js";

const NEEDED = ["OPENWA_URL", "OPENWA_API_KEY", "OPENWA_SESSION_ID", "OPENWA_WEBHOOK_SECRET", "REMINDER_PHONE", "REMINDER_EMAIL", "CRON_SECRET"];
const LAST = "five-day-plan-reminder:last", SUB = "five-day-plan-reminder:sub";
const same = (a, b) => { const x = Buffer.from(a || ""), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const json = (status, obj) => Response.json(obj, { status, headers: { "Cache-Control": "no-store" } });

export function makeHandler(fetchImpl = fetch, now = () => new Date(), pause = ms => new Promise(r => setTimeout(r, ms))) {
  const db = (...cmd) => redis(cmd, fetchImpl);
  const gateway = (path, opts = {}) => fetchImpl(`${process.env.OPENWA_URL.replace(/\/+$/, "")}/api/sessions/${encodeURIComponent(process.env.OPENWA_SESSION_ID)}${path}`, {
    ...opts, headers: { "X-API-Key": process.env.OPENWA_API_KEY, ...(opts.body ? { "Content-Type": "application/json" } : {}) }, signal: AbortSignal.timeout(20000),
  });
  // A free host may be asleep or restarting: the first request wakes it, then WhatsApp needs a moment to reconnect.
  // Only this check is repeated, never the send itself, so a message can't go out twice.
  async function ready() {
    for (let i = 0, last = "no answer"; ; i++) {
      try { const r = await gateway(""); last = r.ok ? (await r.json()).status : "HTTP " + r.status; } catch (e) { last = e.message; }
      if (last === "ready") return;
      if (i >= 11) throw new Error("WhatsApp gateway not ready: " + last);
      await pause(5000);
    }
  }
  async function send(body) {
    await ready();
    const r = await gateway("/messages/send-text", { method: "POST", body: JSON.stringify({ chatId: process.env.REMINDER_PHONE + "@c.us", text: body, linkPreview: false }) });
    if (!r.ok) throw new Error("WhatsApp gateway answered " + r.status);
  }
  // The plan's own Redis key, learnt when REMINDER_EMAIL syncs the plan (api/five-day-plan.js).
  async function plan() {
    const sub = await db("GET", SUB);
    if (!sub) return {};
    const key = "five-day-plan:" + sub, raw = await db("GET", key);
    return { key, state: raw ? F.cleanState(JSON.parse(raw)) : null };
  }

  async function remind(req) {
    if (!same(req.headers.get("authorization"), "Bearer " + process.env.CRON_SECRET)) return json(401, { error: "not allowed" });
    const { iso, slot } = cairo(now()), { state } = await plan();
    if (!state) return json(200, { sent: false, why: "no synced plan yet" });
    const m = reminder(state, iso, slot, process.env.REMINDER_LANG, process.env.REMINDER_NAME);
    if (!m) return json(200, { sent: false, why: "nothing due" });
    // A schedule can fire twice: only the first run of a slot sends.
    const once = `five-day-plan-reminder:sent:${iso}:${slot}`;
    if (!(await db("SET", once, "1", "NX", "EX", "172800"))) return json(200, { sent: false, why: "already sent" });
    try { await send(m.text); } catch (e) { await db("DEL", once); throw e; }
    await db("SET", LAST, String(m.idx), "EX", "259200");
    return json(200, { sent: true, slot, day: m.idx + 1 });
  }

  async function reply(req) {
    const raw = await req.text();
    const sig = "sha256=" + createHmac("sha256", process.env.OPENWA_WEBHOOK_SECRET).update(raw).digest("hex");
    if (!same(req.headers.get("x-openwa-signature"), sig)) return json(401, { error: "not allowed" });
    let b; try { b = JSON.parse(raw); } catch (e) { return json(400, { error: "bad body" }); }
    const d = (b && b.data) || {}, t = now().getTime();
    // WhatsApp may name the sender by a privacy id (…@lid); OpenWA then adds the number as senderPhone.
    const from = /@lid$/.test(d.from || "") ? String(d.senderPhone || "") : String(d.from || "").split("@")[0];
    const fresh = Math.abs(t - Date.parse(b && b.timestamp)) < 3600000;
    if (b.event !== "message.received" || b.sessionId !== process.env.OPENWA_SESSION_ID || d.fromMe || d.isGroup || from !== process.env.REMINDER_PHONE || !fresh || !isDone(d.body)) return json(200, { ticked: false });
    const last = await db("GET", LAST), { key, state } = await plan();
    if (last === null || last === undefined || !state) return json(200, { ticked: false });
    const i = Number(last), day = state.days[i] || {}, tx = text(process.env.REMINDER_LANG), was = !!day.done;
    if (!was) {
      state.days[i] = { ...day, done: true, note: day.note || "", t };
      await db("SET", key, JSON.stringify(F.cleanState(state)));
    }
    // The day is ticked either way; a failed confirmation must not make OpenWA deliver the reply again.
    try { await send((was ? tx.again : tx.done)(i + 1)); } catch (e) { console.error(e.message); }
    return json(200, { ticked: !was, day: i + 1 });
  }

  return async function handler(req) {
    if (NEEDED.some(k => !process.env[k])) return json(200, { sent: false, why: "reminders are not set up" });
    try {
      if (req.method === "GET") return await remind(req);
      if (req.method === "POST") return await reply(req);
      return json(405, { error: "method not allowed" });
    } catch (e) { console.error(e.message); return json(502, { error: "reminder failed" }); }
  };
}
export const GET = makeHandler();
export const POST = GET;
