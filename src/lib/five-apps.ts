// Five apps, nothing else on screen (owner, 25 Nov 2026; docs/PLAN-5-APPS.md step 1).
// "/" shows exactly these five big tiles + Sign in. Every tile opens an existing screen (five-apps.test.ts checks the
// route tree). Other pages are hidden from the home, never deleted.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type AppId = "business" | "customer-vault" | "care" | "patient-vault" | "orders-transport";
export type FiveApp = { id: AppId; to: string; emoji: string; name: T; tone: string };

export const FIVE_APPS: FiveApp[] = [
  {
    id: "business",
    to: "/business-app",
    emoji: "🏪",
    name: p("Business", "వ్యాపారం"),
    tone: "bg-[#e6f5f3]",
  },
  {
    id: "customer-vault",
    to: "/vault",
    emoji: "🔐",
    name: p("Customer Bharose Store", "కస్టమర్ భరోసే స్టోర్"),
    tone: "bg-[#eef3fb]",
  },
  {
    id: "care",
    to: "/pharmacy",
    emoji: "🏥",
    name: p("Rx Fingertip Care", "Rx ఫింగర్‌టిప్ కేర్"),
    tone: "bg-[#fdeeee]",
  },
  {
    id: "patient-vault",
    to: "/my-health",
    emoji: "💊",
    name: p("Patient Bharose Store", "పేషెంట్ భరోసే స్టోర్"),
    tone: "bg-[#fff4e3]",
  },
  {
    id: "orders-transport",
    to: "/orders-transport",
    emoji: "🚚",
    name: p("Orders & Transport", "ఆర్డర్లు & రవాణా"),
    tone: "bg-[#eaf6ec]",
  },
];

/** The two doors inside "Orders & Transport" until plan step 6 makes it one app. */
export const ORDERS_TRANSPORT: { id: string; to: string; emoji: string; name: T }[] = [
  {
    id: "shortages",
    to: "/shortages",
    emoji: "📋",
    name: p("Shortage list & orders", "కొరత జాబితా & ఆర్డర్లు"),
  },
  { id: "transport", to: "/transport", emoji: "🛺", name: p("Transport", "రవాణా") },
];

/**
 * Where a signed-in person lands from "/": their own app, from the kinds of business they belong to.
 * Chemists/distributors keep their simple daily screen (owner, 12 Nov 2026); hospitals and clinics → Care;
 * any other business (sarees, kirana, matching centre…) → Business app; no business → Patient Vault.
 */
export function homeFor(kinds: (string | null | undefined)[]): string {
  const k = new Set(kinds.filter(Boolean));
  if (k.has("chemist") || k.has("distributor")) return "/simple";
  if (k.has("hospital") || k.has("clinic")) return "/pharmacy";
  if (k.size > 0) return "/business-app";
  return "/my-health";
}

/**
 * Old separate-app links (/chemist, /distributor, /patient, /doctor, /hospital and /roles/<same>) open the right one
 * of the five apps (plan step 2). Pharmacies, clinics and hospitals are in Care; distributors in Orders & Transport.
 */
export const OLD_APP_HOME = {
  chemist: "/pharmacy",
  distributor: "/orders-transport",
  patient: "/my-health",
  doctor: "/pharmacy",
  hospital: "/pharmacy",
} as const satisfies Record<string, string>;
export const oldAppHome = (v: string): string =>
  (OLD_APP_HOME as Record<string, string>)[v] ?? "/";

/** One home-screen install per app (plan step 3). Orders & Transport installs as Transport for now. */
export const APP_MANIFEST: Record<AppId, string> = {
  business: "/apps/business.webmanifest",
  "customer-vault": "/apps/vault.webmanifest",
  care: "/apps/care.webmanifest",
  "patient-vault": "/apps/patient-vault.webmanifest",
  "orders-transport": "/apps/transport.webmanifest",
};

export const homeUi = {
  signIn: p("Sign in", "సైన్ ఇన్"),
  apps: p("Our apps", "మా యాప్‌లు"),
};
