// Bharose AI Store (owner, 9 Nov 2026: "a vault for the general public, informal business" — roadside vendors, kirana,
// households up to large businesses; "name it Bharose AI Store"). One page, /vault, with three doors on the same
// sign-in and data as before: Customer vault (things I save, shops I joined, my orders), Business vault (my shop:
// QR, customers, orders, papers) and Patient vault (prescriptions and reports). GST bills and books stay available,
// but only as an optional fold for businesses that have GST. Nothing new is stored by this page.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type DoorId = "customer" | "business" | "patient";
export type VaultLink = { to: "/vault/saved" | "/vault/shops" | "/customer-app" | "/business-app" | "/my-records" | "/p"; label: T };
export type VaultDoor = { id: DoorId; to: VaultLink["to"]; label: T; note: T; more?: VaultLink[] };

export const VAULT_DOORS: VaultDoor[] = [
  {
    id: "customer",
    to: "/vault/saved",
    label: p("Customer Bharose Store", "కస్టమర్ భరోసే స్టోర్"),
    note: p(
      "Keep links, notes, photos, videos and files. Bring in WhatsApp, Instagram and YouTube. Bills, quotes and orders from shops you joined.",
      "లింకులు, నోట్స్, ఫోటోలు, వీడియోలు, ఫైల్స్ ఉంచుకోండి. WhatsApp, Instagram, YouTube నుండి తీసుకురండి. మీరు చేరిన షాపుల బిల్లులు, కోట్‌లు, ఆర్డర్లు.",
    ),
    more: [
      { to: "/vault/shops", label: p("From my shops", "నా షాపుల నుండి") },
      { to: "/customer-app", label: p("My shops & orders", "నా షాపులు & ఆర్డర్లు") },
      { to: "/p", label: p("My jobs & resume", "నా ఉద్యోగాలు & రెజ్యూమ్") },
    ],
  },
  {
    id: "business",
    to: "/business-app",
    label: p("Business Bharose Store", "బిజినెస్ భరోసే స్టోర్"),
    note: p(
      "For any business — street stall, kirana, home business or a big company. Your QR for customers, orders and quotes, papers.",
      "ఏ వ్యాపారానికైనా — రోడ్డు పక్క బండి, కిరాణా, ఇంటి వ్యాపారం లేదా పెద్ద కంపెనీ. కస్టమర్ల కోసం మీ QR, ఆర్డర్లు, కోట్‌లు, పత్రాలు.",
    ),
  },
  {
    id: "patient",
    to: "/my-records",
    label: p("Patient Bharose Store", "పేషెంట్ భరోసే స్టోర్"),
    note: p("Prescriptions and reports, private to you.", "ప్రిస్క్రిప్షన్లు, రిపోర్టులు — మీకు మాత్రమే."),
  },
];

/** The three doors; in the Patient app the patient vault comes first. */
export const doorsFor = (app: string | null | undefined): VaultDoor[] =>
  app === "patient" ? [VAULT_DOORS[2]!, VAULT_DOORS[0]!, VAULT_DOORS[1]!] : VAULT_DOORS;

/** GST bills and books: only for businesses that have GST (an optional fold under the doors). */
export type GstItem = { to: "/gst-invoice" | "/gst-purchase" | "/gst-books"; label: T; note: T };
export const GST_ITEMS: GstItem[] = [
  { to: "/gst-invoice", label: p("GST invoice", "GST ఇన్వాయిస్"), note: p("Make and keep GST bills.", "GST బిల్లులు తయారు చేసి భద్రపరచండి.") },
  { to: "/gst-purchase", label: p("Purchase bill", "కొనుగోలు బిల్లు"), note: p("Photo of a supplier's bill, read for you.", "సరఫరాదారు బిల్లు ఫోటో, మీ కోసం చదువుతుంది.") },
  { to: "/gst-books", label: p("Profit & GST books", "లాభం & GST పుస్తకాలు"), note: p("Sales, purchases, profit and GST to pay.", "అమ్మకాలు, కొనుగోళ్లు, లాభం, చెల్లించాల్సిన GST.") },
];
/** The GST fold is offered in business apps, never in the Patient app. */
export const showGst = (app: string | null | undefined) => app !== "patient";

export function vaultForwardText(lang: "en" | "te", origin = "https://rx-fingertip.lovable.app"): string {
  const url = `${origin}/vault`;
  return lang === "te"
    ? `భరోసే స్టోర్ — మీ పత్రాలు భద్రపరచుకోండి. అవసరమైనప్పుడు పొందండి. అందరికీ ఉచితమైన భద్రమైన చోటు: మీ లింకులు, ఫోటోలు, వీడియోలు, బిల్లులు; మీ వ్యాపారం; మీ ఆరోగ్య పత్రాలు.\nతెరిచి లాగిన్ అవ్వండి:\n${url}`
    : `Bharose Store — keep your papers safe, get them when you need them. A free, safe place for everyone: your links, photos, videos and bills; your business; your health papers.\nOpen and sign in:\n${url}`;
}

export const POCKETKEEPER_URL = "https://pocketkeeper-insight-hub.lovable.app/";

export const vaultUi = {
  pocketkeeper: p("Open Pocketkeeper / Bharose ↗", "Pocketkeeper / Bharose తెరవండి ↗"),
  home: p("Open my Bharose Store", "నా భరోసే స్టోర్ తెరవండి"),
  documents: p("My documents", "నా పత్రాలు"),
  button: p("Bharose Store", "భరోసే స్టోర్"),
  title: p("Bharose Store", "భరోసే స్టోర్"),
  /** Owner-approved tagline (issue #640, 6 Dec 2026). */
  tagline: p("Keep your papers safe. Get them when you need them.", "మీ పత్రాలు భద్రపరచుకోండి. అవసరమైనప్పుడు పొందండి."),
  intro: p(
    "One safe place for everyone — homes, street vendors, kirana shops and big businesses. Only you and the people you allow can see your things.",
    "అందరికీ ఒకే భద్రమైన చోటు — ఇళ్లు, రోడ్డు పక్క వ్యాపారులు, కిరాణా షాపులు, పెద్ద వ్యాపారాలు. మీరు, మీరు అనుమతించినవారు మాత్రమే మీవి చూడగలరు.",
  ),
  gstTitle: p("GST bills and books (only if your business has GST)", "GST బిల్లులు, పుస్తకాలు (మీ వ్యాపారానికి GST ఉంటేనే)"),
  forward: p("Forward Bharose Store on WhatsApp", "భరోసే స్టోర్‌ను WhatsAppలో పంపండి"),
  signIn: p("Browse freely. Sign in to see or save private records.", "స్వేచ్ఛగా చూడండి. ప్రైవేట్ రికార్డులు చూడటానికి లేదా దాచడానికి లాగిన్ అవ్వండి."),
  install: p("📲 Add Bharose Store to home screen", "📲 భరోసే స్టోర్‌ను హోమ్ స్క్రీన్‌కు చేర్చండి"),
  installHow: p("In Chrome: menu ⋮ → Add to Home screen → Add.", "Chrome లో: మెనూ ⋮ → Add to Home screen → Add."),
};
/** Header brand on the vault pages (lock badge + "Bharose AI Store", links to /vault). */
export const VAULT_BRAND = { name: vaultUi.title, to: "/vault" as const };
