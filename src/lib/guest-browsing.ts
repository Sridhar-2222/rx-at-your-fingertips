import { featureFromPath, FEATURE_ROLES, featuresFor } from "./features";
import { sliceGroups } from "./job-slices";
import { BIZ_ITEMS, bizItem, bizUi } from "./biz";
import { reachArea } from "./reach-home";
import { areaBenefit, itemBenefit, itemSearch } from "./benefit-navigation";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });
export const guestUi = {
  guest: p("Guest browsing", "అతిథిగా చూడండి"),
  private: p("Private records are hidden. Nothing entered here is saved or sent.", "ప్రైవేట్ రికార్డులు కనిపించవు. ఇక్కడ నమోదు చేసినవి దాచబడవు, పంపబడవు."),
  prompt: p("Sign in to save private records, submit orders or send messages. You can keep browsing without signing in.", "ప్రైవేట్ రికార్డులు దాచడానికి, ఆర్డర్లు లేదా సందేశాలు పంపడానికి లాగిన్ అవ్వండి. లాగిన్ లేకుండా చూడటం కొనసాగించవచ్చు."),
  signIn: p("Sign in", "లాగిన్"),
  continue: p("Continue browsing", "చూడటం కొనసాగించండి"),
  back: p("Back", "వెనక్కి"),
  apps: p("All apps", "అన్ని యాప్‌లు"),
  title: p("Explore this feature", "ఈ ఫీచర్ చూడండి"),
  details: p("Details", "వివరాలు"),
  photo: p("Choose photo or bill", "ఫోటో లేదా బిల్లు ఎంచుకోండి"),
  localPhoto: p("Photo stays on this page only; it is not uploaded or read by AI.", "ఫోటో ఈ పేజీలోనే ఉంటుంది; అప్‌లోడ్ కాదు, AI చదవదు."),
  remove: p("Remove photo", "ఫోటో తొలగించండి"),
  save: p("Save record", "రికార్డు దాచండి"),
  order: p("Submit order", "ఆర్డర్ పంపండి"),
  send: p("Send message", "సందేశం పంపండి"),
  change: p("Confirm changes", "మార్పులు నిర్ధారించండి"),
  reports: p("Sign in to see your shop's actual numbers.", "మీ షాప్ నిజమైన లెక్కల కోసం లాగిన్ అవ్వండి."),
  read: p("Open my private records", "నా ప్రైవేట్ రికార్డులు తెరవండి"),
  date: p("Date", "తేదీ"),
  quantity: p("Quantity", "పరిమాణం"),
  amount: p("Amount ₹", "మొత్తం ₹"),
  pharmacy: p("Rx Fingertip Care", "Rx ఫింగర్‌టిప్ కేర్"),
};

export type GuestAccess = "signed-in" | "guest" | "offline";
export function browsingAccess(decision: "allow" | "signin" | "offline"): GuestAccess {
  return decision === "allow" ? "signed-in" : decision === "offline" ? "offline" : "guest";
}
// Never mount account-bound screens merely because their URL is now browseable.
export function mayMountPrivateScreen(access: GuestAccess): boolean { return access === "signed-in"; }
export function guestAction(action: "save" | "order" | "message" | "mutation" | "read"): "sign-in" {
  switch (action) { case "save": case "order": case "message": case "mutation": case "read": return "sign-in"; }
}
export const guestInformationalPath = (path: string): boolean => path === "/features" || path.startsWith("/feature/");

const EXTRA: Record<string, T> = {
  "/pharmacy": guestUi.pharmacy,
  "/simple": p("Send shortage list / Add stock photo", "కొరత జాబితా పంపండి / స్టాక్ ఫోటో చేర్చండి"),
  "/vault/home": p("My Bharose Store", "నా భరోసే స్టోర్"),
  "/vault/documents": p("My documents", "నా పత్రాలు"),
  "/vault/saved": p("Saved links & notes", "దాచిన లింకులు & నోట్స్"),
  "/vault/save": p("Save to Bharose Store", "భరోసే స్టోర్‌లో దాచండి"),
  "/vault/ask": p("Ask about my Bharose Store", "నా భరోసే స్టోర్ గురించి అడగండి"),
  "/business-app": p("Business Bharose Store", "బిజినెస్ భరోసే స్టోర్"),
  "/customer-app": p("Customer Bharose Store", "కస్టమర్ భరోసే స్టోర్"),
  "/hospital-desk": p("Hospital desk", "ఆసుపత్రి డెస్క్"),
  "/biz": bizUi.business,
  "/welcome": p("My business", "నా వ్యాపారం"),
  "/set-password": p("Set password", "పాస్‌వర్డ్ పెట్టండి"),
  "/share-receive": p("Received files", "అందుకున్న ఫైల్స్"),
  "/improvement-register": p("Feature checks", "ఫీచర్ తనిఖీలు"),
};
export function guestTitle(path: string): T {
  if (EXTRA[path]) return EXTRA[path];
  const area = path.startsWith("/reach/") ? reachArea(path.split("/")[2]) : null;
  if (area) return areaBenefit(area);
  const biz = path.startsWith("/biz/") ? bizItem(path.split("/")[2]) : null;
  if (biz) return biz.title;
  const feature = featureFromPath(path);
  if (feature) return feature.title;
  const match = FEATURE_ROLES.flatMap(featuresFor).find((f) => f.to === path);
  return match?.title ?? guestUi.title;
}
export function guestLinks(path: string) {
  if (path.startsWith("/reach/")) {
    const area = reachArea(path.split("/")[2]);
    return area ? area.items.flatMap((item) => item.to ? [{ to: item.to, label: itemBenefit(item), search: itemSearch(area, item) }] : []) : [];
  }
  if (path === "/biz") return BIZ_ITEMS.map((item) => ({ to: `/biz/${item.id}`, label: item.title, search: {} }));
  if (path === "/business-app") return [
    { to: "/gst-invoice", label: p("Bills", "బిల్లులు"), search: {} },
    { to: "/biz/monthly", label: p("Accounts", "ఖాతాలు"), search: {} },
    { to: "/vault/documents", label: p("Papers", "పత్రాలు"), search: {} },
  ];
  if (path === "/simple") return [
    { to: "/shortages", label: p("Send shortage list", "కొరత జాబితా పంపండి"), search: {} },
    { to: "/photo-pilot", label: p("Add stock photo", "స్టాక్ ఫోటో చేర్చండి"), search: {} },
    { to: "/orders", label: p("My orders", "నా ఆర్డర్లు"), search: {} },
  ];
  return [];
}
export function guestHasPhoto(path: string): boolean {
  return /photo|stock|invoice|bill|shortage|vault|records|health|rx-reading|simple|biz/.test(path);
}
export function guestActionKind(path: string): "save" | "order" | "message" | "mutation" | "read" {
  if (/orders|shortages|simple/.test(path)) return "order";
  if (/reminder|whatsapp|commands/.test(path)) return "message";
  if (/report|books|summary/.test(path)) return "read";
  if (/attendance|welcome|password|admin|owner/.test(path)) return "mutation";
  return "save";
}
export function allGuestJobs() {
  return ["chemist", "distributor", "patient", "clinic", "hospital"].flatMap(sliceGroups).flatMap((g) => g.jobs).filter((j) => j.to);
}