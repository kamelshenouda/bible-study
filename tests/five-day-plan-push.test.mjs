// The daily reminder: encryption, who may turn it on, and what is sent when. Google, Redis and the push service are faked.
import test from "node:test"; import assert from "node:assert/strict"; import { createDecipheriv, createECDH, hkdfSync, createPublicKey, verify } from "node:crypto";
import { encrypt, reminder, cleanDevice, siteKey, DEVICES } from "../api/_push.js";
import { makeHandler } from "../api/five-day-plan-push.js"; import remind, { run } from "../api/five-day-plan-remind.js";
process.env.PUBLIC_GOOGLE_CLIENT_ID = "ours.apps.googleusercontent.com"; process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";
const un = s => Buffer.from(s, "base64url"), phone = createECDH("prime256v1"); phone.generateKeys(); const auth = Buffer.alloc(16, 7);
const device = (n = "a") => ({ endpoint: "https://web.push.apple.com/" + n, keys: { p256dh: phone.getPublicKey("base64url"), auth: auth.toString("base64url") } });
function open(buf) { // what a phone does with a push (RFC 8291)
  const salt = buf.subarray(0, 16), len = buf[20], site = buf.subarray(21, 21 + len), data = buf.subarray(21 + len), hk = (k, s, i, n) => Buffer.from(hkdfSync("sha256", k, s, i, n));
  const ikm = hk(phone.computeSecret(site), auth, Buffer.concat([Buffer.from("WebPush: info\0"), phone.getPublicKey(), site]), 32), d = createDecipheriv("aes-128-gcm", hk(ikm, salt, "Content-Encoding: aes128gcm\0", 16), hk(ikm, salt, "Content-Encoding: nonce\0", 12));
  d.setAuthTag(data.subarray(-16)); const out = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]); assert.equal(out.at(-1), 2); return JSON.parse(out.subarray(0, -1));
}
function world() {
  const db = new Map(), hash = new Map(), pushes = []; let status = 201;
  const f = async (url, o = {}) => {
    if (url.includes("tokeninfo")) { const who = decodeURIComponent(url.split("id_token=")[1]); return { ok: who !== "nobody", json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: who, exp: Date.now() / 1000 + 99 }) }; }
    if (url === "https://redis.test") { const [c, k, a, b, x] = JSON.parse(o.body); let r = null;
      if (c === "GET") r = db.get(k) ?? null; else if (c === "SET") r = [b, x].includes("NX") && db.has(k) ? null : (db.set(k, a), "OK"); else if (c === "DEL") r = Number(db.delete(k));
      else if (c === "HSET") { hash.set(a, b); r = 1; } else if (c === "HDEL") r = Number(hash.delete(a)); else if (c === "HKEYS") r = [...hash.keys()]; else if (c === "HGETALL") r = [...hash].flat(); else throw new Error(c); return { ok: true, json: async () => ({ result: r }) }; }
    pushes.push({ url, ...o }); return { status };
  };
  const at = { now: new Date("2026-12-27T04:00:00Z") }, h = makeHandler(f, () => at.now); // 6:00 in Cairo, a Sunday
  const call = async (method, who, body) => { const r = { setHeader() {}, end(s) { this.body = s ? JSON.parse(s) : undefined; } }; await h({ method, headers: who ? { authorization: "Bearer " + who } : {}, body }, r); return r; };
  return { db, hash, pushes, f, at, call, set status(v) { status = v; }, plan: (who, days, on = true) => db.set("five-day-plan:" + who, JSON.stringify({ start: "2026-12-20", nt: 1, ot: 1, on, st: 1, days })) };
}
const read = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { done: true, note: "", t: 1 }])), on = { at: "07:00", tz: "Africa/Cairo", lang: "en" };

