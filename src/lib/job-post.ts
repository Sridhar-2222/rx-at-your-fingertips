// Employer "voice job posting" (owner job card, 2 Dec 2026). The page collects the four answers the chat's POST JOB
// asks for (role → place → pay → details, whatsapp/smooth-responder-v36/wajobs.ts) by voice or typing, checks them by
// the chat's own rules (no phone numbers, no links, never asking workers for money), then opens POST JOB in WhatsApp
// with each answer one tap from copying. Tests: job-post.test.ts.
export type Draft = { role: string; place: string; pay: string; details: string };
export const STEPS: { k: keyof Draft; te: string; en: string; max: number }[] = [
  { k: "role", te: "ఏ పని?", en: "Which work?", max: 40 },
  { k: "place", te: "ఎక్కడ?", en: "Where?", max: 40 },
  { k: "pay", te: "జీతం ఎంత?", en: "Pay?", max: 30 },
  { k: "details", te: "ఇంకా వివరాలు", en: "More details", max: 300 },
];
const PHONE = /\d[\d\s-]{8,}\d/;
const LINK = /https?:\/\/|www\.|\.com\b/i;
const FEE = /(registration|deposit|advance)\s*(fee|amount|money)?|ఫీజు|డిపాజిట్|అడ్వాన్స్\s*కట్ట/i;

/** The first problem with a draft, or null when it can go to the chat. */
export function draftProblem(d: Draft): string | null {
  for (const s of STEPS.slice(0, 3)) if (!d[s.k].trim()) return `${s.te} · ${s.en}`;
  const all = `${d.role} ${d.place} ${d.pay} ${d.details}`;
  if (PHONE.test(all)) return "ఫోన్ నంబర్ వద్దు · No phone numbers";
  if (LINK.test(all)) return "లింకులు వద్దు · No links";
  if (FEE.test(all)) return "పనివారి నుంచి డబ్బు అడగకూడదు · Never ask workers for money";
  return null;
}
export const tidy = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);
