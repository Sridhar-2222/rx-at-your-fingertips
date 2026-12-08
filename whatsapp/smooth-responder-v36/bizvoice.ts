// v84 (owner job card, 4 Dec 2026): Bharosa Universal Voice AI — one reusable business engine for hospitals, clinics,
// pharmacies, hotels, shops and any other business. Pure rules + injected storage, no AI call of its own:
//  - Customers enter with "BIZ <word>" and ask in Telugu, Hindi or English (typed, or a voice note heard by the existing
//    voice hook). Answers come ONLY from text the business owner saved (bz_kb): nothing is invented, no price or
//    availability is ever made up, and medical advice / medicine words are refused (WhatsApp Commerce Policy: nothing
//    medicine-related on WhatsApp). A miss offers a human.
//  - Multi-turn: booking request (one question, then saved as a REQUEST, never as a confirmed booking), complaint,
//    human escalation. Each is saved once (duplicate guard) and the owners get one alert.
//  - Staff (registered numbers) report an expense, a collection or an issue by voice or text; the bot reads it back
//    and saves only after YES. Owners ask SUMMARY and add knowledge with "KB <topic>: <text>".
//  - Everything is behind the temple_flows row bharose_voice_ai (OFF unless the owner switches it on).
// Business isolation: the business id always comes from the saved state / staff register, never from the message text.
import type { Inbound, Lang, Out } from "./bot.ts";

export type Lang3 = "te" | "hi" | "en";
export type BizKind = "hospital" | "clinic" | "pharmacy" | "hotel" | "shop" | "general";
export type Role = "customer" | "owner" | "staff";
export type Biz = { id: string; word: string; name: string; kind: BizKind };
export type KbEntry = { id: number; topic: string; title: string; body: string; keywords: string[] };
export type Report = { kind: "expense" | "collection" | "issue"; paise: number | null; note: string };
export type BizState = {
  biz: string; word: string; name: string; kind: BizKind; role: Role;
  step?: "booking" | "complaint" | "report" | "callback"; turns: number; misses: number; topic?: string; report?: Report; again?: boolean; cb?: { stage: 1 | 2 | 3; name?: string; address?: string };
};
export type Summary = { enquiries: number; bookings: number; complaints: number; open_complaints: number; expenses_paise: number;
  collections_paise: number; issues: number };

export interface BizOps {
  site?: () => string;
  on(): Promise<boolean>;
  /** temple_flows row bharose_voice_health (OFF unless the owner switches it on): hospital/clinic/pharmacy customers' voice may go to the speech service. */
  healthVoice?(): Promise<boolean>;
  open(word: string, phone: string): Promise<{ biz: Biz; role: Role } | null>;
  staffOf(phone: string): Promise<{ biz: Biz; role: Role } | null>;
  state(phone: string): Promise<BizState | null>;
  setState(phone: string, s: BizState | null): Promise<void>;
  kb(bizId: string): Promise<KbEntry[]>;
  addLead(bizId: string, phone: string, kind: "enquiry" | "booking" | "complaint", text: string, key: string): Promise<{ id: number; dup: boolean }>;
  addReport(bizId: string, phone: string, kind: Report["kind"], paise: number | null, note: string, key: string): Promise<{ id: number; dup: boolean }>;
  addKb(bizId: string, phone: string, topic: string, title: string, body: string): Promise<boolean>;
  summary(bizId: string, phone: string, day: string): Promise<Summary | null>;
  owners(bizId: string): Promise<string[]>;
  now(): number;
}

// ---------- language ----------
/** Language of what was written: Telugu or Devanagari script wins; otherwise the contact's language. */
export function langOf(text: string, fallback: Lang): Lang3 {
  if (/[ఀ-౿]/.test(text)) return "te";
  if (/[ऀ-ॿ]/.test(text)) return "hi";
  return /[a-z]{3}/i.test(text) ? "en" : fallback;
}
const T = (l: Lang3, te: string, hi: string, en: string) => (l === "te" ? te : l === "hi" ? hi : en);

