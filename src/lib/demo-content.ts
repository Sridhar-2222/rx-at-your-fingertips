// Guest demo (pilot, GitHub issue #32): fixed synthetic data only. Nothing here reads or writes Supabase,
// so guests can never see or change real shop/patient records. Every row is labelled DEMO in the UI.
import type { RoleId } from "./content";
import { tasksFor, type Task } from "./role-home";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const DEMO_KIND: Record<RoleId, string> = {
  chemist: "chemist",
  distributor: "distributor",
  patient: "patient",
  hospital: "hospital",
  doctor: "clinic",
};

/** Same tiles a signed-in user of this role gets; in demo they open the sign-in prompt. */
export function demoTasks(role: RoleId): Task[] {
  return tasksFor(DEMO_KIND[role]);
}

export type DemoStat = { label: T; value: string };
export type DemoRow = { title: T; detail: T; badge?: T };

export const demoUi = {
  title: p("Try Rx Fingertip — no sign-in", "Rx Fingertip ప్రయత్నించండి — సైన్ ఇన్ అవసరం లేదు"),
  body: p(
    "Pick a role to explore its dashboard with sample (fake) data. No email, password or OTP needed.",
    "మీ పాత్రను ఎంచుకుని నమూనా (కల్పిత) డేటాతో డ్యాష్‌బోర్డ్ చూడండి. ఇమెయిల్, పాస్‌వర్డ్, OTP అవసరం లేదు.",
  ),
  enter: p("Open guest demo", "గెస్ట్ డెమో తెరవండి"),
  banner: p(
    "GUEST DEMO — all names and numbers below are synthetic sample data. Nothing is saved.",
    "గెస్ట్ డెమో — కింద ఉన్న పేర్లు, సంఖ్యలు అన్నీ కల్పిత నమూనా డేటా. ఏదీ సేవ్ కాదు.",
  ),
  demoTag: p("DEMO", "డెమో"),
  tasks: p("Your main jobs", "మీ ముఖ్య పనులు"),
  tasksNote: p(
    "These open your real, private screens — sign in (optional) only when you want to save real records.",
    "ఇవి మీ నిజమైన, ప్రైవేట్ స్క్రీన్లు — నిజమైన రికార్డులు సేవ్ చేయాలనుకుంటేనే సైన్ ఇన్ (ఐచ్ఛికం) చేయండి.",
  ),
  signInToSave: p("Sign in to use with real data", "నిజమైన డేటాతో వాడటానికి సైన్ ఇన్"),
  sample: p("Sample activity", "నమూనా కార్యకలాపం"),
  otherRoles: p("Try another role", "మరో పాత్ర ప్రయత్నించండి"),
  back: p("All demo roles", "అన్ని డెమో పాత్రలు"),
};

