// Claude, for one thing only: Arabic handwriting, which the free reader misreads (Kamel, 29 Dec 2026: "Keep the free one but
// only use Claude for the Arabic handwritten"). It is paid by the page from Kamel's own Claude account, so the site's free
// AI credit stays as it is. Without ANTHROPIC_API_KEY in Vercel, every page is read by the free one.
import Anthropic from "@anthropic-ai/sdk";
export const CLAUDE_MODEL = "claude-opus-5-6";
const PAGE = { type: "object", additionalProperties: false, required: ["lines", "unsure"], properties: {
  lines: { type: "array", items: { type: "string" } },
  unsure: { type: "array", items: { type: "object", additionalProperties: false, required: ["word", "maybe"], properties: { word: { type: "string" }, maybe: { type: "string" } } } } } };

// → { lines, unsure }. `photo` is a data URL. Throws when there is no whole answer, and the free reading is used then.
export async function claudeReads(rules, photo, key, fetchImpl) {
  const client = new Anthropic({ apiKey: key, fetch: fetchImpl, timeout: 110000, maxRetries: 1 });
  const [, media_type, data] = /^data:(image\/\w+);base64,(.+)$/.exec(photo);
  const r = await client.beta.messages.create({
    model: CLAUDE_MODEL, max_tokens: 16000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: PAGE } }, system: rules,
    messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type, data } }, { type: "text", text: "Copy every word on this page." }] }],
  });
  if (r.stop_reason !== "end_turn") throw new Error("Claude stopped: " + r.stop_reason);
  return JSON.parse(r.content.filter(b => b.type === "text").at(-1).text);
}
