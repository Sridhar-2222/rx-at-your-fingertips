// Free / Premium plan per business (owner, 20 Nov 2026: "Start premium"). The plan lives in the database
// (my_business_plan, list_business_plans, set_business_plan); premium is switched on by the platform owner for now.
const p = (en: string, te: string) => ({ en, te });

export type Plan = "free" | "premium";

/** Monthly price shown to shops; null until the owner chooses one. */
export const PREMIUM_PRICE_INR: number | null = null;

export const priceText = (price: number | null = PREMIUM_PRICE_INR) =>
  price === null ? p("Price to be set", "ధర త్వరలో") : p(`₹${price} a month`, `నెలకు ₹${price}`);

/** A date typed as YYYY-MM-DD, or null for "no end date". Throws nothing; bad text gives undefined. */
export function parseUntil(text: string): string | null | undefined {
  const t = text.trim();
  if (!t) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return undefined;
  const d = new Date(`${t}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== t ? undefined : t;
}

export const planUi = {
  title: p("Plans: Free or Premium for each business", "ప్లాన్లు: ప్రతి వ్యాపారానికి ఉచితం లేదా ప్రీమియం"),
  free: p("Free", "ఉచితం"),
  premium: p("Premium", "ప్రీమియం"),
  until: p("Premium until (empty = no end)", "ప్రీమియం గడువు (ఖాళీ = గడువు లేదు)"),
  makePremium: p("Make Premium", "ప్రీమియం చేయండి"),
  makeFree: p("Make Free", "ఉచితం చేయండి"),
  saved: p("Saved", "సేవ్ అయింది"),
  failed: p("Could not save. Check the internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి."),
  badDate: p("Use a date like 2026-12-31, or leave it empty.", "2026-12-31 లాంటి తేదీ ఇవ్వండి, లేదా ఖాళీగా వదలండి."),
  premiumCount: p("Premium businesses", "ప్రీమియం వ్యాపారాలు"),
};
