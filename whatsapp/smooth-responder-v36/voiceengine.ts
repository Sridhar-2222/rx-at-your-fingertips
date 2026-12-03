// Universal Voice Engine helpers (issue #576). Pure and dependency-free; reused by the existing v16 VoiceHook in handler.ts.
// Nothing here calls a network, a database or a paid service.

/** Audio the bot will send to the speech service: WhatsApp voice notes are ogg/opus; a few other common types are tolerated. */
export const AUDIO_MIMES = ["audio/ogg", "audio/opus", "audio/mpeg", "audio/mp4", "audio/aac", "audio/amr", "audio/wav", "audio/x-wav"] as const;
export const MAX_AUDIO_BYTES = 1_000_000;

export function audioOk(mime: string | undefined | null, bytes: number): { ok: true; mime: string } | { ok: false; why: "mime" | "size" | "empty" } {
  const m = String(mime ?? "audio/ogg").split(";")[0]!.trim().toLowerCase() || "audio/ogg";
  if (!(AUDIO_MIMES as readonly string[]).includes(m)) return { ok: false, why: "mime" };
  if (!(bytes > 0)) return { ok: false, why: "empty" };
  if (bytes > MAX_AUDIO_BYTES) return { ok: false, why: "size" };
  return { ok: true, mime: m };
}

/** Dedupe by media id, per-number and global caps. In-memory per running instance (no database); a restart resets it. */
export class VoiceGuard {
  private seen = new Map<string, number>();
  private perNumber = new Map<string, number[]>();
  private day = new Map<string, number>();
  constructor(private opts = { perHour: 12, perDay: 40, globalPerDay: 800, dedupeMs: 6 * 3600_000 }) {}
  check(number: string, mediaId: string, now: number): { ok: true } | { ok: false; why: "duplicate" | "rate_hour" | "rate_day" | "global_cap" } {
    for (const [k, t] of this.seen) if (now - t > this.opts.dedupeMs) this.seen.delete(k);
    if (this.seen.has(mediaId)) return { ok: false, why: "duplicate" };
    const dayKey = new Date(now + 330 * 60_000).toISOString().slice(0, 10);
    const g = this.day.get("g:" + dayKey) ?? 0;
    if (g >= this.opts.globalPerDay) return { ok: false, why: "global_cap" };
    const hits = (this.perNumber.get(number) ?? []).filter((t) => now - t < 24 * 3600_000);
    if (hits.length >= this.opts.perDay) return { ok: false, why: "rate_day" };
    if (hits.filter((t) => now - t < 3600_000).length >= this.opts.perHour) return { ok: false, why: "rate_hour" };
    this.seen.set(mediaId, now);
    this.perNumber.set(number, [...hits, now]);
    this.day.clear();
    this.day.set("g:" + dayKey, g + 1);
    return { ok: true };
  }
}

/** Speech must never carry secrets or ID/card numbers into the bot or its logs: OTP/password words, 9+ digit runs. */
const SECRET_WORDS = /(otp|ఓటీపీ|ఓటిపి|password|పాస్‌?వర్డ్|పిన్|pin\b|cvv|aadhaar|aadhar|ఆధార్|आधार|पासवर्ड|ओटीपी|card number|కార్డ్ నంబర్)/iu;
export function looksSensitive(text: string): boolean {
  const t = String(text ?? "");
  if (SECRET_WORDS.test(t)) return true;
  const digits = t.replace(/[\s-]/g, "");
  return /\d{9,}/.test(digits);
}

import { stripPolite } from "./languages.ts";
const norm = (s: string) => String(s ?? "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();

/** Role switching and navigation spoken in Telugu (incl. Telangana forms), English or Hindi, as the bot's own words. */
const COMMANDS: { word: string; re: RegExp }[] = [
  { word: "SANATANA", re: /(సనాతన|సనాతన్|సనాతనా|సనతన|భక్తు|గుడి|దేవాలయ|ఆలయ|temple|sanatan|sanathan|bhakt|भक्त|gudi|devalayam|mandir|मंदिर|सनातन|mandir|bhagwan|devotee)/u },
  { word: "POST JOB", re: /(యజమాని|పని ఇస్త|పని ఇవ్వ|పనికి మనుషు|ఉద్యోగం ఇస్త|ఉద్యోగం ఇవ్వ|employer|post a job|hire|नौकरी दे|काम देना|pani istanu|pani ivvali|naukri deni|worker chahiye|aadmi chahiye|आदमी चाहिए|कर्मचारी चाहिए|worker కావాలి|job ఇస్త|job ఇవ్వ)/u },
  { word: "JOBS", re: /(ఉద్యోగార్థి|ఉద్యోగం కావాలి|ఉద్యోగం కావలె|పని కావాలి|పని కావలె|ఉద్యోగాలు|job seeker|jobs|find a job|need a job|नौकरी चाहिए|काम चाहिए|नौकरी|job కావాలి|job కావలె|job kavale|naaku job|naku job|job kavali|job chahiye|naukri chahiye|kaam chahiye|udyogam kavali|pani kavali)/u },
  { word: "CIRCLES", re: /(సర్కిల్|యువత|circle|circles|youth|सर्कल|युवा|yuvata|yuva)/u },
  { word: "PUJARI", re: /(పూజారి|పూజారీ|పంతులు|pujari|pujaari|पुजारी|पंडित|pandit|panthulu|priest)/u },
  { word: "0", re: /^(హాయ్|హలో|నమస్తే|మెనూ|మెనూ చూపించు|హోమ్|వెనక్కి|వెనకకు|మొదటికి|హోం|hi|hello|menu|home|back|go back|main menu|नमस्ते|मेन्यू|होम|वापस|पीछे|namaskaram|namaskar|wapas|vapas|menu dikhao|menu chupinchu|hai|మెనూ చూపించండి)$/u },
  { word: "ENGLISH", re: /^(ఇంగ్లీష్|ఇంగ్లీషు|english|अंग्रेजी|अंग्रेज़ी)$/u },
  { word: "TELUGU", re: /^(తెలుగు|తెలుగులో|telugu|तेलुगु)$/u },
];
/** Returns the bot word for a spoken role/navigation command, or null. Whole short phrases only, so ordinary sentences are not hijacked. */
export function voiceCommand(heard: string): string | null {
  const t = norm(stripPolite(heard));
  if (!t || t.split(" ").length > 6) return null;
  for (const c of COMMANDS) if (c.re.test(t)) return c.word;
  return null;
}

/** Final words handed to the bot: a spoken command wins over the model's guess; sensitive speech is dropped (text fallback). */
export function finalSay(heard: string, say: string): { say: string; blocked?: "sensitive" } {
  if (looksSensitive(heard) || looksSensitive(say)) return { say: "", blocked: "sensitive" };
  const cmd = voiceCommand(heard) ?? voiceCommand(say);
  return { say: cmd ?? say };
}

/** A reply may be spoken only if it is a fixed, non-personal prompt: no digits runs, names, amounts or links. Text and buttons always go too. */
export function canSpeak(text: string): boolean {
  const t = String(text ?? "");
  if (!t || t.length > 300) return false;
  if (/https?:|www\.|@/.test(t)) return false;
  if (/\d{3,}/.test(t) || /₹|rs\.?\s?\d/i.test(t)) return false;
  if (looksSensitive(t)) return false;
  return true;
}
