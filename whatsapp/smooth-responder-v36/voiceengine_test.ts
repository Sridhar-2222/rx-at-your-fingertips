import { assert, assertEquals } from "jsr:@std/assert@1";
import { usageOf, VoiceGuard, audioOk, canSpeak, finalSay, looksSensitive, voiceCommand, MAX_AUDIO_BYTES } from "./voiceengine.ts";
import { voicePrompt } from "./handler.ts";

const tone = Deno.readFileSync(new URL("./fixtures/voice/synthetic-tone.ogg", import.meta.url));

Deno.test("#576 audio: a real synthetic ogg/opus note passes; wrong type, empty and oversize are refused", () => {
  assertEquals(new TextDecoder().decode(tone.subarray(0, 4)), "OggS");
  assertEquals(audioOk("audio/ogg; codecs=opus", tone.length), { ok: true, mime: "audio/ogg" });
  assertEquals(audioOk(undefined, tone.length), { ok: true, mime: "audio/ogg" });
  assertEquals(audioOk("video/mp4", 1000), { ok: false, why: "mime" });
  assertEquals(audioOk("application/pdf", 1000), { ok: false, why: "mime" });
  assertEquals(audioOk("audio/ogg", 0), { ok: false, why: "empty" });
  assertEquals(audioOk("audio/ogg", MAX_AUDIO_BYTES + 1), { ok: false, why: "size" });
});

Deno.test("#576 guard: duplicate media id, hourly, daily and global caps", () => {
  const g = new VoiceGuard({ perHour: 2, perDay: 3, globalPerDay: 4, dedupeMs: 3600_000 });
  const t = Date.parse("2026-12-03T10:00:00Z");
  assertEquals(g.check("9190", "m1", t), { ok: true });
  assertEquals(g.check("9190", "m1", t + 1000), { ok: false, why: "duplicate" });
  assertEquals(g.check("9190", "m2", t + 2000), { ok: true });
  assertEquals(g.check("9190", "m3", t + 3000), { ok: false, why: "rate_hour" });
  assertEquals(g.check("9190", "m4", t + 3_606_000), { ok: true });
  assertEquals(g.check("9190", "m5", t + 3_607_000), { ok: false, why: "rate_day" });
  assertEquals(g.check("9191", "m6", t + 4_000_000), { ok: true });
  assertEquals(g.check("9192", "m7", t + 4_001_000), { ok: false, why: "global_cap" });
});

Deno.test("#576 sensitive speech never reaches the bot", () => {
  for (const s of ["my OTP is 482913", "నా పాస్‌వర్డ్ abc", "ఆధార్ నంబర్ 1234 5678 9012", "card number 4111 1111 1111 1111", "मेरा पासवर्ड", "9876543210123"]) assert(looksSensitive(s), s);
  for (const s of ["బస్ స్టాండ్ ఆటో", "రెండు", "Kamareddy", "call me at 9 pm"]) assert(!looksSensitive(s), s);
  assertEquals(finalSay("my OTP is 4829", "4829"), { say: "", blocked: "sensitive" });
});

const CASES: [string, string][] = [
  ["సనాతన AI", "SANATANA"], ["సనాతన్", "SANATANA"], ["గుడి", "SANATANA"], ["temple", "SANATANA"], ["मंदिर", "SANATANA"],
  ["ఉద్యోగం కావాలి", "JOBS"], ["ఉద్యోగం కావలె", "JOBS"], ["పని కావాలి", "JOBS"], ["job seeker", "JOBS"], ["नौकरी चाहिए", "JOBS"],
  ["పని ఇస్తాను", "POST JOB"], ["యజమాని", "POST JOB"], ["employer", "POST JOB"], ["काम देना है", "POST JOB"],
  ["సర్కిల్స్", "CIRCLES"], ["యువత", "CIRCLES"], ["youth circle", "CIRCLES"], ["सर्कल", "CIRCLES"],
  ["పూజారి", "PUJARI"], ["పంతులు", "PUJARI"], ["pujari", "PUJARI"], ["पुजारी", "PUJARI"],
  ["మెనూ", "0"], ["వెనక్కి", "0"], ["go back", "0"], ["hello", "0"], ["होम", "0"], ["హాయ్", "0"],
  ["ఇంగ్లీష్", "ENGLISH"], ["తెలుగు", "TELUGU"],
];
Deno.test("#576 role switching and navigation: Telugu, Telangana forms, Hindi, English (synthetic transcripts)", () => {
  for (const [heard, want] of CASES) assertEquals(voiceCommand(heard), want, heard);
});

Deno.test("#576 ordinary speech is not hijacked as a command", () => {
  for (const s of ["నేను కింద ఉన్నాను", "బస్ స్టాండ్ కి ఆటో కావాలి", "రెండు", "I am near the temple gate waiting for you please come fast now", "my name is Ravi", ""]) assertEquals(voiceCommand(s), null, s);
});

Deno.test("#576 finalSay: a spoken command beats the model's guess; plain text passes through", () => {
  assertEquals(finalSay("ఉద్యోగం కావాలి", "order medicine"), { say: "JOBS" });
  assertEquals(finalSay("రెండు", "2"), { say: "2" });
  assertEquals(finalSay("నేను కింద ఉన్నాను", "నేను కింద ఉన్నాను"), { say: "నేను కింద ఉన్నాను" });
});

Deno.test("#576 voice replies: only fixed non-personal prompts may be spoken; text always goes too", () => {
  assert(canSpeak("మీ పాత్ర ఎంచుకోండి"));
  assert(!canSpeak("మీ నంబర్ 9876543210"));
  assert(!canSpeak("Pay ₹500 now"));
  assert(!canSpeak("Open https://rx-fingertip.lovable.app/x"));
  assert(!canSpeak("your OTP is shown"));
  assert(!canSpeak("x".repeat(301)));
});

Deno.test("#576 prompt asks the model for role words and refuses secrets", () => {
  const p = voicePrompt(Date.UTC(2026, 11, 3, 12));
  assert(p.includes("SANATANA") && p.includes("POST JOB") && p.includes("CIRCLES") && p.includes("PUJARI"));
  assert(/OTP, password/.test(p));
});

Deno.test("#579 instrumentation: token usage is read safely from a speech-service reply", () => {
  assertEquals(usageOf({ usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 30, thoughtsTokenCount: 200, totalTokenCount: 350 } }), { prompt: 120, out: 30, thoughts: 200, total: 350 });
  assertEquals(usageOf({ usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 2 } }), { prompt: 5, out: 2, thoughts: 0, total: 7 });
  assertEquals(usageOf({}), { prompt: 0, out: 0, thoughts: 0, total: 0 });
  assertEquals(usageOf(null), { prompt: 0, out: 0, thoughts: 0, total: 0 });
  assertEquals(usageOf({ usageMetadata: { promptTokenCount: "x" } }).prompt, 0);
});
