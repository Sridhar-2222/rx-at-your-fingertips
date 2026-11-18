// Voice Confirm (owner, 18 Nov 2026: "voice support ... once completes to upload photos, once to distributor,
// once the orders ... got an acknowledgement, once the payment updated"). Every key event speaks one short line
// back in the person's language, using the phone's own voice (browser speechSynthesis, free, nothing sent anywhere).
// Pure phrase logic lives here (tested); speakConfirm only touches the browser.
import type { Lang } from "./content";

export type VoiceEvent =
  | "photos_uploaded"
  | "photos_retake"
  | "order_sent"
  | "order_failed"
  | "payment_saved"
  | "upload_failed";

type Params = {
  count?: number | undefined;
  name?: string | undefined;
  amount?: string | undefined;
};
type Pair = { en: (p: Params) => string; te: (p: Params) => string };

const n = (p: Params) => String(p.count ?? 0);
const who = (p: Params, fallback: { en: string; te: string }, lang: Lang) =>
  p.name && p.name.trim() ? p.name.trim().slice(0, 60) : fallback[lang];

export const PHRASES: Record<VoiceEvent, Pair> = {
  photos_uploaded: {
    en: (p) => `${n(p)} photos uploaded.`,
    te: (p) => `${n(p)} ఫోటోలు అప్‌లోడ్ అయ్యాయి.`,
  },
  photos_retake: {
    en: (p) => `${n(p)} photos are not clear. Please take them again.`,
    te: (p) => `${n(p)} ఫోటోలు స్పష్టంగా లేవు. దయచేసి మళ్ళీ తీయండి.`,
  },
  order_sent: {
    en: (p) =>
      `Order of ${n(p)} items sent to ${who(p, { en: "your distributor", te: "" }, "en")}.`,
    te: (p) =>
      `${n(p)} మందుల ఆర్డర్ ${who(p, { en: "", te: "మీ డిస్ట్రిబ్యూటర్" }, "te")}కి పంపాం.`,
  },
  order_failed: {
    en: () => "Order could not be sent. Please try again.",
    te: () => "ఆర్డర్ పంపలేకపోయాం. దయచేసి మళ్ళీ ప్రయత్నించండి.",
  },
  payment_saved: {
    en: (p) =>
      `Payment of ${p.amount ?? ""} rupees saved${p.name ? ` for ${p.name.trim().slice(0, 60)}` : ""}.`,
    te: (p) =>
      `${p.name ? `${p.name.trim().slice(0, 60)} ` : ""}${p.amount ?? ""} రూపాయల చెల్లింపు నమోదైంది.`,
  },
  upload_failed: {
    en: () => "Upload failed. Please check the internet and try again.",
    te: () => "అప్‌లోడ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  },
};

export function confirmText(event: VoiceEvent, params: Params, lang: Lang): string {
  return PHRASES[event][lang](params).replace(/\s+/g, " ").trim();
}

export const VOICE_KEY = "rxf-voice-confirm";

/** Voice is ON unless the person turned it off on this phone. */
export function voiceOn(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(VOICE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setVoiceOn(on: boolean) {
  try {
    window.localStorage.setItem(VOICE_KEY, on ? "on" : "off");
  } catch {
    /* storage blocked: keep default */
  }
}

/** Speaks one confirmation line. Silent when voice is off or the phone has no speech support. */
export function speakConfirm(event: VoiceEvent, params: Params, lang: Lang) {
  if (!voiceOn() || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(confirmText(event, params, lang));
    u.lang = lang === "te" ? "te-IN" : "en-IN";
    u.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    /* speech unavailable: the on-screen message still shows */
  }
}