// ---------- guards ----------
const MEDICINE = /\b(tablet|tablets|capsule|syrup|injection|ointment|prescription|medicine|medicines|medication|drug|dose|dosage|mg|ml|tab)\b|మందు|మందులు|మాత్ర|టాబ్లెట్|సిరప్|ఇంజెక్షన్|ప్రిస్క్రిప్షన్|दवा|दवाई|गोली|टैबलेट|सिरप|इंजेक्शन|पर्चा/i;
const SYMPTOM = /\b(fever|pain|vomit|vomiting|bleeding|chest|breath|breathing|pregnan\w*|faint\w*|unconscious|accident|emergency|suicide|poison\w*|seizure|stroke)\b|జ్వరం|నొప్పి|వాంతి|రక్తం|ఛాతి|ఊపిరి|గర్భ|స్పృహ|ప్రమాదం|అత్యవసర|बुखार|दर्द|उल्टी|खून|सीने|साँस|सांस|गर्भ|बेहोश|दुर्घटना|आपात/i;
export const hasMedicineWord = (t: string) => MEDICINE.test(t);
export const hasSymptomWord = (t: string) => SYMPTOM.test(t);
const HUMAN = /\b(human|agent|person|owner|manager|call me|talk to|speak to)\b|మనిషి|మనుషు|ఎవరైనా|ఫోన్ చేయ|కాల్ చేయ|मानव|इंसान|आदमी|बात करनी|फोन करो|कॉल करो/i;
const COMPLAINT = /\b(complain\w*|problem|issue|bad|worst|rude|refund|cheated|not happy|dirty|delay\w*)\b|ఫిర్యాదు|సమస్య|బాగోలేదు|మోసం|ఆలస్యం|शिकायत|समस्या|खराब|धोखा|देरी/i;
/** "Call me back" / feedback (owner, 6 Dec 2026): the bot takes name, address (optional) and the number to call, tells the business, and says we will call. */
const CALLBACK = /\b(call\s*back|callback|call me back|contact me|feedback|suggestion)\b|కాల్\s*బ్యాక్|సంప్రదించండి|నన్ను కాల్|ఫీడ్\s*బ్యాక్|సలహా ఇవ్వ|कॉल\s*बैक|मुझे कॉल|संपर्क करें|फीडबैक/i;
const SKIP = /^(skip|no|nope|-|వద్దు|లేదు|కాదు|नहीं|ना)\W*$/i;
const SAME = /^(1|same|this|this number|ok|okay|yes|ఇదే|ఈ నంబర్|అవును|सही|यही|हाँ|हां)\W*$/i;
const BOOKING = /\b(book|booking|appointment|reserve|reservation|slot|token)\b|బుక్|అపాయింట్|టోకెన్|बुक|अपॉइंटमेंट|टोकन/i;
const YES = /^(y|yes|ok|okay|sure|confirm|avunu|avunu\.|haan|ha|1|అవును|సరే|ఔను|हाँ|हां|जी|ठीक)\W*$/i;
const NO = /^(n|no|cancel|stop|nahi|kadu|vaddu|0|2|కాదు|వద్దు|రద్దు|లేదు|नहीं|ना|रद्द)\W*$/i;
const EXIT = /^(biz\s+exit|exit|bye|బయటకు|ముగించు|बाहर|समाप्त)\W*$/i;
const SUMMARY = /^(summary|report|today|సారాంశం|ఈరోజు|सारांश|आज)\W*$/i;

const norm = (t: string) => t.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const NOT_PHONE = (t: string) => t.replace(/\d[\d\s-]{5,}\d/g, "").replace(/\s+/g, " ").trim();
/** Hex SHA-256 of the normalised text — the duplicate key (no raw text leaves in the key). */
export async function textKey(...parts: string[]): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(parts.map(norm).join("|")));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- knowledge engine ----------
export type Topic = "hours" | "location" | "price" | "contact" | "service" | "policy" | "faq";
const TOPIC_WORDS: Record<Exclude<Topic, "service" | "policy" | "faq">, RegExp> = {
  hours: /\b(time|timing|timings|hours|open|opening|close|closing|when|sunday|holiday)\b|టైమింగ్|టైమింగ్స్|టైమ్|సమయం|సమయాలు|సమయాల|వేళలు|అందుబాటు|ఓపీ|ఎప్పుడు|తెరుస్తారు|samayam|samayalu|eppudu|availability|మూసి|ఆదివారం|సెలవు|समय|खुला|खुलता|बंद|कब|रविवार|छुट्टी/i,
  location: /\b(where|address|location|map|route|direction|directions|near|landmark)\b|ఎక్కడ|ఎక్కడుంది|చిరునామా|అడ్రస్|ekkada|chirunama|మ్యాప్|దారి|कहाँ|कहां|पता|नक्शा|रास्ता/i,
  price: /\b(price|cost|rate|rates|charge|charges|fee|fees|how much|tariff)\b|ధర|ధరలు|రేటు|రేట్లు|ఎంత|ఛార్జ్|ఫీజు|ఫీజులు|కన్సల్టేషన్|feez|entha|enta|dhara|కీమత|कीमत|दाम|रेट|कितना|शुल्क|फीस/i,
  contact: /\b(phone|number|call|contact|whatsapp|email)\b|నంబర్|నెంబర్|ఫోన్|సంప్రదించ|संपर्क|नंबर|फोन/i,
};
const STOP = new Set(["the", "a", "an", "is", "are", "do", "you", "have", "what", "your", "of", "to", "and", "for", "in", "on", "me", "my", "i", "can", "please", "hi", "hello", "ఉందా", "ఉంది", "మీరు", "మీ", "ఏమిటి", "और", "है", "क्या", "आप", "का", "की", "में"]);
export function tokens(t: string): string[] {
  return norm(t).split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length >= 2 && !STOP.has(w));
}
export function topicOf(t: string): Exclude<Topic, "service" | "policy" | "faq"> | null {
  for (const k of ["price", "hours", "location", "contact"] as const) if (TOPIC_WORDS[k].test(t)) return k;
  return null;
}
const MIN_SCORE = 2;
/** Entries that answer the question, best first. Only what the owner saved is ever returned. */
export function findAnswer(entries: KbEntry[], question: string, hint?: string): { hits: KbEntry[]; topic: string | null } {
  const explicit = topicOf(question);
  const inherited = !explicit && tokens(question).length <= 2 ? (hint as ReturnType<typeof topicOf>) ?? null : null;
  const want = explicit ?? inherited;
  const q = new Set(tokens(question));
  const scored = entries.map((e) => {
    const hay = new Set([...tokens(e.title), ...tokens(e.body), ...e.keywords.flatMap((k) => tokens(k))]);
    let s = 0;
    for (const w of q) if (hay.has(w)) s += 1;
    for (const k of e.keywords) if (k.trim() && norm(question).includes(norm(k))) s += 2;
    // an explicit topic word always counts; a topic inherited from the last turn only helps an entry that also matches a word
    if (want && e.topic === want && (explicit || s > 0)) s += 3;
    return { e, s };
  }).filter((x) => x.s >= MIN_SCORE).sort((a, b) => b.s - a.s || a.e.id - b.e.id);
  return { hits: scored.slice(0, 2).map((x) => x.e), topic: want ?? scored[0]?.e.topic ?? null };
}
const clip = (t: string, n: number) => (t.length <= n ? t : t.slice(0, n - 1) + "…");

