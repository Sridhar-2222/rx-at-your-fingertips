// Fingertip AI Store – Pharmacy Pack, chemist home (owner "Join them", 21 Dec 2026; plan StockBox_Join_Plan_v2 and
// ChatGPT's chemist-first build steps 1, 2, 5). One clean home that only OPENS the chemist screens that already
// exist; nothing here reads or writes data. Names (owner can change at review): "Stock Box" = medicine stock,
// "Bharose Store" = papers (the existing Vault). Medicine orders stay in the app, never WhatsApp (hard rule, 21 Nov 2026).
// pharmacy-pack.test.ts checks every card against the route tree and pageStays().
export type PackCard = { id: string; te: string; en: string; href: string; tone: PackTone };
export type PackTone = "acc" | "aqua" | "violet" | "coral";

export const PACK_CARDS: PackCard[] = [
  { id: "stock", te: "స్టాక్ బాక్స్", en: "Stock Box", href: "/stock-book", tone: "acc" },
  { id: "papers", te: "భరోసే స్టోర్", en: "Bharose Store", href: "/vault/r/chemist", tone: "aqua" },
  { id: "expiry", te: "గడువు", en: "Expiry", href: "/expiry-register", tone: "violet" },
  { id: "shortage", te: "కొరత & ఆర్డర్లు", en: "Shortage & orders", href: "/shortages", tone: "coral" },
  { id: "bills", te: "కొనుగోలు బిల్లులు", en: "Purchase bills", href: "/purchase-invoice", tone: "aqua" },
  { id: "accounts", te: "లెక్కలు", en: "Accounts", href: "/rx-desk/money", tone: "acc" },
  { id: "drugbank", te: "డ్రగ్ బ్యాంక్", en: "Drug Bank", href: "/rx-desk/products", tone: "violet" },
  { id: "work", te: "పని", en: "Work", href: "/rx-desk/tasks", tone: "coral" },
];

/** The one bottom box opens Ask in Bharose Store (papers first, sources shown; it never posts stock or orders). */
export const PACK_ASK_HREF = "/vault/ask";

/** "Original A Forest" colours approved for Store Box (owner, 20 Dec 2026). */
export const PACK_COLOURS = {
  bg1: "#144737", bg2: "#09291f", bg3: "#051812", glass: "rgba(18,56,44,.74)", ink: "#f4faff",
  acc: "#72f0ac", aqua: "#5fe3f2", violet: "#b69cff", coral: "#ff8f7a",
} as const;

/** "Stock only" shops (Sridhar's Bharose Pharma app_mode = stock) see no Accounts card. Kept on this phone only. */
export const packCards = (stockOnly: boolean) => PACK_CARDS.filter((c) => !(stockOnly && c.id === "accounts"));

export const PACK_UI = {
  title: { te: "ఫార్మసీ ప్యాక్", en: "Pharmacy Pack" },
  hello: { te: "ఈరోజు మీకు ఏం కావాలి?", en: "How can I help today?" },
  ask: { te: "ఏదైనా అడగండి", en: "Ask anything" },
  stockOnly: { te: "స్టాక్ మాత్రమే", en: "Stock only" },
  emergency: { te: "అత్యవసర వైద్యం: 108 కి కాల్ చేయండి.", en: "Medical emergency: call 108." },
} as const;
