// v18 scam guard (owner decision 26 Nov 2026): find signal words in an incoming message. The database
// (wa_guard_check) decides whether the number is flagged: only a NEW, unlinked number not on the owner's reply list
// is flagged for these words, and any untrusted number for flooding. Nothing here stores or logs the text.
// Words are kept narrow so ordinary auto, shop and Seva messages (prices, places, "bank" as a destination) pass.

export type Signal = "link" | "otp" | "money" | "bank";

const LINK = /https?:\/\/|\bwww\.|\bwa\.me\/|\bbit\.ly\/|\b[a-z0-9-]{2,}\.(com|in|net|org|xyz|top|link|info|site|online|click|live|io|co|me|ly)(\/|\b)/i;
const OTP = /\botp\b|ఓటీపీ|ఓటిపి|ओटीपी|verification code|one[ -]?time (password|code)/i;
const MONEY = /\b(upi|gpay|google ?pay|phone ?pe|paytm)\b|send (the )?money|money transfer|transfer (the )?(money|amount)|\brefund\b|\blottery\b|\bprize\b|cash ?back|డబ్బులు పంప|పైసలు పంప|पैसे भेज/i;
const BANK = /bank (account|details)|account (no\b|number)|a\/c (no\b|number)|\bifsc\b|\bcvv\b|card (no\b|number)|\bkyc\b|atm pin|బ్యాంక్ (ఖాతా|వివరాలు)|ఖాతా నంబర్|बैंक (खाता|डिटेल)/i;

/** Signal words in a message (text plus any photo caption). Order: link, otp, money, bank. */
export function signalsOf(text: string): Signal[] {
  const t = String(text ?? "").slice(0, 5000);
  const out: Signal[] = [];
  if (LINK.test(t)) out.push("link");
  if (OTP.test(t)) out.push("otp");
  if (MONEY.test(t)) out.push("money");
  if (BANK.test(t)) out.push("bank");
  return out;
}

/** wa_guard_check answers: held means nothing is done for, or sent to, this number until the owner clears it. */
export const isHeldStatus = (s: string | null | undefined) => s === "flagged" || s === "blocked";