// ---------- customer turn (pure) ----------
export type Action =
  | { do: "lead"; kind: "enquiry" | "booking" | "complaint"; text: string; alert: boolean }
  | { do: "none" };
export type TurnResult = { reply: string; state: BizState | null; action: Action; speak: boolean };

function bookingQuestion(l: Lang3, kind: BizKind): string {
  if (kind === "hospital" || kind === "clinic") return T(l,
    "ఏ విభాగం లేదా డాక్టర్, ఏ రోజు కావాలి? ఆరోగ్య వివరాలు ఇక్కడ రాయవద్దు. (రద్దు: 0)",
    "कौन सा विभाग या डॉक्टर और कौन सा दिन चाहिए? सेहत की जानकारी यहाँ न लिखें। (रद्द: 0)",
    "Which department or doctor, and which day? Please do not write health details here. (Cancel: 0)");
  if (kind === "hotel") return T(l, "ఏ తేదీలు, ఎంతమంది? (రద్దు: 0)", "कौन सी तारीख़ें और कितने लोग? (रद्द: 0)", "Which dates, and how many guests? (Cancel: 0)");
  return T(l, "ఏమి కావాలి, ఎప్పుడు? (రద్దు: 0)", "क्या चाहिए और कब? (रद्द: 0)", "What do you need, and when? (Cancel: 0)");
}

