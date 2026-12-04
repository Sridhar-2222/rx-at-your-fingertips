// v84: text-to-speech for WhatsApp audio replies (Telugu, Hindi, English). No new spending:
//  - used ONLY when SARVAM_API_KEY already exists AND temple_flows row bharose_voice_reply is on;
//  - a daily character cap (bz_tts_usage, claimed before the call) so a free allowance can never be run past;
//  - mp3 output (WhatsApp accepts audio/mpeg); any failure returns null and the text reply still goes out.
// Nothing about patients goes here: health businesses' customers are never sent to a voice service (see bizvoice.ts).
import type { Lang3 } from "./bizvoice.ts";

export const TTS_LANG: Record<Lang3, string> = { te: "te-IN", hi: "hi-IN", en: "en-IN" };
export const TTS_MAX_CHARS = 280;
export const TTS_DAILY_CAP = 20000;

export function cleanForSpeech(text: string, max = TTS_MAX_CHARS): string {
  const t = text.replace(/https?:\/\/\S+/g, "").replace(/[\u{1F000}-\u{1FFFF}☀-➿️]/gu, "")
    .replace(/[*_~`#>]/g, "").replace(/\s+/g, " ").trim();
  return t.length <= max ? t : t.slice(0, max).trim();
}

export interface TtsOps {
  /** Reserve n characters of today's allowance; false when the cap would be passed. */
  claim(n: number): Promise<boolean>;
}
export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export type TtsResult = { mp3: Uint8Array; chars: number; ms: number } | null;

/** One mp3 for `text`, or null (no key, cap reached, empty text, or any provider error). Never throws. */
export async function speak(text: string, lang: Lang3, key: string | undefined, ops: TtsOps, f: Fetcher = fetch, now: () => number = Date.now): Promise<TtsResult> {
  if (!key) return null;
  const input = cleanForSpeech(text);
  if (input.length < 2) return null;
  try {
    if (!(await ops.claim(input.length))) return null;
    const t0 = now();
    const r = await f("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "content-type": "application/json", "api-subscription-key": key },
      body: JSON.stringify({ text: input, target_language_code: TTS_LANG[lang], output_audio_codec: "mp3" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const b64 = j?.audios?.[0];
    if (typeof b64 !== "string" || b64.length < 100) return null;
    const bin = atob(b64);
    const mp3 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) mp3[i] = bin.charCodeAt(i);
    return { mp3, chars: input.length, ms: now() - t0 };
  } catch {
    return null;
  }
}
