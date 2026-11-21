// Send a short text through the phone's Share list (the person picks the app); without one, copy it (Rule 00:
// prescriptions, bills and medicine lists are never pushed into WhatsApp by the app).
// The person chooses the contact; nothing is sent by the app itself.
export async function shareText(text: string): Promise<"shared" | "copied" | "cancelled"> {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({ text });
      return "shared";
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return "cancelled";
  }
  try { await navigator.clipboard?.writeText(text); } catch { /* nothing more to do */ }
  return "copied";
}

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });
const APP = "https://rx-fingertip.lovable.app";

/** Invitation for a new staff member (owner, 8 Nov 2026). Staff must have an account before the owner can add them. */
export function staffInvite(shop: string, lang: "en" | "te"): string {
  return lang === "te"
    ? `${shop} బృందంలో చేరండి — Rx Fingertip.\n1. ${APP}/auth తెరవండి\n2. మీ ఈమెయిల్‌తో ఖాతా తెరవండి (కోడ్ ఈమెయిల్‌కి వస్తుంది)\n3. ఆ ఈమెయిల్‌ను నాకు పంపండి; నేను మిమ్మల్ని షాప్‌లో చేరుస్తాను.\n4. తర్వాత హోమ్‌లో \"పాస్‌వర్డ్ పెట్టండి\" నొక్కండి; అప్పటి నుండి ఈమెయిల్ + పాస్‌వర్డ్‌తో సైన్ ఇన్.`
    : `Join the ${shop} team on Rx Fingertip.\n1. Open ${APP}/auth\n2. Sign up with your email (a code comes by email)\n3. Send me that email; I will add you to the shop.\n4. Then tap \"Set a password\" on the home screen; after that sign in with email + password.`;
}
/** After adding: tells the staff member they are in and how to open it. */
export function staffAdded(shop: string, email: string, lang: "en" | "te"): string {
  return lang === "te"
    ? `మిమ్మల్ని Rx Fingertip లో ${shop} కి చేర్చాను. ${APP}/auth తెరిచి ${email} తో సైన్ ఇన్ చేయండి (మొదటిసారి ఈమెయిల్ కోడ్, తర్వాత పాస్‌వర్డ్ పెట్టండి).`
    : `You are added to ${shop} on Rx Fingertip. Open ${APP}/auth and sign in with ${email} (Email code the first time, then set a password for quick sign-in).`;
}

export const shareUi = {
  inviteStaff: p("Invite staff on WhatsApp", "WhatsAppలో సిబ్బందిని ఆహ్వానించండి"),
  sendSignIn: p("Send sign-in steps", "సైన్-ఇన్ వివరాలు పంపండి"),
  share: p("Share", "షేర్"),
};