export function customerTurn(st: BizState, textRaw: string, entries: KbEntry[], l: Lang3, from = ""): TurnResult {
  const text = textRaw.trim().slice(0, 400);
  const next = (patch: Partial<BizState>): BizState => ({ ...st, turns: st.turns + 1, ...patch });
  const none: Action = { do: "none" };
  if (st.turns >= 30) return { reply: T(l, "సంభాషణ ముగిసింది. మళ్ళీ మొదలుపెట్టడానికి BIZ " + st.word, "बातचीत ख़त्म। फिर शुरू करने के लिए BIZ " + st.word, "This chat has ended. To start again send BIZ " + st.word), state: null, action: none, speak: false };
  // steps that wait for an answer
  if (st.step === "booking") {
    if (NO.test(text)) return { reply: T(l, "సరే, రద్దు చేశాను.", "ठीक है, रद्द कर दिया।", "Okay, cancelled."), state: next({ step: undefined }), action: none, speak: true };
    if (hasMedicineWord(text) || hasSymptomWord(text)) return { reply: guardReply(l, text), state: next({}), action: none, speak: true };
    return { reply: T(l, `మీ అభ్యర్థన నమోదైంది. ${st.name} నుండి కాల్ వస్తుంది. ఇది ఇంకా ఖరారు కాదు.`, `आपका अनुरोध दर्ज हुआ। ${st.name} से कॉल आएगा। यह अभी पक्का नहीं है।`, `Your request is noted. ${st.name} will call you. It is not confirmed yet.`),
      state: next({ step: undefined, misses: 0 }), action: { do: "lead", kind: "booking", text: NOT_PHONE(text), alert: true }, speak: true };
  }
  if (st.step === "callback" && st.cb) {
    const cb = st.cb;
    if (/^0$/.test(text) || (cb.stage === 1 && NO.test(text))) return { reply: T(l, "సరే, రద్దు చేశాను.", "ठीक है, रद्द कर दिया।", "Okay, cancelled."), state: next({ step: undefined, cb: undefined }), action: none, speak: true };
    if (hasMedicineWord(text) || hasSymptomWord(text)) return { reply: guardReply(l, text), state: next({}), action: none, speak: true };
    if (cb.stage === 1) return { reply: T(l, "మీ చిరునామా చెప్పండి. (వద్దనుకుంటే: వద్దు)", "अपना पता बताइए। (नहीं देना हो तो: नहीं)", "Your address, please. (To skip: no)"),
      state: next({ cb: { stage: 2, name: clip(NOT_PHONE(text), 60) } }), action: none, speak: true };
    if (cb.stage === 2) return { reply: T(l, "కాల్ చేయాల్సిన నంబర్ చెప్పండి. ఈ WhatsApp నంబర్ కే చేయాలంటే 1 అని రాయండి.", "कॉल करने का नंबर बताइए। इसी WhatsApp नंबर पर चाहिए तो 1 लिखें।", "Which number should we call? Write 1 to use this WhatsApp number."),
      state: next({ cb: { stage: 3, name: cb.name, address: SKIP.test(text) ? "" : clip(NOT_PHONE(text), 120) } }), action: none, speak: true };
    const digits = text.replace(/[^\d]/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    const number = SAME.test(text) ? from.replace(/^91(?=\d{10}$)/, "") : /^\d{10}$/.test(digits) ? digits : "";
    if (!number) return { reply: T(l, "నంబర్ 10 అంకెలు ఉండాలి, లేదా 1 అని రాయండి. (రద్దు: 0)", "नंबर 10 अंकों का होना चाहिए, या 1 लिखें। (रद्द: 0)", "The number needs 10 digits, or write 1. (Cancel: 0)"), state: next({}), action: none, speak: true };
    const note = `CALLBACK | ${cb.name ?? ""} | ${cb.address ?? ""} | call: ${number}`;
    return { reply: T(l, `ధన్యవాదాలు ${cb.name ?? ""}. ${st.name} త్వరలో మీకు కాల్ చేస్తారు.`, `धन्यवाद ${cb.name ?? ""}। ${st.name} जल्द आपको कॉल करेगा।`, `Thank you ${cb.name ?? ""}. ${st.name} will call you back soon.`),
      state: next({ step: undefined, cb: undefined, misses: 0 }), action: { do: "lead", kind: "enquiry", text: clip(note, 300), alert: true }, speak: true };
  }
  if (st.step === "complaint") {
    if (NO.test(text)) return { reply: T(l, "సరే.", "ठीक है।", "Okay."), state: next({ step: undefined }), action: none, speak: true };
    return { reply: T(l, `మీ ఫిర్యాదు నమోదైంది. ${st.name} యజమానికి తెలియజేశాను.`, `आपकी शिकायत दर्ज हुई। ${st.name} के मालिक को बता दिया।`, `Your complaint is noted and the owner of ${st.name} has been told.`),
      state: next({ step: undefined, misses: 0 }), action: { do: "lead", kind: "complaint", text: NOT_PHONE(text), alert: true }, speak: true };
  }
  // safety first: symptoms and medicines are never answered
  if (hasSymptomWord(text) || hasMedicineWord(text)) return { reply: guardReply(l, text), state: next({}), action: none, speak: true };
  if (CALLBACK.test(text)) return { reply: T(l, `మీ పేరు చెప్పండి. మీ పేరు, చిరునామా, నంబర్ ${st.name} కి మాత్రమే వెళ్తాయి.${st.kind === "hospital" || st.kind === "clinic" ? " ఆరోగ్య వివరాలు రాయవద్దు." : ""} (రద్దు: 0)`,
    `अपना नाम बताइए। नाम, पता और नंबर सिर्फ़ ${st.name} को जाएँगे। (रद्द: 0)`, `Please tell us your name. Your name, address and number go only to ${st.name}.${st.kind === "hospital" || st.kind === "clinic" ? " Please do not write health details." : ""} (Cancel: 0)`),
    state: next({ step: "callback", cb: { stage: 1 } }), action: none, speak: true };
  if (HUMAN.test(text)) return { reply: T(l, `సరే, ${st.name} నుండి మనిషి మీకు కాల్ చేస్తారు.`, `ठीक है, ${st.name} से कोई आपको कॉल करेगा।`, `Okay, someone from ${st.name} will call you.`),
    state: next({ misses: 0 }), action: { do: "lead", kind: "enquiry", text: "HUMAN", alert: true }, speak: true };
  if (COMPLAINT.test(text)) return { reply: T(l, "క్షమించండి. మీ సమస్య ఏమిటో చెప్పండి. (రద్దు: 0)", "माफ़ कीजिए। अपनी समस्या बताइए। (रद्द: 0)", "Sorry about that. Please tell us the problem. (Cancel: 0)"),
    state: next({ step: "complaint" }), action: none, speak: true };
  if (BOOKING.test(text) && st.kind !== "pharmacy") return { reply: bookingQuestion(l, st.kind), state: next({ step: "booking" }), action: none, speak: true };
  // knowledge
  const { hits, topic } = findAnswer(entries, text, st.topic);
  if (hits.length) {
    const body = hits.map((h) => (hits.length > 1 ? `${h.title}: ${h.body}` : h.body)).join("\n");
    return { reply: clip(body, 700), state: next({ topic: topic ?? undefined, misses: 0 }), action: { do: "lead", kind: "enquiry", text: clip(NOT_PHONE(text), 200), alert: false }, speak: true };
  }
  const misses = st.misses + 1;
  const offer = T(l, "ఆ వివరం నా దగ్గర లేదు. మనిషి కాల్ చేయాలంటే HUMAN అని రాయండి.", "यह जानकारी मेरे पास नहीं है। इंसान से कॉल चाहिए तो HUMAN लिखें।", "I do not have that. To get a call from a person, write HUMAN.");
  if (misses >= 2) return { reply: offer, state: next({ misses }), action: { do: "lead", kind: "enquiry", text: clip(NOT_PHONE(text), 200), alert: true }, speak: true };
  return { reply: offer, state: next({ misses }), action: { do: "lead", kind: "enquiry", text: clip(NOT_PHONE(text), 200), alert: false }, speak: true };
}
export function guardReply(l: Lang3, text: string): string {
  if (hasSymptomWord(text)) return T(l, "ఆరోగ్య సలహా నేను ఇవ్వలేను. అత్యవసరమైతే వెంటనే 108 కి కాల్ చేయండి.", "सेहत की सलाह मैं नहीं दे सकता। आपात हो तो तुरंत 108 पर कॉल करें।", "I cannot give health advice. In an emergency call 108 now.");
  return T(l, "మందుల వివరాలు WhatsApp లో ఇవ్వలేము. దయచేసి నేరుగా కాల్ చేయండి లేదా దుకాణానికి రండి.", "दवाओं की जानकारी WhatsApp पर नहीं दे सकते। कृपया सीधे कॉल करें या दुकान आएँ।", "We cannot discuss medicines on WhatsApp. Please call or visit directly.");
}

// ---------- staff reports ----------
const NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10, ఇరవై: 20, ముప్పై: 30, నలభై: 40, యాభై: 50, అరవై: 60, డెబ్బై: 70, ఎనభై: 80, తొంభై: 90,
  एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, बीस: 20, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90,
};
const MULT = (w: string): number => /^(hundred|వంద|నూరు|सौ)/i.test(w) ? 100 : /^(thousand|వేయి|వెయ్యి|వేల|हज़ार|हजार)/i.test(w) ? 1000 : /^(lakh|లక్ష|लाख)/i.test(w) ? 100000 : 0;
/** Rupees spoken or typed ("500", "5 thousand", "ఐదు వందలు", "दो हज़ार") → paise; null when no amount. */
export function amountPaise(text: string): number | null {
  const ws = norm(text).replace(/(\d),(\d)/g, "$1$2").split(/[^\p{L}\p{M}\p{N}.]+/u).filter(Boolean);
  let total = 0, cur = 0, seen = false;
  for (const w of ws) {
    const m = MULT(w);
    if (/^\d+(\.\d+)?$/.test(w)) { cur += Number(w); seen = true; continue; }
    const digitMult = /^(\d+)(వేలు|వేల|వందలు|వంద|లక్షలు|లక్ష|k)$/i.exec(w);
    if (digitMult) { total += Number(digitMult[1]) * (digitMult[2] === "k" ? 1000 : MULT(digitMult[2]!)); seen = true; continue; }
    if (NUM[w] !== undefined) { cur += NUM[w]!; seen = true; continue; }
    if (m === 100) { cur = (cur || 1) * 100; seen = true; continue; }
    if (m > 100) { total += (cur || 1) * m; cur = 0; seen = true; continue; }
  }
  const rupees = total + cur;
  if (!seen || !(rupees > 0) || rupees > 10_000_000) return null;
  return Math.round(rupees * 100);
}
const EXPENSE = /\b(expense|spent|spend|paid|pay|bought|buy|purchase)\b|ఖర్చు|ఖర్చయ్యింది|కొన్నాను|కొన్నాం|చెల్లించ|खर्च|खरीदा|खरीद|भुगतान/i;
const COLLECTION = /\b(collect\w*|received|receive|got|cash in|payment received)\b|వసూలు|వచ్చింది|వచ్చాయి|తీసుకున్నాను|जमा|वसूल|मिले|मिला|प्राप्त/i;
const ISSUE = /\b(issue|problem|broken|not working|leak\w*|damaged|repair)\b|సమస్య|పాడైంది|పని చేయడం లేదు|పని చేయట్లేదు|ఆగిపోయింది|खराब|दिक्कत|समस्या|टूटा|काम नहीं|बंद हो गया/i;
export type ReportParse = { ok: true; r: Report } | { ok: false; why: "none" | "amount" | "medicine" };
export function parseStaffReport(textRaw: string): ReportParse {
  const text = textRaw.trim().slice(0, 300);
  const kind: Report["kind"] | null = ISSUE.test(text) && !EXPENSE.test(text) && !COLLECTION.test(text) ? "issue"
    : COLLECTION.test(text) ? "collection" : EXPENSE.test(text) ? "expense" : ISSUE.test(text) ? "issue" : null;
  if (!kind) return { ok: false, why: "none" };
  if (hasMedicineWord(text)) return { ok: false, why: "medicine" };
  const paise = amountPaise(text);
  if (kind !== "issue" && paise === null) return { ok: false, why: "amount" };
  return { ok: true, r: { kind, paise: kind === "issue" ? null : paise, note: clip(NOT_PHONE(text).replace(/\d{6,}/g, ""), 80) } };
}
export const rupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
function kindWord(l: Lang3, k: Report["kind"]) {
  return k === "expense" ? T(l, "ఖర్చు", "खर्च", "Expense") : k === "collection" ? T(l, "వసూలు", "वसूली", "Collection") : T(l, "సమస్య", "समस्या", "Issue");
}
export function readBack(l: Lang3, r: Report): string {
  const amt = r.paise === null ? "" : ` ${rupees(r.paise)}`;
  return T(l, `${kindWord(l, r.kind)}${amt}: ${r.note}\nనమోదు చేయనా? అవును / కాదు`, `${kindWord(l, r.kind)}${amt}: ${r.note}\nदर्ज करूँ? हाँ / नहीं`, `${kindWord(l, r.kind)}${amt}: ${r.note}\nSave this? Yes / No`);
}
export function summaryText(l: Lang3, name: string, s: Summary): string {
  return T(l,
    `${name} — ఈరోజు\nఅడిగినవి ${s.enquiries}, బుకింగ్ అభ్యర్థనలు ${s.bookings}, ఫిర్యాదులు ${s.complaints} (తెరిచినవి ${s.open_complaints})\nఖర్చు ${rupees(s.expenses_paise)}, వసూలు ${rupees(s.collections_paise)}, సమస్యలు ${s.issues}`,
    `${name} — आज\nपूछताछ ${s.enquiries}, बुकिंग अनुरोध ${s.bookings}, शिकायतें ${s.complaints} (खुली ${s.open_complaints})\nखर्च ${rupees(s.expenses_paise)}, वसूली ${rupees(s.collections_paise)}, समस्याएँ ${s.issues}`,
    `${name} — today\nEnquiries ${s.enquiries}, booking requests ${s.bookings}, complaints ${s.complaints} (open ${s.open_complaints})\nExpenses ${rupees(s.expenses_paise)}, collections ${rupees(s.collections_paise)}, issues ${s.issues}`);
}
const KB_CMD = /^(?:KB|జ్ఞానం|ज्ञान)\s+(hours|location|service|price|contact|policy|faq)\s*[:\-]\s*([\s\S]{3,600})$/i;

