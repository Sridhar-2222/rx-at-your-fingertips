// Business talk page (owner, 6 Dec 2026). Builds a Desk from what the owner saved for ONE business (bz_kb rows read by
// biz_talk_read). Same rules as the WhatsApp chat: answers only from saved text, no AI, nothing guessed, no health advice.
import type { Desk, Lang, Topic } from "@/lib/talk-desk";

export type KbRow = { topic: string; title: string; body: string; keywords: string[] };
/** live: does this business take live calls (bz_businesses.live_voice; absent before 20261207120000 is applied). */
export type BizRead = { name: string; kind: string; kb: KbRow[]; live?: boolean };

const TOPIC_WORDS: Record<"hours" | "location" | "price" | "contact", RegExp> = {
  hours: /\b(time|timing|timings|hours|open|opening|close|closing|when|sunday|holiday)\b|టైమింగ్|టైమింగ్స్|టైమ్|సమయం|సమయాలు|సమయాల|వేళలు|అందుబాటు|ఓపీ|ఎప్పుడు|తెరుస్తారు|samayam|samayalu|eppudu|availability|మూసి|ఆదివారం|సెలవు/i,
  location: /\b(where|address|location|map|route|direction|directions|near|landmark)\b|ఎక్కడ|ఎక్కడుంది|చిరునామా|అడ్రస్|ekkada|chirunama|మ్యాప్|దారి/i,
  price: /\b(price|cost|rate|rates|charge|charges|fee|fees|how much|tariff)\b|ధర|ధరలు|రేటు|రేట్లు|ఎంత|ఛార్జ్|ఫీజు|ఫీజులు|కన్సల్టేషన్|feez|entha|enta|dhara/i,
  contact: /\b(phone|number|call|contact|whatsapp|email)\b|నంబర్|నెంబర్|ఫోన్|సంప్రదించ/i,
};
export const HEALTH = /tablet|medicine|dose|drug|prescription|మాత్ర|మందు|టాబ్లెట్|ప్రిస్క్రిప్షన్/i;
export const EMERGENCY = /emergenc|accident|chest pain|bleed|unconscious|ఎమర్జెన్సీ|ప్రమాదం|ఛాతీ నొప్పి|అత్యవసర|108/i;
export const CALLBACK = /call me back|callback|call back|feedback|కాల్ బ్యాక్|కాల్‌బ్యాక్|ఫీడ్‌బ్యాక్|ఫీడ్ బ్యాక్|తిరిగి కాల్/i;

const pair = (en: string, te: string) => ({ en, te });

export function deskFromKb(word: string, r: BizRead): Desk {
  const topics: Topic[] = [
    { id: "emergency", words: EMERGENCY, say: pair("If this is an emergency, call 108 right away. I cannot give medical advice.", "ఇది ఎమర్జెన్సీ అయితే వెంటనే 108 కి కాల్ చేయండి. నేను వైద్య సలహా ఇవ్వలేను.") },
    { id: "health", words: HEALTH, say: pair("I cannot talk about medicines or health details here. Please ask the doctor.", "ఇక్కడ మందులు, ఆరోగ్య వివరాల గురించి చెప్పలేను. దయచేసి డాక్టర్‌ను అడగండి.") },
  ];
  for (const t of ["price", "hours", "location", "contact"] as const) {
    const rows = r.kb.filter((k) => k.topic === t);
    if (!rows.length) continue;
    const text = rows.map((k) => k.body).join(" ");
    topics.push({ id: t, words: TOPIC_WORDS[t], say: pair(text, text) });
  }
  for (const k of r.kb.filter((x) => !(x.topic in TOPIC_WORDS))) {
    const kws = [k.title, ...k.keywords].map((w) => w.trim().toLowerCase()).filter((w) => w.length >= 2);
    if (!kws.length) continue;
    const esc = kws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    topics.push({ id: `kb-${k.title}`, words: new RegExp(esc.join("|"), "i"), say: pair(k.body, k.body) });
  }
  topics.push({ id: "bye", words: /^(bye|thank|thanks|ok bye|stop)|ధన్యవాదాలు|సరే బై/i, say: pair("Thank you. Take care.", "ధన్యవాదాలు. జాగ్రత్తగా ఉండండి.") });
  const name = pair(r.name, r.name);
  return {
    id: word,
    name,
    hello: pair(`Namaste. This is ${r.name}. Ask about timings, address, fees or services, or say call me back. Please do not share health details.`,
      `నమస్తే. ఇది ${r.name}. సమయాలు, చిరునామా, ఫీజులు, సేవల గురించి అడగండి, లేదా "కాల్ బ్యాక్" అని చెప్పండి. ఆరోగ్య వివరాలు చెప్పవద్దు.`),
    fallback: pair("Sorry, I do not have that. You can ask about timings, address, fees, or say call me back.", "క్షమించండి, ఆ వివరం నా దగ్గర లేదు. సమయాలు, చిరునామా, ఫీజుల గురించి అడగండి, లేదా కాల్ బ్యాక్ అని చెప్పండి."),
    topics,
  };
}

export type CallbackCheck = { ok: true; name: string; address: string; phone: string } | { ok: false; why: "name" | "number" | "health" };
export function checkCallback(name: string, address: string, phone: string): CallbackCheck {
  const n = name.trim(), a = address.trim();
  let p = phone.replace(/\D/g, "");
  if (p.length === 12 && p.startsWith("91")) p = p.slice(2);
  if (HEALTH.test(n) || HEALTH.test(a)) return { ok: false, why: "health" };
  if (n.length < 2 || n.length > 60) return { ok: false, why: "name" };
  if (!/^[6-9]\d{9}$/.test(p)) return { ok: false, why: "number" };
  return { ok: true, name: n, address: a.slice(0, 120), phone: p };
}
