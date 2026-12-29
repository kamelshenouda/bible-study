// Web push for the daily reminder, with Node's own crypto: the site's key pair, the encryption phones ask for (RFC 8291),
// and what a reminder says. The key pair is made once and kept in Redis, so there is nothing to set up.
import { createECDH, createHash, createCipheriv, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from "node:crypto";
import F from "../books/five-day-plan/src/fiveday.cjs";
import { redis } from "./_sync.js";

export const DEVICES = "five-day-plan-push", KEYS = "five-day-plan-push-key", MAX_DEVICES = 8;
const b64 = b => Buffer.from(b).toString("base64url"), un = s => Buffer.from(s, "base64url");

export async function siteKey(fetchImpl) {
  let raw = await redis(["GET", KEYS], fetchImpl);
  if (!raw) { await redis(["SET", KEYS, JSON.stringify(generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ format: "jwk" })), "NX"], fetchImpl); raw = await redis(["GET", KEYS], fetchImpl); }
  const jwk = JSON.parse(raw); return { jwk, pub: b64(Buffer.concat([Buffer.from([4]), un(jwk.x), un(jwk.y)])) };
}

export function encrypt(text, p256dh, auth, salt = randomBytes(16), secret) {
  const me = createECDH("prime256v1"); if (secret) me.setPrivateKey(secret); else me.generateKeys();
  const them = un(p256dh), mine = me.getPublicKey(), hk = (key, s, info, n) => Buffer.from(hkdfSync("sha256", key, s, info, n));
  const ikm = hk(me.computeSecret(them), un(auth), Buffer.concat([Buffer.from("WebPush: info\0"), them, mine]), 32);
  const c = createCipheriv("aes-128-gcm", hk(ikm, salt, "Content-Encoding: aes128gcm\0", 16), hk(ikm, salt, "Content-Encoding: nonce\0", 12));
  const body = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]), size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([mine.length]), mine, body]);
}

// Only the phone makers' own push services: the address comes from the browser, and this server will call it.
const HOSTS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*(push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com))$/;
export function cleanDevice(s) {
  try {
    const u = new URL(s.endpoint), { p256dh, auth } = s.keys;
    if (u.protocol !== "https:" || u.port || u.username || !HOSTS.test(u.hostname) || s.endpoint.length > 1000) return null;
    return un(p256dh).length === 65 && un(p256dh)[0] === 4 && un(auth).length === 16 ? { endpoint: u.href, p256dh, auth } : null;
  } catch (e) { return null; }
}
export const deviceField = (sub, endpoint) => sub + ":" + createHash("sha256").update(endpoint).digest("hex").slice(0, 32);

// → the push service's status: 2xx sent, 404 or 410 the phone no longer wants it.
export async function sendPush(d, msg, key, fetchImpl, now = Date.now()) {
  const part = o => b64(JSON.stringify(o)), claim = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(d.endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: "https://bible.kamelnabil.com" });
  const jwt = claim + "." + b64(sign("sha256", Buffer.from(claim), { key: createPrivateKey({ key: key.jwk, format: "jwk" }), dsaEncoding: "ieee-p1363" }));
  const r = await fetchImpl(d.endpoint, { method: "POST", redirect: "error", signal: AbortSignal.timeout(10000), headers: { Authorization: `vapid t=${jwt}, k=${key.pub}`, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "14400", Urgency: "high" }, body: encrypt(JSON.stringify(msg), d.p256dh, d.auth) });
  return r.status;
}

// The reader's own date and minute of the day, wherever the server is.
export function localTime(now, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map(x => [x.type, x.value]));
  return { iso: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
export const minutes = at => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(at || ""); return m ? +m[1] * 60 + +m[2] : -1; };

const T = {
  en: { day: n => `Day ${n} of 260`, and: " and ", free: "A free day to catch up", at: n => `Day ${n}: `, on: "My reminder is on", every: at => `Every day, around ${at}` },
  ar: { day: n => `اليوم ${n} من 260`, and: " و", free: "النهارده فاضي، فرصة أعوّض", at: n => `اليوم ${n}: `, on: "التذكير اتفعّل", every: at => `كل يوم، حوالي الساعة ${at}` },
};
export const hello = (lang, at) => ({ lang, title: T[lang].on, body: T[lang].every(at) });
// What is left to read today; on Friday and Saturday the first missed day; null when there is nothing to say.
export function reminder(state, iso, lang) {
  const s = F.cleanState(state); if (!s || !s.on) return null;
  const p = F.position(s.start, F.fromIso(iso), s.lag), x = T[lang], day = i => s.days[i] || {};
  const left = i => ["o", "n"].filter(l => !day(i)[l]).map(l => { const all = F.dayCh(i, l, s), read = F.readCh(day(i), l, all); return F.passage(all.filter(c => !read.includes(c)), l === "o" ? F.OT : F.NT, lang); }).join(x.and);
  if (p.kind === "read") return day(p.idx).done ? null : { lang, title: x.day(p.idx + 1), body: left(p.idx) };
  if (p.kind !== "rest") return null;
  for (let i = 0; i < p.idx; i++) if (!day(i).done) return { lang, title: x.free, body: x.at(i + 1) + left(i) };
  return null;
}