// ---------- the hook ----------
const ENTRY = /^\s*(?:BIZ|బిజ్|बिज़)\s+([a-z0-9]{3,20})\s*$/i;
/** "BIZ surya fee entha": the word, then the question in the same message. */
const ENTRY_Q = /^\s*(?:BIZ|బిజ్|बिज़)\s+([a-z0-9]{3,20})\s+([\s\S]{2,300})$/i;
/** Industry codes (owner, 6 Dec 2026): CH <name> chemist / pharmacy, HOS <name> hospital or clinic, HO <name> hotel. A wrong or unknown
 *  code falls through to the rest of the bot (short words like "ho" must never trigger a "not found" reply). */
const CODE = /^\s*(CH|HOS|HO)\s+([a-z0-9]{3,20})(\s+[\s\S]{2,300})?\s*$/i;
const CODE_KINDS: Record<string, BizKind[]> = { CH: ["pharmacy"], HOS: ["hospital", "clinic"], HO: ["hotel"] };
const istDay = (ms: number) => new Date(ms + 330 * 60_000).toISOString().slice(0, 10);
const HEALTH: BizKind[] = ["hospital", "clinic", "pharmacy"];
export const isHealthKind = (k: BizKind) => HEALTH.includes(k);

/** Whether a voice note from this number may go to the (free) voice AI. Health businesses' customers: never. */
export async function voiceAllowed(n: string, ops: Pick<BizOps, "on" | "state" | "healthVoice">): Promise<boolean> {
  if (!(await ops.on().catch(() => false))) return true;
  const st = await ops.state(n).catch(() => null);
  if (st && st.role === "customer" && isHealthKind(st.kind)) return !!(await ops.healthVoice?.().catch(() => false));
  return true;
}

