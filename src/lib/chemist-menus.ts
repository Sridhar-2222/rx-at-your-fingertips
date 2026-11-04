// Chemist home as nine big menus (3 × 3). Each menu opens a submenu of tasks.
// A task either opens a screen that already exists (`to`) or is marked "not built yet" (`to: null`),
// so nothing looks finished before it is. Every existing chemist screen appears in at least one menu
// (a bun test checks this against tasksFor("chemist")).
import type { TaskPath } from "./role-home";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type MenuKey =
  | "patient"
  | "stockist"
  | "stock"
  | "billing"
  | "purchase"
  | "vault"
  | "reports"
  | "rx"
  | "globe";

/** Screens the menus may open: chemist tasks plus the date-range report. */
export type MenuPath = TaskPath | "/stock-report";

export type MenuItem = { title: T; to: MenuPath | null };
export type ChemistMenu = { key: MenuKey; title: T; hint: T; items: MenuItem[] };

const go = (to: MenuPath, en: string, te: string): MenuItem => ({ title: p(en, te), to });
const todo = (en: string, te: string): MenuItem => ({ title: p(en, te), to: null });

/** Names of the existing screens, shown under each item so people know where it leads. */
export const SCREEN_NAME: Record<MenuPath, T> = {
  "/special-drugs": p("Special-drug records", "ప్రత్యేక మందుల రికార్డులు"),
  "/shop-stock": p("Product photos", "ఉత్పత్తి ఫోటోలు"),
  "/stock-moves": p("Purchase & sales", "కొనుగోలు & అమ్మకాలు"),
  "/stock-review": p("Stock review", "స్టాక్ సమీక్ష"),
  "/purchase-invoice": p("Purchase invoice", "కొనుగోలు ఇన్వాయిస్"),
  "/sales-bill": p("Handwritten sales bill", "చేతిరాత అమ్మకాల బిల్లు"),
  "/stock-records": p("Stock records & expiry", "స్టాక్ రికార్డులు & గడువు"),
  "/shortages": p("Shortage list", "కొరత జాబితా"),
  "/orders": p("Orders & bills", "ఆర్డర్లు & బిల్లులు"),
  "/stock-import": p("Upload stock file", "స్టాక్ ఫైల్ అప్‌లోడ్"),
  "/my-health": p("My personal vault", "నా వ్యక్తిగత వాల్ట్"),
  "/directory": p("Hospital list", "ఆసుపత్రుల జాబితా"),
  "/doctors": p("Find a doctor", "డాక్టర్‌ను వెతకండి"),
  "/learn": p("Learning videos", "నేర్చుకునే వీడియోలు"),
  "/patient-orders": p("Patient pre-orders", "రోగుల ప్రీ-ఆర్డర్లు"),
  "/rx-reading": p("Prescription reading", "ప్రిస్క్రిప్షన్ చదవడం"),
  "/my-shops": p("My chemist shops", "నా మెడికల్ షాపులు"),
  "/my-medicines": p("My medicines card", "నా మందుల కార్డు"),
  "/stock-report": p("Date-range report", "తేదీల వారీ నివేదిక"),
};

