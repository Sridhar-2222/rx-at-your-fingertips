import { assert, assertEquals } from "jsr:@std/assert@1";
import { readVoiceReply } from "./handler.ts";

const reply = (text: string | null, finish = "STOP", thoughts?: number, extraParts: unknown[] = []) => ({
  candidates: [{ finishReason: finish, content: { parts: [...extraParts, ...(text === null ? [] : [{ text }])] } }],
  ...(thoughts !== undefined ? { usageMetadata: { thoughtsTokenCount: thoughts } } : {}),
});

Deno.test("v56-voice: plain JSON reply is read", () => {
  const r = readVoiceReply(reply('{"heard":"బస్ స్టాండ్ కి ఆటో","say":"బస్ స్టాండ్ ఆటో"}'));
  assert(r.ok);
  assertEquals(r.o.say, "బస్ స్టాండ్ ఆటో");
});

Deno.test("v56-voice: code fences or words around the JSON no longer break it", () => {
  const a = readVoiceReply(reply('```json\n{"heard":"రెండు","say":"2"}\n```'));
  assert(a.ok); assertEquals(a.o.say, "2");
  const b = readVoiceReply(reply('Here it is: {"heard":"hi","say":"0"} done'));
  assert(b.ok); assertEquals(b.o.say, "0");
});

Deno.test("v56-voice: thought parts are skipped, only the answer is read", () => {
  const r = readVoiceReply(reply('{"heard":"x","say":"SEVA"}', "STOP", 300, [{ thought: true, text: "thinking {not json" }]));
  assert(r.ok); assertEquals(r.o.say, "SEVA");
});

Deno.test("v56-voice: a reply cut at the token limit says 'cut' with the thinking count", () => {
  const empty = readVoiceReply(reply(null, "MAX_TOKENS", 398));
  assertEquals(empty, { ok: false, why: "cut", finish: "MAX_TOKENS", thoughts: 398 });
  const half = readVoiceReply(reply('{"heard":"బస్ స్టాండ', "MAX_TOKENS", 350));
  assertEquals(half, { ok: false, why: "cut", finish: "MAX_TOKENS", thoughts: 350 });
});

Deno.test("v56-voice: blocked, empty and non-JSON replies give their own reason", () => {
  assertEquals(readVoiceReply({ promptFeedback: { blockReason: "OTHER" } }), { ok: false, why: "blocked" });
  assertEquals(readVoiceReply({}), { ok: false, why: "empty" });
  assertEquals(readVoiceReply(reply(null, "SAFETY")), { ok: false, why: "blocked", finish: "SAFETY" });
  assertEquals(readVoiceReply(reply("I could not hear anything")), { ok: false, why: "not_json", finish: "STOP" });
  assertEquals(readVoiceReply(reply('["a"]')), { ok: false, why: "not_json", finish: "STOP" });
});