const LEAVE = /^(ఉద్యోగ\S*(\s+\S+)?|udyog\S*(\s+\S+)?|job\s*(kavali|ivvali|zone)|i need a job|i want to hire|hi|hello|hey|menu|0|auto|jobs?|kids|temple|circles?|classes|my papers|my store|file ?bank|ఫైల్ బ్యాంక్|shop|myshop|unlink|stop|namaste|నమస్తే|హాయ్|हाय|नमस्ते)\W*$/i;
const withSpeech = (outs: Out[], m: Inbound, l: Lang3, say: boolean): Out[] =>
  say && m.viaVoice && outs[0] && outs[0].text && !outs[0].to ? [{ ...outs[0], speak: { text: spokenText(outs[0].text), lang: l } }, ...outs.slice(1)] : outs;

export async function handleBiz(m: Inbound, lang: Lang, ops: BizOps): Promise<Out[] | undefined> {
  if (!(await ops.on().catch(() => false))) return undefined;
  let raw = (m.text || "").trim();
  const code = m.kind === "text" ? CODE.exec(raw) : null;
  if (code) {
    const o = await ops.open(code[2]!.toLowerCase(), m.from);
    if (!o || !CODE_KINDS[code[1]!.toUpperCase()]!.includes(o.biz.kind)) return undefined;
    raw = `BIZ ${code[2]}${code[3] ?? ""}`.trim();
    m = { ...m, text: raw };
  }
  const eq = m.kind === "text" ? ENTRY_Q.exec(raw) : null;
  if (eq && (await ops.open(eq[1]!.toLowerCase(), m.from))) {
    await handleBiz({ ...m, text: `BIZ ${eq[1]}` }, lang, ops);
    return handleBiz({ ...m, text: eq[2]!.trim() }, lang, ops);
  }
  const entry = m.kind === "text" || m.kind === "interactive" ? ENTRY.exec(raw) : null;
  const l0 = entry ? lang : langOf(m.viaVoice && m.heard ? m.heard : raw, lang);
  // 1. entering a business
  if (entry) {
    const o = await ops.open(entry[1]!.toLowerCase(), m.from);
    if (!o) return [{ text: T(l0, "ఆ వ్యాపారం కనబడలేదు. పేరు సరిగ్గా చూసి మళ్ళీ పంపండి.", "यह व्यवसाय नहीं मिला। नाम देखकर फिर भेजें।", "That business was not found. Please check the name and send again.") }];
    const st: BizState = { biz: o.biz.id, word: o.biz.word, name: o.biz.name, kind: o.biz.kind, role: o.role, turns: 0, misses: 0 };
    await ops.setState(m.from, st);
    if (o.role === "customer") return [{ cta: { button: T(l0, "మాట్లాడండి", "बात करें", "Talk"), url: `${(ops.site?.() || "https://rx-fingertip.lovable.app").replace(/\/+$/, "")}/talk/${o.biz.word}` }, text: T(l0, `${o.biz.name} కి స్వాగతం. మీకు ఏమి కావాలో అడగండి — టైమింగ్, చిరునామా, సేవలు లేదా బుకింగ్.${isHealthKind(o.biz.kind) ? " దయచేసి టైప్ చేయండి, ఆరోగ్య వివరాలు ఇక్కడ రాయవద్దు." : " వాయిస్ నోట్ కూడా పంపవచ్చు."}`,
      `${o.biz.name} में आपका स्वागत है। पूछिए — समय, पता, सेवाएँ या बुकिंग।${isHealthKind(o.biz.kind) ? " सेहत की जानकारी यहाँ न लिखें।" : ""}`,
      `Welcome to ${o.biz.name}. Ask about timings, address, services or a booking.${isHealthKind(o.biz.kind) ? " Please type your question and do not write health details here." : " You can send a voice note too."}`) }];
    return [{ text: T(l0, `${o.biz.name} — ${o.role === "owner" ? "యజమాని" : "సిబ్బంది"}. ఖర్చు/వసూలు/సమస్య చెప్పండి (వాయిస్ లేదా టైప్). సారాంశం: SUMMARY.${o.role === "owner" ? " జ్ఞానం చేర్చడానికి: KB hours: ..." : ""}`,
      `${o.biz.name} — ${o.role === "owner" ? "मालिक" : "स्टाफ"}। खर्च/वसूली/समस्या बताइए। सारांश: SUMMARY।`,
      `${o.biz.name} — ${o.role}. Tell an expense, collection or issue (voice or text). Summary: SUMMARY.${o.role === "owner" ? " Add knowledge: KB hours: ..." : ""}`) }];
  }
  let st = await ops.state(m.from).catch(() => null);
  // a menu / service word always leaves the business chat and goes on to the rest of the bot
  if (st && m.kind !== "audio" && LEAVE.test(raw)) { await ops.setState(m.from, null); return undefined; }
  // 2. staff / owner reporting without having sent BIZ first (a registered number saying an expense etc.)
  if (!st) {
    const said = m.viaVoice && m.heard ? m.heard : raw;
    if (m.kind === "audio" || !said || ENTRY.test(said)) return undefined;
    const looksReport = (EXPENSE.test(said) || COLLECTION.test(said) || ISSUE.test(said)) && /[\d]|వంద|వేల|हज़ार|हजार|సौ|hundred|thousand|lakh|issue|problem|సమస్య|समस्या/i.test(said);
    if (!looksReport) return undefined;
    const s = await ops.staffOf(m.from).catch(() => null);
    if (!s) return undefined;
    st = { biz: s.biz.id, word: s.biz.word, name: s.biz.name, kind: s.biz.kind, role: s.role, turns: 0, misses: 0 };
  }
  const l = langOf(m.viaVoice && m.heard ? m.heard : raw, lang);
  const said = (m.viaVoice && m.heard ? m.heard : raw).trim();
  if (EXIT.test(said)) { await ops.setState(m.from, null); return [{ text: T(l, "సరే, ముగించాను.", "ठीक है, बंद किया।", "Okay, closed.") }]; }
  // 3. a voice note nobody could hear (or a health business's customer, whose voice is never sent to the voice AI)
  if (m.kind === "audio") {
    const text = st.role === "customer" && isHealthKind(st.kind)
      ? T(l, "గోప్యత కోసం ఇక్కడ దయచేసి టైప్ చేయండి, లేదా నేరుగా కాల్ చేయండి.", "निजता के लिए कृपया यहाँ टाइप करें या सीधे कॉल करें।", "For privacy please type here, or call directly.")
      : T(l, "వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి లేదా టైప్ చేయండి.", "सुनाई नहीं दिया। कृपया फिर बोलें या टाइप करें।", "I could not hear that. Please try again or type.");
    return [{ text }];
  }
  if (!said) return undefined;
  // 4. owner / staff
  if (st.role !== "customer") return await staffTurn(m, st, said, l, ops);
  // 5. customer
  const entries = await ops.kb(st.biz);
  const r = customerTurn(st, said, entries, l, m.from);
  await ops.setState(m.from, r.state);
  const out: Out[] = [{ text: r.reply }];
  if (r.action.do === "lead") {
    const key = await textKey(st.biz, m.from, r.action.kind, r.action.text);
    const lead = await ops.addLead(st.biz, m.from, r.action.kind, r.action.text, key).catch(() => null);
    if (r.action.alert && lead && !lead.dup) {
      for (const to of (await ops.owners(st.biz).catch(() => [])).slice(0, 3)) {
        out.push({ to, text: `${st.name}: ` + (r.action.kind === "complaint" ? "ఫిర్యాదు / complaint" : r.action.kind === "booking" ? "బుకింగ్ అభ్యర్థన / booking request" : r.action.text.startsWith("CALLBACK") ? "కాల్ బ్యాక్ అభ్యర్థన / callback request" : "మనిషి కావాలి / needs a call") + ` — ${r.action.text.slice(0, 200)}` });
      }
    }
  }
  return withSpeech(out, m, l, r.speak);
}

