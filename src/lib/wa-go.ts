// Signed-in hand-off links from the WhatsApp bot (owner, 29 Nov 2026, plan B: the bot is the menu; every task opens
// the ONE main app already signed in as the WhatsApp number). The bot makes a one-time 10-minute code with
// wa_go_create; /go/<code> uses it once (server /api/go → wa_go_claim) and opens the screen. Pure rules here.

import { isRole, ROLE_IDS, type RoleId } from "./role-vault";

/** Screens a hand-off link may open. Keep in step with the newest wa_go_path_ok() migration (a test checks). */
export const GO_PATHS = [
  "/pharmacy",
  "/purchase-invoice",
  "/sales-bill",
  "/business-app",
  "/gst-books",
  "/gst-purchase",
  "/stock-book",
  "/today",
  "/orders",
  "/shortages",
  "/photo-pilot",
  "/my-health",
  "/my-records",
  "/my-day",
  "/medicine-times",
  "/appointments",
  "/vault",
  "/vault/saved",
  "/vault/documents",
  "/vault/shops",
  "/p",
  // Vault role buttons (src/lib/role-vault.ts RoleTo) that were not listed yet (owner, 29 Nov 2026: the Vault is
  // every role's tool, opened from the bot).
  "/chemist",
  "/doctor",
  "/hospital",
  "/hospital-desk",
  "/patient-register",
  "/patient-orders",
  "/my-shops",
  "/transport",
  "/customer-app",
  "/gst-invoice",
  // Owner's Google Drive page for the Sanatana AI library (owner only; the page itself checks the owner).
  "/sanatana-drive",
  // Chemist AI in the bot (owner, 5 Dec 2026): the Rx Desk workspace; owner or employee home comes from shop membership.
  "/rx-desk",
  // Jobs on the app page (owner, 6 Dec 2026): job seeker and employer work pages.
  "/work",
  "/work/me",
  "/work/hire",
  "/jobzone",
  "/screens",
  "/circles",
  "/temple/space",
] as const;
export type FixedGoPath = (typeof GO_PATHS)[number];

/** Each role's Vault page, /vault/r/<role>. The database allows the same roles (a test checks). */
export const GO_VAULT_ROLES = ROLE_IDS;
export type GoPath = FixedGoPath | `/vault/r/${RoleId}`;
export const goVaultRole = (p: unknown): RoleId | null => {
  const m = typeof p === "string" ? /^\/vault\/r\/([a-z]+)$/.exec(p) : null;
  return m && isRole(m[1]) ? m[1] : null;
};

export const goPathOk = (p: unknown): p is GoPath =>
  typeof p === "string" && ((GO_PATHS as readonly string[]).includes(p) || goVaultRole(p) !== null);
/** The code the database makes: 18 random bytes as URL-safe base64 = 24 characters. */
export const validGoCode = (c: unknown): c is string =>
  typeof c === "string" && /^[A-Za-z0-9_-]{24}$/.test(c);

export const BOT_NUMBER = "917842449808";
export const backToWhatsApp = () => `https://wa.me/${BOT_NUMBER}`;

/**
 * A WhatsApp-only account has a phone and no email, but the sign-in token can only be made for an email.
 * It gets this fixed address once (confirmed by the server, never mailed, not a real inbox).
 */
export const GO_EMAIL_DOMAIN = "wa.rxfingertip.invalid";
export const goEmail = (userId: string) => `wa-${userId.toLowerCase()}@${GO_EMAIL_DOMAIN}`;
export const isGoEmail = (email: string | null | undefined) =>
  !!email && email.toLowerCase().endsWith(`@${GO_EMAIL_DOMAIN}`);

/** sessionStorage mark: this tab came from WhatsApp, so pages show "Back to WhatsApp". */
export const FROM_WA_KEY = "rxf-from-wa";

/** need_pin: the person already made their own PIN, so the link asks it first (owner, 17 Dec 2026). The link is used
 *  only after the right PIN; number_end is the last 4 digits of their WhatsApp number, shown masked. */
export type GoNeedPin = { ok: false; need_pin: true; number_end: string | null; problem?: "wrong" | "locked" };
export type GoAnswer =
  { ok: true; token_hash: string; path: GoPath } | { ok: false; error: GoError } | GoNeedPin;
export const isNeedPin = (a: GoAnswer | null): a is GoNeedPin => !!a && !a.ok && "need_pin" in a && a.need_pin === true;
/** "••••3210" for the PIN screen; never the whole number. */
export const maskedNumber = (end: string | null) => (end && /^[0-9]{4}$/.test(end) ? `••••${end}` : "");
export type GoError = "bad_code" | "used_or_expired" | "not_set_up" | "account" | "server";

export const goText = {
  opening: { te: "తెరుస్తున్నాం…", en: "Opening…" },
  expired: {
    te: "ఈ లింక్ పాతది లేదా ఇప్పటికే వాడారు. WhatsApp కి వెళ్లి మెనూలో మళ్ళీ నొక్కండి.",
    en: "This link is old or already used. Go back to WhatsApp and tap the menu again.",
  },
  failed: {
    te: "ఇప్పుడు తెరవలేకపోయాం. కాసేపాగి మళ్ళీ ప్రయత్నించండి.",
    en: "Could not open it now. Please try again in a little while.",
  },
  tryAgain: { te: "మళ్ళీ ప్రయత్నించండి", en: "Try again" },
  back: { te: "← WhatsApp కి వెళ్ళండి", en: "← Back to WhatsApp" },
  pinTitle: { te: "మీ PIN టైప్ చేయండి", en: "Enter your PIN" },
  pinWrong: { te: "PIN తప్పు. మళ్ళీ ప్రయత్నించండి.", en: "Wrong PIN. Try again." },
  pinLocked: { te: "చాలా సార్లు తప్పు. 15 నిమిషాల తర్వాత ప్రయత్నించండి.", en: "Too many tries. Try again in 15 minutes." },
  forgotPin: { te: "PIN మర్చిపోయారా? కొత్తది పెట్టుకోండి", en: "Forgot PIN? Make a new one" },
  open: { te: "తెరవండి", en: "Open" },
} as const;

/** What the /go page shows for an answer from /api/go. A failed claim ALWAYS stays on this page with a message and the
 *  Back-to-WhatsApp button (never a redirect to another role's page, never a loop); only ok answers continue to sign-in. */
export function goView(a: GoAnswer | null, codeIsValid: boolean): { kind: "continue" } | { kind: "pin" } | { kind: "message"; error: GoError; canRetry: boolean } {
  if (!codeIsValid) return { kind: "message", error: "bad_code", canRetry: false };
  if (!a) return { kind: "message", error: "server", canRetry: true };
  if (a.ok) return { kind: "continue" };
  if (isNeedPin(a)) return { kind: "pin" };
  return { kind: "message", error: a.error, canRetry: goCanRetry(a.error) };
}

/** Only a network/server failure before the claim is worth another tap; a used or expired code never is. */
export function goCanRetry(e: GoError): boolean { return e === "server" || e === "not_set_up"; }

export function goErrorText(e: GoError) {
  return e === "bad_code" || e === "used_or_expired" ? goText.expired : goText.failed;
}