export const CHEMIST_MENUS: ChemistMenu[] = [
  {
    key: "patient",
    title: p("Reach Patient", "రోగులను చేరండి"),
    hint: p("Patient management and communication", "రోగుల నిర్వహణ, సంప్రదింపులు"),
    items: [
      todo("Add New Patient", "కొత్త రోగిని చేర్చండి"),
      go("/patient-orders", "Patient Directory", "రోగుల జాబితా"),
      todo("Patient History", "రోగి చరిత్ర"),
      go("/rx-reading", "Prescription Records", "ప్రిస్క్రిప్షన్ రికార్డులు"),
      todo("Medicine Reminders", "మందుల గుర్తుచేతలు"),
      todo("WhatsApp Notifications", "వాట్సాప్ సందేశాలు"),
      todo("Patient Follow-up", "రోగి ఫాలో-అప్"),
      todo("Health Information", "ఆరోగ్య సమాచారం"),
    ],
  },
  {
    key: "stockist",
    title: p("Reach Stockist", "స్టాకిస్ట్‌ను చేరండి"),
    hint: p("Distributor and stockist communication", "డిస్ట్రిబ్యూటర్, స్టాకిస్ట్ సంప్రదింపులు"),
    items: [
      todo("Stockist Directory", "స్టాకిస్టుల జాబితా"),
      todo("Search Stockist", "స్టాకిస్ట్‌ను వెతకండి"),
      todo("Distributor Contact", "డిస్ట్రిబ్యూటర్ సంప్రదింపు"),
      go("/orders", "Send Purchase Order", "కొనుగోలు ఆర్డర్ పంపండి"),
      go("/orders", "Order Tracking", "ఆర్డర్ ట్రాకింగ్"),
      go("/orders", "Outstanding Payments", "బాకీ చెల్లింపులు"),
      todo("Stockist Communication", "స్టాకిస్ట్‌తో సంభాషణ"),
      todo("WhatsApp Integration", "వాట్సాప్ అనుసంధానం"),
    ],
  },
  {
    key: "stock",
    title: p("Reach Stock in Your Shop", "మీ షాప్‌లో స్టాక్"),
    hint: p("Inventory management", "ఇన్వెంటరీ నిర్వహణ"),
    items: [
      go("/stock-records", "Current Stock", "ప్రస్తుత స్టాక్"),
      go("/stock-records", "Search Medicine", "మందు వెతకండి"),
      go("/shop-stock", "Add New Medicine", "కొత్త మందు చేర్చండి"),
      go("/stock-moves", "Update Stock", "స్టాక్ నవీకరించండి"),
      go("/shop-stock", "Batch Number", "బ్యాచ్ నంబర్"),
      go("/stock-records", "Expiry Tracking", "గడువు ట్రాకింగ్"),
      go("/shortages", "Low Stock Alerts", "తక్కువ స్టాక్ హెచ్చరికలు"),
      go("/stock-moves", "Stock Adjustment", "స్టాక్ సవరణ"),
      go("/special-drugs", "Special-drug records", "ప్రత్యేక మందుల రికార్డులు"),
    ],
  },
  {
    key: "billing",
    title: p("Invoice & Billing", "ఇన్వాయిస్ & బిల్లింగ్"),
    hint: p("Customer billing", "కస్టమర్ బిల్లింగ్"),
    items: [
      go("/sales-bill", "Create New Invoice", "కొత్త ఇన్వాయిస్"),
      todo("Customer Details", "కస్టమర్ వివరాలు"),
      go("/stock-records", "Search Products", "ఉత్పత్తులు వెతకండి"),
      go("/sales-bill", "Add Medicines to Invoice", "ఇన్వాయిస్‌కు మందులు"),
      todo("GST Calculation", "GST లెక్కింపు"),
      todo("Print Invoice", "ఇన్వాయిస్ ప్రింట్"),
      todo("Share Invoice", "ఇన్వాయిస్ పంచుకోండి"),
      go("/stock-moves", "Sales History", "అమ్మకాల చరిత్ర"),
    ],
  },
  {
    key: "purchase",
    title: p("Purchase Entry", "కొనుగోలు నమోదు"),
    hint: p("Purchase and supplier invoices", "కొనుగోళ్లు, సరఫరాదారు ఇన్వాయిసులు"),
    items: [
      go("/purchase-invoice", "New Purchase Entry", "కొత్త కొనుగోలు నమోదు"),
      go("/purchase-invoice", "Supplier Selection", "సరఫరాదారు ఎంపిక"),
      go("/purchase-invoice", "Upload Purchase Invoice", "కొనుగోలు ఇన్వాయిస్ అప్‌లోడ్"),
      go("/purchase-invoice", "Scan Invoice", "ఇన్వాయిస్ స్కాన్"),
      go("/shop-stock", "Batch and Expiry Entry", "బ్యాచ్, గడువు నమోదు"),
      go("/stock-moves", "Purchase History", "కొనుగోళ్ల చరిత్ర"),
      todo("Purchase Returns", "కొనుగోలు రిటర్న్‌లు"),
      go("/orders", "Supplier Payments", "సరఫరాదారు చెల్లింపులు"),
    ],
  },
  {
    key: "vault",
    title: p("Your Vault", "మీ వాల్ట్"),
    hint: p("Documents and business records", "పత్రాలు, వ్యాపార రికార్డులు"),
    items: [
      todo("Business Documents", "వ్యాపార పత్రాలు"),
      todo("Supplier Documents", "సరఫరాదారు పత్రాలు"),
      go("/purchase-invoice", "Purchase Invoices", "కొనుగోలు ఇన్వాయిసులు"),
      go("/sales-bill", "Sales Records", "అమ్మకాల రికార్డులు"),
      go("/rx-reading", "Prescription Documents", "ప్రిస్క్రిప్షన్ పత్రాలు"),
      go("/my-health", "Important Files", "ముఖ్యమైన ఫైళ్ళు"),
      go("/my-health", "Upload Documents", "పత్రాలు అప్‌లోడ్"),
      go("/stock-records", "Search Records", "రికార్డులు వెతకండి"),
    ],
  },
  {
    key: "reports",
    title: p("Stock Data & Reports", "స్టాక్ డేటా & రిపోర్టులు"),
    hint: p("Stock analysis and reporting", "స్టాక్ విశ్లేషణ, నివేదికలు"),
    items: [
      go("/stock-report", "Daily Stock Report", "రోజువారీ స్టాక్ నివేదిక"),
      go("/stock-report", "Sales Report", "అమ్మకాల నివేదిక"),
      go("/stock-report", "Purchase Report", "కొనుగోలు నివేదిక"),
      todo("Fast-Moving Medicines", "వేగంగా అమ్ముడయ్యే మందులు"),
      go("/stock-review", "Slow-Moving Medicines", "నెమ్మదిగా అమ్ముడయ్యే మందులు"),
      go("/stock-review", "Expiry Report", "గడువు నివేదిక"),
      todo("Profit and Margin Report", "లాభం, మార్జిన్ నివేదిక"),
      todo("Download Reports", "నివేదికలు డౌన్‌లోడ్"),
    ],
  },
  {
    key: "rx",
    title: p("Prescription Details", "ప్రిస్క్రిప్షన్ వివరాలు"),
    hint: p("Prescription records and processing", "ప్రిస్క్రిప్షన్ రికార్డులు, ప్రాసెసింగ్"),
    items: [
      go("/rx-reading", "Upload Prescription", "ప్రిస్క్రిప్షన్ అప్‌లోడ్"),
      go("/rx-reading", "Prescription Image", "ప్రిస్క్రిప్షన్ చిత్రం"),
      todo("Extract Medicine Names", "మందుల పేర్లు తీయండి"),
      todo("Match Medicines with Inventory", "స్టాక్‌తో మందులు సరిపోల్చండి"),
      go("/stock-records", "Check Availability", "లభ్యత చూడండి"),
      go("/rx-reading", "Prescription History", "ప్రిస్క్రిప్షన్ చరిత్ర"),
      go("/patient-orders", "Link Prescription to Patient", "రోగికి ప్రిస్క్రిప్షన్ లింక్"),
      go("/rx-reading", "Pharmacist Verification", "ఫార్మసిస్ట్ నిర్ధారణ"),
    ],
  },
  {
    key: "globe",
    title: p("Globe", "గ్లోబ్"),
    hint: p("External services and connected resources", "బయటి సేవలు, అనుసంధానాలు"),
    items: [
      todo("External Services", "బయటి సేవలు"),
      todo("Connected Applications", "అనుసంధానిత యాప్‌లు"),
      todo("Google Sheets", "గూగుల్ షీట్స్"),
      todo("WhatsApp Services", "వాట్సాప్ సేవలు"),
      todo("AI Services", "AI సేవలు"),
      todo("External Data Sources", "బయటి డేటా మూలాలు"),
      todo("Integration Status", "అనుసంధాన స్థితి"),
      todo("Settings", "సెట్టింగ్‌లు"),
      go("/directory", "Hospital list", "ఆసుపత్రుల జాబితా"),
      go("/doctors", "Find a doctor", "డాక్టర్‌ను వెతకండి"),
      go("/learn", "Learning videos", "నేర్చుకునే వీడియోలు"),
    ],
  },
];

export const menuUi = {
  dashboard: p("Dashboard", "డాష్‌బోర్డ్"),
  back: p("Back to Dashboard", "డాష్‌బోర్డ్‌కు వెనక్కి"),
  opens: p("Opens", "తెరుచుకుంటుంది"),
  notBuilt: p("Not built yet", "ఇంకా తయారు కాలేదు"),
  ready: p("ready", "సిద్ధం"),
};

/** The menu for a URL hash like "#stock"; anything else means the dashboard itself. */
export function menuFromHash(hash: string | null | undefined): ChemistMenu | null {
  const key = (hash ?? "").replace(/^#/, "");
  return CHEMIST_MENUS.find((m) => m.key === key) ?? null;
}

/** How many items in a menu already open a working screen. */
export function readyCount(menu: ChemistMenu): number {
  return menu.items.filter((i) => i.to !== null).length;
}
