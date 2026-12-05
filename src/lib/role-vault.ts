// Bharose AI Store by role (owner, 28 Nov 2026: "the thumb rule is 2 roles. Chemist–patient, hospital–patient,
// doctor–patient, auto driver–passenger, business owner–customer. Both roles work on the WhatsApp bot page as the
// interface, and the vault is a tool for everyone to get their jobs done. Build the vault in view of each role.
// Make it very simple."). /vault asks "Who are you?" (five pairs, Bharose-style cards); /vault/r/<role> shows that
// role's few big buttons, which open EXISTING screens only, plus "Chat on WhatsApp" with the bot word for that role.
// No new data or permissions; the pick is remembered on this phone only.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** The live WhatsApp bot number (same as BOOK_URL in auto-live.ts and waShop in bs-shop.ts). */
export const BOT_NUMBER = "917842449808";
export const botLink = (word: string) => `https://wa.me/${BOT_NUMBER}?text=${encodeURIComponent(word)}`;

export type RoleId = "chemist" | "hospital" | "doctor" | "patient" | "driver" | "passenger" | "owner" | "customer";
export const ROLE_IDS: RoleId[] = ["chemist", "hospital", "doctor", "patient", "driver", "passenger", "owner", "customer"];
export const isRole = (s: unknown): s is RoleId => typeof s === "string" && (ROLE_IDS as string[]).includes(s);

/** In-app pages a role button may open (all exist; a test checks the route tree). */
export type RoleTo =
  | "/chemist" | "/doctor" | "/hospital" | "/hospital-desk" | "/patient-register" | "/patient-orders"
  | "/my-records" | "/my-shops" | "/medicine-times" | "/appointments" | "/transport"
  | "/business-app" | "/customer-app" | "/gst-invoice" | "/gst-books"
  | "/vault/saved" | "/vault/shops" | "/vault/documents";
export type RoleIcon = "shop" | "papers" | "save" | "people" | "bell" | "calendar" | "auto" | "map" | "bill" | "doctor" | "hospital";
export type RoleButton = { to: RoleTo; label: T; icon: RoleIcon };

export type Role = {
  id: RoleId;
  label: T;
  /** What this person sends the bot to start (shown on the green WhatsApp card). */
  botWord: string;
  botNote: T;
  buttons: RoleButton[];
};

const papers: RoleButton = { to: "/vault/documents", label: p("My papers", "నా పత్రాలు"), icon: "papers" };
const save: RoleButton = { to: "/vault/saved", label: p("Save anything", "ఏదైనా దాచుకోండి"), icon: "save" };

