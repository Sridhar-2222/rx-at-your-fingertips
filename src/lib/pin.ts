// PIN sign-in rules (owner, 7 Dec 2026: "Create PIN after entry and use it always"). Mirrors SQL wa_pin_ok.
export const PIN_PHONE_KEY = "rxf-pin-phone";
const WEAK = ["0000","1111","2222","3333","4444","5555","6666","7777","8888","9999","1234","4321"];
export const pinOk = (p: string) => /^[0-9]{4}$/.test(p) && !WEAK.includes(p);
/** Indian 10-digit numbers get 91 in front; spaces, + and - are dropped. */
export function waNumber(s: string): string | null {
  const d = s.replace(/[^0-9]/g, "");
  const n = d.length === 10 ? `91${d}` : d.length === 11 && d.startsWith("0") ? `91${d.slice(1)}` : d;
  return /^[0-9]{11,15}$/.test(n) ? n : null;
}
export const pinText = {
  setTitle: { te: "మీ 4 అంకెల PIN పెట్టుకోండి", en: "Set your 4-digit PIN" },
  setNote: { te: "ఇక ఎప్పుడైనా మీ WhatsApp నంబర్ + ఈ PIN తో నేరుగా లోపలికి రావచ్చు.", en: "From now on, your WhatsApp number + this PIN lets you straight in." },
  again: { te: "మళ్లీ అదే PIN", en: "Same PIN again" },
  weak: { te: "1234, 0000 లాంటివి వద్దు. వేరే 4 అంకెలు.", en: "Not 1234, 0000 etc. Pick other 4 digits." },
  mismatch: { te: "రెండు PIN లు ఒకటి కాదు.", en: "The two PINs do not match." },
  save: { te: "PIN సేవ్ చేయండి", en: "Save PIN" },
  later: { te: "తర్వాత", en: "Later" },
  enterTitle: { te: "WhatsApp నంబర్ + PIN", en: "WhatsApp number + PIN" },
  phone: { te: "WhatsApp నంబర్", en: "WhatsApp number" },
  pin: { te: "PIN", en: "PIN" },
  open: { te: "తెరవండి", en: "Open" },
  wrong: { te: "నంబర్ లేదా PIN తప్పు.", en: "Number or PIN is wrong." },
  locked: { te: "చాలా సార్లు తప్పు. 15 నిమిషాల తర్వాత ప్రయత్నించండి.", en: "Too many tries. Try again in 15 minutes." },
  noPin: { te: "ఈ నంబర్‌కు ఇంకా PIN లేదు. WhatsApp లో Hi పంపి, తెరిచిన తర్వాత PIN పెట్టుకోండి.", en: "No PIN for this number yet. Send Hi on WhatsApp once, then set your PIN." },
  failed: { te: "ఇప్పుడు తెరవలేకపోయాం. మళ్లీ ప్రయత్నించండి.", en: "Could not open now. Try again." },
};
