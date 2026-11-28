// WhatsApp scam guard, owner's view (owner decision 26 Nov 2026; database 20261126183000_wa_guard, bot v18 guard.ts).
// The list is shared: the bot flags numbers into it, the owner reviews them here. Nothing is sent to a flagged or
// blocked number until the owner taps Clear. Only reason words are kept, never the message text.

const p = (en: string, te: string) => ({ en, te });

export type GuardStatus = "flagged" | "blocked" | "cleared";
export type GuardReason = "link" | "otp" | "money" | "bank" | "flood" | "owner";
export type GuardRow = {
  number: string; status: GuardStatus; reasons: GuardReason[]; source: "bot" | "owner"; hits: number;
  first_at: string; last_at: string; reviewed_at: string | null; note: string | null; last_message_at: string | null;
};

export const guardUi = {
  title: p("Flagged numbers", "అనుమానిత నంబర్లు"),
  none: p("No flagged numbers", "అనుమానిత నంబర్లు లేవు"),
  clear: p("Clear", "సరే, జవాబివ్వు"),
  block: p("Block", "బ్లాక్"),
  flag: p("Flag", "ఫ్లాగ్"),
  add: p("Block a number", "నంబర్ బ్లాక్ చేయి"),
  phone: p("Phone", "ఫోన్"),
  note: p("Note", "నోట్"),
  times: p("times", "సార్లు"),
  cleared: p("Cleared", "క్లియర్"),
  done: p("Saved", "సేవ్ అయింది"),
  failed: p("Could not save. Try again.", "సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి."),
  badPhone: p("Check the phone number", "ఫోన్ నంబర్ చూడండి"),
};

export const STATUS_UI: Record<GuardStatus, { en: string; te: string; tone: string }> = {
  flagged: { en: "⚠️ Waiting for you", te: "⚠️ మీ కోసం వేచి ఉంది", tone: "bg-amber-100 text-amber-900" },
  blocked: { en: "⛔ Blocked", te: "⛔ బ్లాక్", tone: "bg-red-100 text-red-900" },
  cleared: { en: "✅ Cleared", te: "✅ క్లియర్", tone: "bg-green-100 text-green-900" },
};

export const REASON_UI: Record<GuardReason, { en: string; te: string }> = {
  link: p("sent a link", "లింక్ పంపారు"),
  otp: p("asked for OTP", "ఓటీపీ అడిగారు"),
  money: p("money / UPI words", "డబ్బు / UPI మాటలు"),
  bank: p("bank / card details", "బ్యాంక్ / కార్డ్ వివరాలు"),
  flood: p("too many messages", "చాలా మెసేజ్‌లు"),
  owner: p("added by you", "మీరు చేర్చారు"),
};

/** Reason words in the person's language, joined. Unknown words are dropped. */
export function reasonText(reasons: readonly string[], lang: "en" | "te"): string {
  return reasons.filter((r): r is GuardReason => r in REASON_UI).map((r) => REASON_UI[r][lang]).join(" · ");
}

/** Same rule as the database: 10 digits get 91 in front; 6-15 digits in all. Returns null when it cannot be a number. */
export function guardNumber(raw: string): string | null {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 10) d = "91" + d;
  return /^[0-9]{6,15}$/.test(d) ? d : null;
}

/** Waiting first, then blocked, then cleared; newest first inside each. */
export function sortGuard(rows: readonly GuardRow[]): GuardRow[] {
  const rank: Record<GuardStatus, number> = { flagged: 0, blocked: 1, cleared: 2 };
  return [...rows].sort((a, b) => rank[a.status] - rank[b.status] || Date.parse(b.last_at) - Date.parse(a.last_at));
}
