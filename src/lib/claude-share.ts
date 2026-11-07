// Per-shop monthly share of the paid Claude reader (owner request 7 Nov 2026). The count and the limits live in
// the database (claim_claude_read, my_claude_read_share, list_claude_read_shares, set_claude_read_limit).
const p = (en: string, te: string) => ({ en, te });

export const DEFAULT_SHARE = 500;
export const MAX_SHARE = 100_000;

/** Products left this month; never below zero. */
export const shareLeft = (used: number, limit: number) => Math.max(0, limit - used);

/** A typed limit, or null when it is not a whole number from 0 to MAX_SHARE. */
export function parseShare(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,6}$/.test(t)) return null;
  const n = Number(t);
  return n <= MAX_SHARE ? n : null;
}

export const shareUi = {
  left: p("paid reads left this month for this shop", "ఈ నెల ఈ షాప్‌కు మిగిలిన చెల్లింపు చదువులు"),
  usedUp: p("This shop's paid reading share for this month is used up: choose Gemma or no cloud AI.", "ఈ నెల ఈ షాప్ చెల్లింపు చదవడం వాటా అయిపోయింది: Gemma లేదా క్లౌడ్ AI వద్దు ఎంచుకోండి."),
  title: p("Paid AI reading (OpenAI, Claude): each shop's monthly share", "చెల్లింపు AI చదవడం (OpenAI, Claude): ప్రతి షాప్ నెలవారీ వాటా"),
  hint: p(
    "All shops use your one paid credit (OpenAI or Anthropic). Each shop may read up to its limit each month (India time); 0 turns paid reading off for that shop. About ₹5 per 100 products.",
    "అన్ని షాపులు మీ ఒకే చెల్లింపు క్రెడిట్ (OpenAI లేదా Anthropic) వాడతాయి. ప్రతి షాప్ నెలకు తన పరిమితి వరకు చదవవచ్చు (భారత కాలం); 0 అంటే ఆ షాప్‌కు చెల్లింపు చదవడం ఆపు. 100 ఉత్పత్తులకు సుమారు ₹5.",
  ),
  used: p("used", "వాడినవి"),
  limit: p("Monthly limit", "నెలవారీ పరిమితి"),
  save: p("Save", "సేవ్"),
  saved: p("Saved", "సేవ్ అయింది"),
  bad: p("Enter a whole number from 0 to 100000.", "0 నుండి 100000 వరకు పూర్ణ సంఖ్య ఇవ్వండి."),
  failed: p("Could not save. Check the internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి."),
  total: p("All shops this month", "ఈ నెల అన్ని షాపులు"),
};
