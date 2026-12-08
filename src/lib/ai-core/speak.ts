// Spoken-text preparation shared by every screen that reads an answer aloud (browser speech, later streaming).
import type { Lang } from "./plan";

export const SPEECH_MAX_CHARS = 280;

export const TTS_LANG: Record<Lang, string> = { te: "te-IN", hi: "hi-IN", en: "en-IN" };

const RUPEE: Record<Lang, string> = { te: "రూపాయలు", hi: "रुपये", en: "rupees" };

/** Turns a reply into text that reads well aloud: no markdown, rupee sign spelled out, capped at a sentence. */
export function forSpeech(text: string, lang: Lang, max = SPEECH_MAX_CHARS): string {
  let s = text
    .replace(/[*_#`>]/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/₹\s?/g, `${RUPEE[lang]} `)
    .replace(/\s+/g, " ")
    .trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const end = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("?"), cut.lastIndexOf("!"), cut.lastIndexOf("।"));
  return end > 60 ? cut.slice(0, end + 1) : cut.trimEnd();
}