test("the encryption matches the example in RFC 8291", () => {
  const out = encrypt("When I grow up, I want to be a watermelon", "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", "BTBZMqHH6r4Tts7J_aSIgg", un("DGv6ra1nlYgDCS1FRnbzlw"), un("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"));
  assert.equal(out.toString("base64url"), "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
});
test("only signed-in readers, real push addresses and real times", async () => {
  const w = world(); assert.equal((await w.call("PUT", null, {})).statusCode, 401); assert.equal((await w.call("PUT", "nobody", {})).statusCode, 401);
  for (const bad of [{ ...on, at: "25:00" }, { ...on, tz: "Mars/One" }, { ...on, device: null }]) assert.equal((await w.call("PUT", "kamel", { device: device(), ...bad })).statusCode, 400);
  for (const u of ["http://web.push.apple.com/x", "https://evil.example/x", "https://push.apple.com.evil.example/x", "https://169.254.169.254/", "https://web.push.apple.com:8443/x"]) assert.equal(cleanDevice({ ...device(), endpoint: u }), null);
  assert.equal(w.hash.size, 0);
  for (let i = 0; i < 8; i++) assert.equal((await w.call("PUT", "kamel", { device: device("d" + i), ...on })).statusCode, 204);
  assert.equal((await w.call("PUT", "kamel", { device: device("d9"), ...on })).statusCode, 409); assert.equal((await w.call("PUT", "kamel", { device: device("d1"), ...on })).statusCode, 204); assert.equal((await w.call("PUT", "sam", { device: device("d1"), ...on })).statusCode, 204);
});
test("turning it on says so at once, signed with the site's key; a refused push is not saved", async () => {
  const w = world(), { key } = (await w.call("GET", "kamel")).body; assert.equal((await w.call("GET", "sam")).body.key, key);
  assert.equal((await w.call("PUT", "kamel", { device: device(), ...on, lang: "ar", hello: true })).statusCode, 204); const p = w.pushes[0]; assert.deepEqual(open(p.body), { lang: "ar", title: "التذكير اتفعّل", body: "كل يوم، حوالي الساعة 07:00" });
  const [h, c, s] = /t=([^,]+), k=(.+)$/.exec(p.headers.Authorization)[1].split("."); const { jwk } = await siteKey(w.f);
  assert.ok(verify("sha256", Buffer.from(h + "." + c), { key: createPublicKey({ key: { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y }, format: "jwk" }), dsaEncoding: "ieee-p1363" }, un(s))); assert.equal(JSON.parse(un(c)).aud, "https://web.push.apple.com");
  w.status = 403; assert.equal((await w.call("PUT", "sam", { device: device("z"), ...on, hello: true })).statusCode, 502); assert.equal(w.hash.size, 1);
});
test("one reminder a day, at my time, with what is left to read", async () => {
  const w = world(); w.plan("kamel", read(5)); await w.call("PUT", "kamel", { device: device(), ...on });
  await run(w.f, new Date("2026-12-27T04:59:00Z")); assert.equal(w.pushes.length, 0);
  await run(w.f, new Date("2026-12-27T05:10:00Z")); assert.equal(w.pushes.length, 1); assert.deepEqual(open(w.pushes[0].body), { lang: "en", title: "Day 6 of 260", body: "Genesis 18–21 and Matthew 6" });
  await run(w.f, new Date("2026-12-27T05:10:00Z")); await run(w.f, new Date("2026-12-27T05:25:00Z")); assert.equal(w.pushes.length, 1);
  await run(w.f, new Date("2026-12-28T05:10:00Z")); assert.equal(w.pushes.length, 2); assert.equal(open(w.pushes[1].body).title, "Day 7 of 260");
  await run(w.f, new Date("2026-12-29T09:00:00Z")); assert.equal(w.pushes.length, 2, "hours late: nothing");
});
test("a time already past today starts tomorrow; a failed send is tried again; a phone that left is forgotten", async () => {
  const w = world(); w.plan("kamel", {}); w.at.now = new Date("2026-12-27T06:00:00Z"); await w.call("PUT", "kamel", { device: device(), ...on });
  await run(w.f, new Date("2026-12-27T06:15:00Z")); assert.equal(w.pushes.length, 0);
  w.status = 500; assert.equal((await run(w.f, new Date("2026-12-28T05:05:00Z"))).failed, 1); w.status = 201; assert.equal((await run(w.f, new Date("2026-12-28T05:20:00Z"))).sent, 1);
  w.status = 410; assert.equal((await run(w.f, new Date("2026-12-29T05:05:00Z"))).gone, 1); assert.equal(w.hash.size, 0);
});
test("what it says: only what is left, nothing when read, a free day offers the first missed one", () => {
  const s = (days, on = true) => ({ start: "2026-12-20", nt: 1, ot: 1, on, st: 1, days });
  assert.equal(reminder(s({ ...read(5), 5: { done: false, o: true, note: "", t: 1 } }), "2026-12-27", "ar").body.replace(/[\u2066-\u2069]/g, ""), "متى 6"); assert.equal(reminder(s(read(6)), "2026-12-27", "en"), null);
  assert.equal(reminder(s(read(5)), "2026-12-25", "en"), null); assert.deepEqual(reminder(s(read(3)), "2026-12-25", "en").title, "A free day to catch up"); assert.match(reminder(s(read(3)), "2026-12-25", "en").body, /^Day 4: Genesis /);
  assert.equal(reminder(s({}, false), "2026-12-27", "en"), null); assert.equal(reminder(null, "2026-12-27", "en"), null); assert.equal(reminder(s({}), "2026-12-01", "en"), null);
});
test("off means off, and only the scheduler can start a run", async () => {
  const w = world(); await w.call("PUT", "kamel", { device: device(), ...on }); await w.call("DELETE", "sam", { endpoint: device().endpoint }); assert.equal(w.hash.size, 1); await w.call("DELETE", "kamel", { endpoint: device().endpoint }); assert.equal(w.hash.size, 0);
  const r = { end() {} }; await remind({ headers: {} }, r); assert.equal(r.statusCode, 400);
});
