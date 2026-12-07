// v106: the clip is now an Indian-accent voice (owner "Use indian voice", 23:00 IST).
// v105 (owner, 7 Dec 2026 22:53 IST: "అప్పుడు వాయిస్ టెస్ట్" after "Play a WhatsApp audio through BOT"): the word VOICE TEST /
// వాయిస్ టెస్ట్ makes the bot send one fixed voice clip ("Hi Karn, how are you?" ×10, 31 s, made offline with eSpeak, no paid
// service). The clip lives in this repo at a pinned commit; the bot fetches it, checks its SHA-256, uploads it to Meta as audio/ogg
// and sends the returned media id. No TTS key, no Sarvam, nothing about anyone's health. Any failure → one plain text line.
import type { Out } from "./bot.ts";

export const VOICE_TEST = /^(voice\s*test|వాయిస్\s*టెస్ట్)[\s.!?।]*$/iu;
export const VOICE_TEST_URL =
  "https://raw.githubusercontent.com/Sridhar-2222/rx-at-your-fingertips/bd85b2a8d1db0f4e35073ad53c491983d36d35ad/whatsapp/smooth-responder-v36/media/voice-test.ogg";
export const VOICE_TEST_SHA256 = "e3c3993e2896bdb9d81e1ad04145f299e02e5b9827d3635d93d030d021f88353";
export const VOICE_TEST_MAX_BYTES = 1_000_000;

export function voiceTestOut(lang: "te" | "en", mediaId: string | null): Out[] {
  if (!mediaId) return [{ text: lang === "te" ? "వాయిస్ ఇప్పుడు పంపలేకపోయాం. కాసేపాగి మళ్ళీ VOICE TEST పంపండి." : "Could not send the voice now. Send VOICE TEST again in a little while." }];
  return [{ text: lang === "te" ? "🔊 వాయిస్ టెస్ట్ — వినండి:" : "🔊 Voice test — listen:" }, { audio: { id: mediaId } }];
}

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Fetch the pinned clip, check it, upload to Meta; the media id or null. Never throws. */
export async function uploadVoiceTest(token: string | undefined, pnid: string | null, f: Fetch = fetch): Promise<string | null> {
  try {
    if (!token || !pnid || !/^[0-9]{5,20}$/.test(pnid)) return null;
    const r = await f(VOICE_TEST_URL);
    if (!r.ok) return null;
    const buf = await r.arrayBuffer();
    if (buf.byteLength < 1000 || buf.byteLength > VOICE_TEST_MAX_BYTES) return null;
    if (hex(await crypto.subtle.digest("SHA-256", buf)) !== VOICE_TEST_SHA256) return null;
    const form = new FormData();
    form.append("messaging_product", "whatsapp"); form.append("type", "audio/ogg");
    form.append("file", new Blob([buf], { type: "audio/ogg" }), "voice-test.ogg");
    const up = await f(`https://graph.facebook.com/v21.0/${pnid}/media`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
    if (!up.ok) return null;
    const id = String(((await up.json()) as { id?: string }).id ?? "");
    return /^[0-9A-Za-z_-]{1,100}$/.test(id) ? id : null;
  } catch { return null; }
}
