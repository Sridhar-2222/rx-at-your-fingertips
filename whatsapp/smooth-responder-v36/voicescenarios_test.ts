import { assert, assertEquals } from "jsr:@std/assert@1";
import { voiceCommand, looksSensitive } from "./voiceengine.ts";
import { LANGS, detectLang, explicitSwitch, nextReplyLang, type LangCode } from "./languages.ts";

type Sc = { id: string; lang: string; kind: string; text: string; expect: Record<string, unknown> };
const text = Deno.readTextFileSync(new URL("./fixtures/voice/scenarios.jsonl", import.meta.url));
const scenarios: Sc[] = text.trim().split("\n").map((l) => JSON.parse(l));

function run(s: Sc): boolean {
  const e = s.expect;
  if ("command" in e) return voiceCommand(s.text) === e.command;
  if ("lang" in e) return detectLang(s.text).lang === e.lang;
  if ("mixed" in e) return detectLang(s.text).mixed === true;
  if ("switchTo" in e) return explicitSwitch(s.text) === e.switchTo;
  if ("registeredOnly" in e) { const c = e.registeredOnly as LangCode; return explicitSwitch(s.text) === c && !LANGS[c].ready; }
  if ("refused" in e) return looksSensitive(s.text);
  return false;
}

Deno.test("#576 library: at least 5000 unique scenarios across Telugu, Hindi, English and mixed", () => {
  assert(scenarios.length >= 5000, String(scenarios.length));
  assertEquals(new Set(scenarios.map((s) => s.lang + "|" + s.text.toLowerCase())).size, scenarios.length);
  const n = (l: string) => scenarios.filter((s) => s.lang === l).length;
  assert(n("te") >= 1000 && n("hi") >= 1000 && n("en") >= 1000 && n("mixed") >= 500);
  // Telugu and Hindi carry equal weight (within 25% of each other)
  assert(Math.abs(n("te") - n("hi")) / Math.max(n("te"), n("hi")) < 0.25, `${n("te")} vs ${n("hi")}`);
});

Deno.test("#576 library: every scenario routes, detects, switches or refuses as expected (per-language report)", () => {
  const bad: string[] = []; const tally: Record<string, [number, number]> = {};
  for (const s of scenarios) {
    const ok = run(s); const t = (tally[s.lang] ??= [0, 0]); t[1]++; if (ok) t[0]++; else bad.push(`${s.id} [${s.lang}/${s.kind}] ${JSON.stringify(s.text)} expect ${JSON.stringify(s.expect)}`);
  }
  console.log("voice scenario pass/total by language:", JSON.stringify(tally));
  assertEquals(bad.slice(0, 25), []);
});

Deno.test("#576 switching: explicit request wins, a clear change of language is followed, mixed or weak signals stay put", () => {
  assertEquals(nextReplyLang("te", "speak in English"), "en");
  assertEquals(nextReplyLang("te", "हिंदी में बोलिए"), "hi");
  assertEquals(nextReplyLang("en", "తెలుగులో చెప్పండి"), "te");
  assertEquals(nextReplyLang("te", "मुझे मदद चाहिए आज"), "hi");
  assertEquals(nextReplyLang("hi", "నాకు సహాయం కావాలి ఇవాళ"), "te");
  assertEquals(nextReplyLang("te", "temple కి వెళ్ళాలి"), "te");      // mixed: stay
  assertEquals(nextReplyLang("hi", "ok"), "hi");                       // too short: stay
  assertEquals(nextReplyLang("te", "தமிழில் பேசுங்கள்"), "te");        // registered but not ready: stay
});

Deno.test("#576 expandable: Tamil, Kannada, Marathi, Bengali are registered; adding a language is one registry entry", () => {
  for (const c of ["ta", "kn", "mr", "bn"] as LangCode[]) { assert(LANGS[c], c); assertEquals(LANGS[c].ready, false); }
  assertEquals(detectLang("தமிழ் பேசுங்கள்").lang, "ta");
  assertEquals(detectLang("ಕನ್ನಡ ಮಾತನಾಡಿ").lang, "kn");
  assertEquals(detectLang("বাংলা বলুন").lang, "bn");
  assert(LANGS.te.ready && LANGS.hi.ready && LANGS.en.ready);
});
