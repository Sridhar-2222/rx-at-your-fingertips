// "Use Fingertip on WhatsApp" page text and helpers (WhatsApp Phase 1).
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** "919876543210" → "…3210" (the full number is never shown). */
export const maskNumber = (n: string) => (n.length > 4 ? `…${n.slice(-4)}` : "…");

/** One-tap link that opens WhatsApp to the bot with "LINK 123456" typed in. */
export function linkMessageUrl(botNumber: string, code: string): string {
  return `https://wa.me/${botNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`LINK ${code}`)}`;
}

export const waLinkUi = {
  title: p("Use Fingertip on WhatsApp", "వాట్సాప్‌లో Fingertip వాడండి"),
  intro: p(
    "Link your WhatsApp once. Then you can order medicines from your shop, save prescriptions and reports to your private vault, and contact your shop — by WhatsApp message.",
    "మీ వాట్సాప్‌ను ఒకసారి లింక్ చేయండి. తర్వాత వాట్సాప్ సందేశంతోనే మీ షాప్ నుండి మందులు ఆర్డర్ చేయవచ్చు, ప్రిస్క్రిప్షన్లు, రిపోర్టులు మీ ప్రైవేట్ వాల్ట్‌లో సేవ్ చేయవచ్చు, మీ షాప్‌ను సంప్రదించవచ్చు.",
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
  whatOrder: p(
    "ORDER Dolo 650 x2, Pan 40 — asks your shop for medicines (you confirm with YES)",
    "ORDER Dolo 650 x2, Pan 40 — మీ షాప్ నుండి మందుల అభ్యర్థన (YES తో నిర్ధారించండి)",
  ),
  whatPhoto: p(
    "A photo or PDF — saved to your private vault after you choose Prescription, Report or Other",
    "ఫోటో లేదా PDF — ప్రిస్క్రిప్షన్, రిపోర్ట్ లేదా ఇతరం ఎంచుకున్న తర్వాత మీ ప్రైవేట్ వాల్ట్‌లో సేవ్",
  ),
  whatShop: p("SHOP — your chemist shop's WhatsApp", "SHOP — మీ మెడికల్ షాప్ వాట్సాప్"),
  whatUnlink: p(
    "UNLINK — remove the link from WhatsApp",
    "UNLINK — వాట్సాప్ నుండి లింక్ తీసివేయండి",
  ),
  privacy: p(
    "Only the linked number can act for you, and only as you could in the app. Photos you send are never read by AI. Messages pass through WhatsApp (Meta).",
    "లింక్ అయిన నంబర్ మాత్రమే మీ తరఫున పనిచేస్తుంది, యాప్‌లో మీరు చేయగలిగినంత మాత్రమే. మీరు పంపే ఫోటోలను ఏ AI చదవదు. సందేశాలు వాట్సాప్ (Meta) ద్వారా వెళ్తాయి.",
  ),
  testMode: p(
    "Pilot: the WhatsApp service is in test mode, so replies reach only approved test numbers for now.",
    "పైలట్: వాట్సాప్ సేవ టెస్ట్ మోడ్‌లో ఉంది, కాబట్టి ప్రస్తుతం ఆమోదించిన టెస్ట్ నంబర్లకు మాత్రమే జవాబులు వస్తాయి.",
  ),
};