export const ROLES: Record<RoleId, Role> = {
  chemist: {
    id: "chemist", label: p("Chemist", "కెమిస్ట్"), botWord: "Hi Chemist AI",
    botNote: p("Your shop's WhatsApp desk", "మీ షాపు WhatsApp డెస్క్"),
    buttons: [
      { to: "/chemist", label: p("My shop", "నా షాపు"), icon: "shop" },
      { to: "/patient-orders", label: p("Patient requests", "పేషెంట్ అభ్యర్థనలు"), icon: "people" },
      papers,
    ],
  },
  hospital: {
    id: "hospital", label: p("Hospital", "హాస్పిటల్"), botWord: "hi",
    botNote: p("Your hospital's WhatsApp desk", "మీ హాస్పిటల్ WhatsApp డెస్క్"),
    buttons: [
      { to: "/hospital-desk", label: p("Front desk", "ఫ్రంట్ డెస్క్"), icon: "hospital" },
      { to: "/patient-register", label: p("Patient register", "పేషెంట్ రిజిస్టర్"), icon: "people" },
      papers,
    ],
  },
  doctor: {
    id: "doctor", label: p("Doctor", "డాక్టర్"), botWord: "hi",
    botNote: p("Your clinic's WhatsApp desk", "మీ క్లినిక్ WhatsApp డెస్క్"),
    buttons: [
      { to: "/doctor", label: p("My clinic", "నా క్లినిక్"), icon: "doctor" },
      papers,
      save,
    ],
  },
  patient: {
    id: "patient", label: p("Patient", "పేషెంట్"), botWord: "hi",
    botNote: p("Ask the Fingertip desk", "ఫింగర్‌టిప్ డెస్క్‌ను అడగండి"),
    buttons: [
      { to: "/my-records", label: p("My health papers", "నా ఆరోగ్య పత్రాలు"), icon: "papers" },
      { to: "/medicine-times", label: p("Reminders", "రిమైండర్లు"), icon: "bell" },
      { to: "/appointments", label: p("Visits & tests", "విజిట్‌లు & టెస్టులు"), icon: "calendar" },
      { to: "/my-shops", label: p("My chemist", "నా కెమిస్ట్"), icon: "shop" },
    ],
  },
  driver: {
    id: "driver", label: p("Auto driver", "ఆటో డ్రైవర్"), botWord: "JOIN DRIVER",
    botNote: p("Join once, then get rides in the chat", "ఒకసారి చేరండి, తర్వాత చాట్‌లోనే రైడ్లు"),
    buttons: [
      { ...papers, label: p("Licence, RC & papers", "లైసెన్స్, RC & పత్రాలు") },
      save,
      { to: "/transport", label: p("Trips waiting", "వేచి ఉన్న ట్రిప్పులు"), icon: "map" },
    ],
  },
  passenger: {
    id: "passenger", label: p("Passenger", "ప్రయాణికుడు"), botWord: "AUTO",
    botNote: p("Book an auto in the chat", "చాట్‌లోనే ఆటో బుక్ చేయండి"),
    buttons: [
      { to: "/transport", label: p("Village trip", "ఊరి ట్రిప్పు"), icon: "auto" },
      papers,
      save,
    ],
  },
  owner: {
    id: "owner", label: p("Business owner", "వ్యాపార యజమాని"), botWord: "SHOP",
    botNote: p("Make your shop and add products by photo", "షాపు తయారు చేసి ఫోటోతో వస్తువులు చేర్చండి"),
    buttons: [
      { to: "/business-app", label: p("My business", "నా వ్యాపారం"), icon: "shop" },
      { to: "/gst-invoice", label: p("Bills", "బిల్లులు"), icon: "bill" },
      papers,
    ],
  },
  customer: {
    id: "customer", label: p("Customer", "కస్టమర్"), botWord: "hi",
    botNote: p("Forward links and bills — they are kept for you", "లింకులు, బిల్లులు ఫార్వర్డ్ చేయండి — మీ కోసం దాచబడతాయి"),
    buttons: [
      { to: "/customer-app", label: p("My shops & orders", "నా షాపులు & ఆర్డర్లు"), icon: "shop" },
      { to: "/vault/shops", label: p("Bills from shops", "షాపుల బిల్లులు"), icon: "bill" },
      save,
    ],
  },
};

/** The thumb rule: two roles per pair. The WhatsApp bot sits between them. */
export const PAIRS: [RoleId, RoleId][] = [
  ["chemist", "patient"],
  ["hospital", "patient"],
  ["doctor", "patient"],
  ["driver", "passenger"],
  ["owner", "customer"],
];

const KEY = "rxf-vault-role";
export function savedRole(): RoleId | null {
  try { const v = localStorage.getItem(KEY); return isRole(v) ? v : null; } catch { return null; }
}
export function rememberRole(r: RoleId) {
  try { localStorage.setItem(KEY, r); } catch { /* private mode: fine */ }
}

export const roleUi = {
  who: p("Who are you?", "మీరు ఎవరు?"),
  sub: p("Pick your side. Switch anytime.", "మీ వైపు ఎంచుకోండి. ఎప్పుడైనా మార్చుకోండి."),
  again: p("Continue as", "ఇలా కొనసాగండి:"),
  whatsapp: p("Chat on WhatsApp", "WhatsAppలో చాట్ చేయండి"),
  send: p("Send", "పంపండి"),
  switch: p("Change role", "పాత్ర మార్చండి"),
  unknown: p("This role is not here. Pick again.", "ఈ పాత్ర లేదు. మళ్ళీ ఎంచుకోండి."),
};
