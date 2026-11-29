// "Use Fingertip on WhatsApp" page text and helpers (WhatsApp Phase 1).
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** "919876543210" → "…3210" (the full number is never shown). */
export const maskNumber = (n: string) => (n.length > 4 ? `…${n.slice(-4)}` : "…");

/** One-tap link that opens WhatsApp to the bot with "LINK 123456" typed in. */
export function linkMessageUrl(botNumber: string, code: string): string {
  return `https://wa.me/${botNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`LINK ${code}`)}`;
}

/** Days a fresh link is shown on the home screen, so a link the person did not make is noticed. */
export const RECENT_LINK_DAYS = 7;

/** True when the link was made within RECENT_LINK_DAYS (and not in the future). */
export function isRecentLink(linkedAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!linkedAt) return false;
  const at = Date.parse(linkedAt);
  if (Number.isNaN(at)) return false;
  const age = now.getTime() - at;
  return age >= -60_000 && age <= RECENT_LINK_DAYS * 86_400_000;
}

export const waLinkUi = {
  neverShare: p(
    "Never tell this code to anyone — not the shop, not a caller, not a message. Anyone who sends it from their WhatsApp can open your pages and save files as you.",
    "ఈ కోడ్‌ను ఎవరికీ చెప్పకండి — షాప్‌కు కాదు, ఫోన్ చేసినవారికి కాదు, సందేశానికి కాదు. దాన్ని వారి వాట్సాప్ నుండి పంపిన ఎవరైనా మీ పేజీలు తెరవగలరు, మీ పేరుతో ఫైళ్లు సేవ్ చేయగలరు.",
  ),
  recentLinked: p("WhatsApp was linked to your account", "మీ ఖాతాకు వాట్సాప్ లింక్ అయింది"),
  notYou: p(
    "Not you? Unlink it now.",
    "మీరు చేయలేదా? ఇప్పుడే లింక్ తీసివేయండి.",
  ),
  manage: p("Check or unlink", "చూడండి లేదా తీసివేయండి"),
  title: p("Use Bharose AI on WhatsApp", "వాట్సాప్‌లో భరోసే AI వాడండి"),
  intro: p(
    "Link your WhatsApp once. Then send Hi to Bharose AI: pick your role, open your menu, and the links it sends open your pages already signed in. You can also save links, notes and everyday papers to Bharose AI Store.",
    "మీ వాట్సాప్‌ను ఒకసారి లింక్ చేయండి. తర్వాత భరోసే AI కి Hi పంపండి: మీ పాత్ర ఎంచుకుని మెనూ తెరవండి; అది పంపే లింకులు మీ పేజీలను సైన్ ఇన్ అయి ఉన్నట్టే తెరుస్తాయి. లింకులు, నోట్స్, రోజువారీ పత్రాలను భరోసే AI స్టోర్‌లో సేవ్ చేయవచ్చు కూడా.",
  ),
  linkedAs: p("Linked WhatsApp number", "లింక్ అయిన వాట్సాప్ నంబర్"),
  notLinked: p("No WhatsApp number linked yet.", "ఇంకా ఏ వాట్సాప్ నంబర్ లింక్ కాలేదు."),
  getCode: p("Get my link code", "నా లింక్ కోడ్ తీసుకోండి"),
  yourCode: p("Your code (valid 10 minutes)", "మీ కోడ్ (10 నిమిషాలు చెల్లుతుంది)"),
  sendCode: p("Send the code on WhatsApp", "కోడ్‌ను వాట్సాప్‌లో పంపండి"),
  sendHint: p(
    "This opens WhatsApp with “LINK” and your code typed in. Send it from the phone number you want to link.",
    "ఇది “LINK” మరియు మీ కోడ్‌తో వాట్సాప్ తెరుస్తుంది. మీరు లింక్ చేయాలనుకునే నంబర్ నుండి పంపండి.",
  ),
  newCode: p("Get a new code", "కొత్త కోడ్ తీసుకోండి"),
  check: p("I sent it — check", "పంపాను — చూడండి"),
  unlink: p("Unlink WhatsApp", "వాట్సాప్ లింక్ తీసివేయండి"),
  confirmUnlink: p(
    "Unlink this WhatsApp number? Messages from it will no longer reach your account.",
    "ఈ వాట్సాప్ నంబర్ లింక్ తీసివేయాలా? దాని నుండి సందేశాలు మీ ఖాతాకు చేరవు.",
  ),
  failed: p(
    "Could not do that. Check your internet and try again.",
    "అది చేయలేకపోయాం. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
  whatTitle: p("What you can send", "మీరు ఏమి పంపవచ్చు"),
  whatHi: p(
    "Hi — your role menu; tap a row and the reply link opens that page, already signed in",
    "Hi — మీ పాత్ర మెనూ; ఒక వరుస నొక్కితే జవాబులోని లింక్ ఆ పేజీని సైన్ ఇన్ అయి తెరుస్తుంది",
  ),
  whatPhoto: p(
    "A photo or PDF of an everyday paper (bill, warranty, ID) — saved to your Bharose AI Store. Health papers (prescriptions, reports) are kept only on the page, never on WhatsApp.",
    "రోజువారీ పత్రం (బిల్లు, వారంటీ, ID) ఫోటో లేదా PDF — మీ భరోసే AI స్టోర్‌లో సేవ్. ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్లు, రిపోర్టులు) పేజీలో మాత్రమే, వాట్సాప్‌లో ఎప్పుడూ కాదు.",
  ),
  whatForward: p(
    "Forward any link or message (YouTube, Instagram, Maps, a note…) — saved to Bharose AI Store → Customer vault; reply a number to choose its category",
    "ఏ లింక్ లేదా సందేశాన్నైనా ఫార్వర్డ్ చేయండి (YouTube, Instagram, Maps, నోట్…) — Bharose AI Store → Saved లో సేవ్; విభాగం కోసం సంఖ్య పంపండి",
  ),
  whatShop: p("SHOP — make your own shop with photos and prices; MYSHOP — see what customers asked for", "SHOP — ఫోటోలు, ధరలతో మీ సొంత షాప్ చేయండి; MYSHOP — కస్టమర్లు అడిగినవి చూడండి"),
  whatMedicine: p(
    "Medicine orders, bills and reminders happen only on the page — WhatsApp does not allow them in chat.",
    "మందుల ఆర్డర్లు, బిల్లులు, రిమైండర్లు పేజీలో మాత్రమే — వాట్సాప్ చాట్‌లో వాటిని అనుమతించదు.",
  ),
  whatUnlink: p(
    "UNLINK — remove the link from WhatsApp",
    "UNLINK — వాట్సాప్ నుండి లింక్ తీసివేయండి",
  ),
  privacy: p(
    "Only the linked number can act for you, and only as you could on the page. Photos you send are never read by AI. Messages pass through WhatsApp (Meta).",
    "లింక్ అయిన నంబర్ మాత్రమే మీ తరఫున పనిచేస్తుంది, పేజీలో మీరు చేయగలిగినంత మాత్రమే. మీరు పంపే ఫోటోలను ఏ AI చదవదు. సందేశాలు వాట్సాప్ (Meta) ద్వారా వెళ్తాయి.",
  ),
};