const DEMO: Record<RoleId, { stats: DemoStat[]; rows: DemoRow[] }> = {
  chemist: {
    stats: [
      { label: p("Medicines in stock", "స్టాక్‌లో మందులు"), value: "248" },
      { label: p("Expiring in 90 days", "90 రోజుల్లో గడువు"), value: "12" },
      { label: p("Open orders", "తెరిచిన ఆర్డర్లు"), value: "3" },
    ],
    rows: [
      { title: p("Demo Paracetamol 500 tab", "డెమో పారాసెటమాల్ 500 మాత్ర"), detail: p("Batch DEMO01 · exp 03/2027 · qty 40", "బ్యాచ్ DEMO01 · గడువు 03/2027 · 40"), badge: p("Verified", "ధృవీకరించబడింది") },
      { title: p("Demo Cough Syrup 100ml", "డెమో దగ్గు సిరప్ 100ml"), detail: p("Batch DEMO02 · exp 12/2026 · qty 6", "బ్యాచ్ DEMO02 · గడువు 12/2026 · 6"), badge: p("Expiring soon", "గడువు దగ్గర") },
      { title: p("Order to Demo Agencies", "డెమో ఏజెన్సీస్‌కు ఆర్డర్"), detail: p("5 lines · confirmed 4", "5 వరుసలు · 4 నిర్ధారణ"), badge: p("Billed", "బిల్ అయింది") },
    ],
  },
  distributor: {
    stats: [
      { label: p("Linked chemists", "లింక్ అయిన కెమిస్టులు"), value: "7" },
      { label: p("New orders today", "ఈరోజు కొత్త ఆర్డర్లు"), value: "4" },
      { label: p("Outstanding (₹)", "బాకీ (₹)"), value: "18,450" },
    ],
    rows: [
      { title: p("Demo Medicals, Town A", "డెమో మెడికల్స్, టౌన్ A"), detail: p("Order of 8 lines waiting", "8 వరుసల ఆర్డర్ వేచి ఉంది"), badge: p("New", "కొత్త") },
      { title: p("Sample Pharmacy, Town B", "నమూనా ఫార్మసీ, టౌన్ B"), detail: p("Payment ₹2,000 received", "₹2,000 చెల్లింపు అందింది") },
      { title: p("Stock file demo.csv", "స్టాక్ ఫైల్ demo.csv"), detail: p("312 rows imported", "312 వరుసలు దిగుమతి") },
    ],
  },
  patient: {
    stats: [
      { label: p("My medicines", "నా మందులు"), value: "3" },
      { label: p("Refill due this week", "ఈ వారం రీఫిల్"), value: "1" },
      { label: p("Linked shops", "లింక్ అయిన షాపులు"), value: "1" },
    ],
    rows: [
      { title: p("Demo Medicine A", "డెమో మందు A"), detail: p("Every 30 days · refill in 4 days", "ప్రతి 30 రోజులు · 4 రోజుల్లో రీఫిల్"), badge: p("Due soon", "త్వరలో") },
      { title: p("Pre-order to Demo Medicals", "డెమో మెడికల్స్‌కు ప్రీ-ఆర్డర్"), detail: p("2 items · shop replied: ready", "2 వస్తువులు · షాప్: సిద్ధం"), badge: p("Ready", "సిద్ధం") },
      { title: p("Sample report.pdf", "నమూనా రిపోర్ట్.pdf"), detail: p("Private — only you can see it", "ప్రైవేట్ — మీకు మాత్రమే") },
    ],
  },
  hospital: {
    stats: [
      { label: p("Profile views (demo)", "ప్రొఫైల్ వీక్షణలు (డెమో)"), value: "56" },
      { label: p("Departments listed", "విభాగాలు"), value: "5" },
      { label: p("Verification", "ధృవీకరణ"), value: "—" },
    ],
    rows: [
      { title: p("Demo Hospital, Town A", "డెమో హాస్పిటల్, టౌన్ A"), detail: p("Emergency 24x7 · lab pickup", "అత్యవసరం 24x7 · ల్యాబ్ పికప్"), badge: p("Not verified", "ధృవీకరించలేదు") },
      { title: p("Insurance desk (sample)", "బీమా డెస్క్ (నమూనా)"), detail: p("Timings 9am–5pm", "సమయం 9–5") },
    ],
  },
  doctor: {
    stats: [
      { label: p("Profile views (demo)", "ప్రొఫైల్ వీక్షణలు (డెమో)"), value: "21" },
      { label: p("Clinic days", "క్లినిక్ రోజులు"), value: "6" },
      { label: p("Verification", "ధృవీకరణ"), value: "—" },
    ],
    rows: [
      { title: p("Dr. Demo Sample", "డా. డెమో నమూనా"), detail: p("General practice · Town A · 10am–1pm", "జనరల్ ప్రాక్టీస్ · టౌన్ A · 10–1"), badge: p("Not verified", "ధృవీకరించలేదు") },
      { title: p("Learning videos", "నేర్చుకునే వీడియోలు"), detail: p("Short clips for doctors", "డాక్టర్ల కోసం చిన్న వీడియోలు") },
    ],
  },
};

export function demoFor(role: RoleId) {
  return DEMO[role];
}
