// Conversational layer of the Universal Voice Engine (issue #576), stage 2. Pure, in-memory, tenant-scoped, no network, no cost.
//  - Conversation memory: a short per-(tenant, person) window of turns, expiring, never holding secrets.
//  - Follow-up resolution: "అది / वो वाला / that one / the same" resolve to the last thing talked about.
//  - Business knowledge retrieval: keyword scoring over the tenant's OWN approved FAQ entries only (no model, no other tenant).
//  - Follow-up questions: when an intent still needs slots, ask for the next one, politely, in the person's language.
import { looksSensitive } from "./voiceengine.ts";
import { POLITE, politeLang, type LangCode } from "./languages.ts";

export type Turn = { at: number; role: "user" | "bot"; text: string; intent?: string; subject?: string };
const TTL_MS = 20 * 60_000, MAX_TURNS = 8;

export class ConvMemory {
  private m = new Map<string, Turn[]>();
  private key(tenantId: string, person: string) { return `${tenantId}\u0000${person}`; }
  add(tenantId: string, person: string, t: Turn) {
    if (looksSensitive(t.text)) t = { ...t, text: "[hidden]" };
    const k = this.key(tenantId, person);
    const keep = (this.m.get(k) ?? []).filter((x) => t.at - x.at < TTL_MS);
    this.m.set(k, [...keep, t].slice(-MAX_TURNS));
  }
  recent(tenantId: string, person: string, now: number): Turn[] { return (this.m.get(this.key(tenantId, person)) ?? []).filter((x) => now - x.at < TTL_MS); }
  forget(tenantId: string, person: string) { this.m.delete(this.key(tenantId, person)); }
}

const FOLLOW = /^(అది|అదే|అదే కావాలి|ఇది|ఇదే|ఆ ఒకటి|వో వాలా|वो वाला|वही|वही चाहिए|यही|यह वाला|that|that one|the same|same|this one|it)$/u;
/** A follow-up like "that one" resolves to the subject of the latest turn that had one; otherwise null (ask instead of guessing). */
export function resolveFollowUp(text: string, turns: Turn[]): string | null {
  const t = String(text ?? "").normalize("NFC").toLowerCase().trim().replace(/[.!?।]+$/u, "");
  if (!FOLLOW.test(t)) return null;
  for (let i = turns.length - 1; i >= 0; i--) if (turns[i]!.subject) return turns[i]!.subject!;
  return null;
}

export type Faq = { id: string; q: string[]; a: Partial<Record<LangCode, string>> };
const norm = (s: string) => String(s ?? "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
/** Each tenant's approved knowledge lives under its own id. Retrieval can never reach another tenant's entries. */
export class Knowledge {
  private byTenant = new Map<string, Faq[]>();
  load(tenantId: string, faqs: Faq[]) { this.byTenant.set(tenantId, faqs.map((f) => ({ ...f }))); }
  /** Best entry for a spoken question, or null when nothing clearly matches (never guess). Answer in the person's language, else English. */
  answer(tenantId: string, question: string, lang: LangCode): { id: string; text: string } | null {
    const words = new Set(norm(question).split(" ").filter((w) => w.length > 1));
    if (!words.size) return null;
    let best: { f: Faq; score: number } | null = null;
    for (const f of this.byTenant.get(tenantId) ?? []) {
      let score = 0;
      for (const q of f.q) { const qs = norm(q).split(" ").filter((w) => w.length > 1); const hit = qs.filter((w) => words.has(w)).length; score = Math.max(score, qs.length ? hit / qs.length : 0); }
      if (!best || score > best.score) best = { f, score };
    }
    if (!best || best.score < 0.5) return null;
    const text = best.f.a[lang] ?? best.f.a.en ?? Object.values(best.f.a)[0];
    return text ? { id: best.f.id, text } : null;
  }
}

const ASK: Record<string, Record<"te" | "hi" | "en", string>> = {
  medicine: { te: "ఏ మందు కావాలి?", hi: "कौन सी दवा चाहिए?", en: "Which medicine do you need?" },
  qty: { te: "ఎన్ని కావాలి?", hi: "कितनी चाहिए?", en: "How many do you need?" },
  date: { te: "ఏ తేదీకి?", hi: "किस तारीख के लिए?", en: "For which date?" },
  guests: { te: "ఎంత మంది ఉంటారు?", hi: "कितने लोग होंगे?", en: "How many people?" },
  room: { te: "ఏ రకం గది కావాలి?", hi: "कैसा कमरा चाहिए?", en: "Which type of room?" },
  name: { te: "మీ పేరు చెప్పండి.", hi: "अपना नाम बताइए।", en: "May I have your name?" },
};
/** The next question for an intent that still lacks details, polite (మీరు / आप), in the person's language. null = nothing left to ask. */
export function nextQuestion(slots: string[] | undefined, filled: Record<string, string>, lang: LangCode): string | null {
  const l = politeLang(lang);
  for (const s of slots ?? []) if (!filled[s]) return ASK[s]?.[l] ?? POLITE[l].again;
  return null;
}
/** Read-back before any write (never executes by itself). */
export function readBack(intent: string, filled: Record<string, string>, lang: LangCode): string {
  const l = politeLang(lang);
  const parts = Object.entries(filled).map(([k, v]) => `${k}: ${v}`).join(", ");
  const tail = { te: "సరైనదేనా? అవును అంటే పంపిస్తాను.", hi: "क्या यह सही है? हाँ कहें तो भेज दूँगा।", en: "Is that right? Say yes and I will send it." }[l];
  return `${intent} — ${parts}. ${tail}`;
}