async function staffTurn(m: Inbound, st: BizState, said: string, l: Lang3, ops: BizOps): Promise<Out[]> {
  const save = (s: BizState | null) => ops.setState(m.from, s);
  // waiting for YES / NO
  if (st.step === "report" && st.report) {
    if (YES.test(said)) {
      const key = await textKey(st.biz, m.from, st.report.kind, String(st.report.paise ?? ""), st.report.note);
      const r = await ops.addReport(st.biz, m.from, st.report.kind, st.report.paise, st.report.note, key).catch(() => null);
      await save({ ...st, step: undefined, report: undefined, turns: st.turns + 1 });
      if (!r) return [{ text: T(l, "ఇప్పుడు సేవ్ కాలేదు. కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.", "अभी सेव नहीं हुआ। थोड़ी देर बाद फिर कोशिश करें।", "Could not save right now. Please try again shortly.") }];
      return [{ text: r.dup ? T(l, "ఇది ఇప్పటికే నమోదైంది.", "यह पहले से दर्ज है।", "Already saved.") : T(l, "నమోదైంది.", "दर्ज हो गया।", "Saved.") }];
    }
    if (NO.test(said)) { await save({ ...st, step: undefined, report: undefined, turns: st.turns + 1 }); return [{ text: T(l, "సరే, సేవ్ చేయలేదు.", "ठीक है, सेव नहीं किया।", "Okay, not saved.") }]; }
    if (!st.again) { await save({ ...st, again: true }); return [{ text: readBack(l, st.report) }]; }
    await save({ ...st, step: undefined, report: undefined, again: false, turns: st.turns + 1 });
    return [{ text: T(l, "సేవ్ చేయలేదు. మళ్ళీ చెప్పండి.", "सेव नहीं किया। फिर बताइए।", "Not saved. Please say it again.") }];
  }
  if (SUMMARY.test(said)) {
    if (st.role !== "owner") return [{ text: T(l, "సారాంశం యజమానికి మాత్రమే.", "सारांश सिर्फ़ मालिक के लिए है।", "The summary is for the owner only.") }];
    const s = await ops.summary(st.biz, m.from, istDay(ops.now())).catch(() => null);
    return [{ text: s ? summaryText(l, st.name, s) : T(l, "సారాంశం ఇప్పుడు రాలేదు.", "सारांश अभी नहीं मिला।", "Could not get the summary now.") }];
  }
  const kb = KB_CMD.exec(said);
  if (kb) {
    if (st.role !== "owner") return [{ text: T(l, "జ్ఞానం చేర్చడం యజమానికి మాత్రమే.", "ज्ञान जोड़ना सिर्फ़ मालिक के लिए है।", "Only the owner can add knowledge.") }];
    const body = kb[2]!.trim();
    if (hasMedicineWord(body)) return [{ text: guardReply(l, body) }];
    const ok = await ops.addKb(st.biz, m.from, kb[1]!.toLowerCase(), kb[1]!.toLowerCase(), body.slice(0, 600)).catch(() => false);
    return [{ text: ok ? T(l, "చేర్చాను.", "जोड़ दिया।", "Added.") : T(l, "చేర్చలేకపోయాను.", "जोड़ नहीं सका।", "Could not add.") }];
  }
  const p = parseStaffReport(said);
  if (!p.ok) {
    const msg = p.why === "medicine" ? T(l, "మందులకు సంబంధించిన నమోదులు WhatsApp లో చేయము. పేజీలో చేయండి.", "दवाओं से जुड़ी एंट्री WhatsApp पर नहीं होती। पेज पर करें।", "Medicine-related entries are not taken on WhatsApp. Please use the page.")
      : p.why === "amount" ? T(l, "ఎంత మొత్తం? మొత్తంతో కలిపి మళ్ళీ చెప్పండి.", "कितनी रकम? रकम के साथ फिर बताइए।", "How much? Please say it again with the amount.")
      : T(l, "ఖర్చు, వసూలు లేదా సమస్య చెప్పండి. ఉదా: పాల ఖర్చు 500.", "खर्च, वसूली या समस्या बताइए। जैसे: दूध खर्च 500।", "Say an expense, collection or issue. Example: milk expense 500.");
    return [{ text: msg }];
  }
  await save({ ...st, step: "report", report: p.r, again: false, turns: st.turns + 1 });
  return [{ text: readBack(l, p.r) }];
}

/** Words for the audio reply: no links, no emoji, one clear chunk of at most ~280 characters (cut at a sentence end). */
export function spokenText(text: string, max = 280): string {
  const t = text.replace(/https?:\/\/\S+/g, "").replace(/[\u{1F000}-\u{1FFFF}☀-➿️]/gu, "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("?"), cut.lastIndexOf("।"), cut.lastIndexOf("\n"));
  return (end > 60 ? cut.slice(0, end + 1) : cut).trim();
}
