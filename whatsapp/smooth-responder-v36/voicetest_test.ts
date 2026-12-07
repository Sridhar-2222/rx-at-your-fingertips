import { assert, assertEquals } from "jsr:@std/assert@1";
import { VOICE_TEST, VOICE_TEST_SHA256, voiceTestOut, uploadVoiceTest } from "./voicetest.ts";

Deno.test("v105 VOICE TEST: words", () => {
  for (const w of ["VOICE TEST", "voice test", "voicetest", "Voice test.", "వాయిస్ టెస్ట్"]) assert(VOICE_TEST.test(w), w);
  for (const w of ["voice", "test", "voice test please", "my voice test"]) assert(!VOICE_TEST.test(w), w);
});

Deno.test("v105 VOICE TEST: replies", () => {
  const ok = voiceTestOut("te", "123abc");
  assertEquals(ok.length, 2); assertEquals(ok[1], { audio: { id: "123abc" } });
  const none = voiceTestOut("en", null);
  assertEquals(none.length, 1); assert(/Could not/.test(none[0]!.text!));
});

Deno.test("v105 VOICE TEST: the committed clip matches the pinned hash", async () => {
  const buf = await Deno.readFile(new URL("./media/voice-test.ogg", import.meta.url));
  const hex = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf))).map((x) => x.toString(16).padStart(2, "0")).join("");
  assertEquals(hex, VOICE_TEST_SHA256);
});

Deno.test("v105 VOICE TEST: upload checks the hash and returns Meta's id", async () => {
  const clip = await Deno.readFile(new URL("./media/voice-test.ogg", import.meta.url));
  const calls: string[] = [];
  const good = async (url: string) => { calls.push(url); return url.includes("graph.facebook.com") ? new Response(JSON.stringify({ id: "999888" })) : new Response(clip); };
  assertEquals(await uploadVoiceTest("tok", "1306304762575933", good as never), "999888");
  assertEquals(calls.length, 2);
  const tampered = async (url: string) => url.includes("graph") ? new Response(JSON.stringify({ id: "1" })) : new Response(new Uint8Array(5000));
  assertEquals(await uploadVoiceTest("tok", "1306304762575933", tampered as never), null);
  assertEquals(await uploadVoiceTest(undefined, "1306304762575933", good as never), null);
  assertEquals(await uploadVoiceTest("tok", "not-a-number", good as never), null);
  const down = async () => new Response("no", { status: 500 });
  assertEquals(await uploadVoiceTest("tok", "1306304762575933", down as never), null);
});
