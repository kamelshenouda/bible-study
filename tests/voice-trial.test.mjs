// node --test tests/voice-trial.test.mjs — spoken-reflection trial API, with a fake AI Gateway.
import test from "node:test";
import assert from "node:assert/strict";
import { makeHandler } from "../api/voice-trial.js";
import { addedWords } from "../api/_voice.js";

const run = async (h, body, over = {}) => { const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { this.body = JSON.parse(s); } };
  await h({ method: "POST", headers: { "x-vercel-oidc-token": "tok" }, body, ...over }, res); return res; };
const json = (o, status = 200) => ({ ok: status < 400, status, json: async () => o });
const PREVIEW = { VERCEL_ENV: "preview" };
const never = () => { throw new Error("must not call the gateway"); };

test("only runs on previews, with a token, for a POST with valid input", async () => {
  for (const env of [{}, { VERCEL_ENV: "production" }, { VERCEL_ENV: "development" }]) assert.equal((await run(makeHandler(never, env), { audio: "AAAA" })).statusCode, 404);
  const h = makeHandler(never, PREVIEW);
  assert.equal((await run(h, null, { method: "GET" })).statusCode, 405);
  assert.equal((await run(h, { audio: "AAAA" }, { headers: {} })).statusCode, 503);
  for (const b of [null, {}, { audio: "" }, { audio: "not base64!" }, { transcript: "  " }, { transcript: "x".repeat(40001) }]) assert.equal((await run(h, b)).statusCode, 400);
  assert.equal((await run(h, { audio: "A".repeat(4000001) })).statusCode, 413);
});

test("both steps ask for zero retention and no training", async () => {
  const calls = [];
  const h = makeHandler(async (url, o) => { calls.push([url, o.headers, JSON.parse(o.body)]);
    return json(url.includes("transcription") ? { text: " um God is faithful ", durationInSeconds: 3 } : { choices: [{ finish_reason: "stop", message: { content: "God is faithful." } }] }); }, PREVIEW);
  assert.deepEqual((await run(h, { audio: "AAAA" })).body, { transcript: "um God is faithful", seconds: 3 });
  assert.deepEqual((await run(h, { transcript: "um God is faithful" })).body, { text: "God is faithful.", added: [] });
  assert.equal(calls.length, 2);
  for (const [, headers, b] of calls) { assert.equal(headers.Authorization, "Bearer tok"); assert.deepEqual(b.providerOptions.gateway, { zeroDataRetention: true, disallowPromptTraining: true }); }
  assert.ok(calls[0][2].providerOptions.azure.phraseList.phrases.includes("Genesis") && calls[0][2].providerOptions.azure.phraseList.phrases.includes("التكوين"));
});

test("silence, missing credit and cut-off answers are errors, never half a reflection", async () => {
  assert.equal((await run(makeHandler(async () => json({ text: "" }), PREVIEW), { audio: "AAAA" })).statusCode, 422);
  const r = await run(makeHandler(async () => json({ error: "ZDR requires a paid account" }, 403), PREVIEW), { audio: "AAAA" });
  assert.equal(r.statusCode, 402); assert.match(r.body.error, /paid/);
  assert.equal((await run(makeHandler(async () => json({ choices: [{ finish_reason: "length", message: { content: "God is" } }] }), PREVIEW), { transcript: "God is faithful" })).statusCode, 502);
});

test("addedWords finds what wasn't said, and ignores Arabic spelling variants", () => {
  assert.deepEqual(addedWords("Um, I I think God is patient", "I think God is patient and kind."), ["and", "kind"]);
  assert.deepEqual(addedWords("احنا شفنا ان ربنا امين في الرحله على طول", "إحنا شفنا إن ربنا أمين في الرحلة علي طول."), []);
  assert.deepEqual(addedWords("ربنا كان معاه", "ربنا كان معاه في السجن"), ["في", "السجن"]);
});
