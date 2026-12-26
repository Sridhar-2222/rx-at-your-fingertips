// v87 (live v86 + this) — 💊 కెమిస్ట్ AI / Chemist AI (owner, 5 Dec 2026, "URGENT — CHEMIST AI ENTRY POINT MISSING": the Hi role list had no
// Chemist row). One role row and the words Chemist / Medical shop / మెడికల్ షాప్ (typed, or a voice note that became words)
// open the existing Rx Desk workspace (/rx-desk). Rx Desk itself shows the owner home or the employee home from the shop
// membership (business_members.role); the bot only says which one and sends a ONE-TIME signed-in link (wa_go_create,
// 10 minutes) for a linked number that is a member of a medical shop. Others get the plain Rx Desk button (it asks them to
// sign in there) and the link page for this number. Rule 00: no product, patient or order words in these replies.
import type { Lang, Out } from "./bot.ts";
import type { ChemShop } from "./chemist.ts";
import { pharmaOut } from "./pharma.ts";

/** v133 (owner FINAL DECISION 14 Dec 2026, item 4): CHEMIST opens the new Bharose Pharma; the old Rx Desk reply is kept for
 *  rollback. Rollback = set this to "rxdesk" (no other change). RX / RX DESK always open Rx Desk (its own name, no conflict). */
export const CHEMIST_OPENS: "pharma" | "rxdesk" = "pharma";

export const CHEM_AI_ROW = "hm.r.chemist";
export const CHEM_AI_TITLE: [string, string] = CHEMIST_OPENS === "pharma" ? ["💊 భరోసే ఫార్మా", "💊 Bharose Pharma"] : ["💊 కెమిస్ట్ AI", "💊 Chemist AI"];
export const CHEM_AI_NOTE: [string, string] = ["మీ షాప్ డెస్క్: యజమాని, ఉద్యోగులు", "Your shop desk: owner and staff"];

// Whole message only, so a sentence that merely mentions a chemist is not taken over.
const WORDS = new Set([
  "chemist", "chemist ai", "chemists", "pharmacy", "medical shop", "medical store", "medicals", "rx desk", "rxdesk",
  "chemist desk", "my shop desk", "open rx desk", "open chemist ai",
  "కెమిస్ట్", "కెమిస్ట్ ai", "కెమిస్ట్ ఏఐ", "కెమిస్ట్ డెస్క్", "మెడికల్ షాప్", "మెడికల్ స్టోర్", "మెడికల్", "ఫార్మసీ",
  "ఆర్ఎక్స్ డెస్క్", "కెమిస్ట్ ఏ ఐ", "💊",
]);

// Words that name Rx Desk itself (not the chemist role): they keep opening Rx Desk.
const RX_DESK_WORDS = new Set(["rx desk", "rxdesk", "open rx desk", "ఆర్ఎక్స్ డెస్క్"]);
const norm = (t: string) => t.toLowerCase().replace(/[.!?।,]+$/u, "").replace(/\s+/g, " ").trim();
/** v133: is this whole message one of the Rx Desk names (not the chemist role)? */
export function isRxDeskWord(text: string | undefined | null): boolean {
  return RX_DESK_WORDS.has(norm((text ?? "").trim()));
}

/** Is this whole message a request for Chemist AI? (row tap, or the words in Telugu / English, any case, end marks ignored) */
export function isChemAi(text: string | undefined | null): boolean {
  const t = (text ?? "").trim();
  if (t === CHEM_AI_ROW) return true;
  const s = t.toLowerCase().replace(/[.!?।,]+$/u, "").replace(/\s+/g, " ").trim();
  if (!s || s.length > 40) return false;
  if (WORDS.has(s)) return true;
  // Voice notes often add a polite word: "chemist please", "కెమిస్ట్ AI కావాలి", "open medical shop".
  const core = s.replace(/^(open|i am a|i'm a|i am|నేను)\s+/u, "").replace(/\s+(please|plz|కావాలి|తెరవండి|ఓపెన్)$/u, "").trim();
  return WORDS.has(core);
}

export type ChemAiOps = {
  appBase: string;
  linked(n: string): Promise<boolean>;
  shops(n: string): Promise<ChemShop[]>;
  goCode(n: string, path: string): Promise<string | null>;
  remember?(n: string): Promise<void>;
  /** true while another bot step waits for this number's answer (wa_pending, not expired): typed words are left to it. */
  busy?(n: string): Promise<boolean>;
};

/** Should this message open Chemist AI? A row tap always does; the words only when no other step is waiting for an answer
 *  (so "chemist" typed as a job title inside Job Zone stays with Job Zone). */
export async function wantsChemAi(n: string, text: string | undefined | null, ops: Pick<ChemAiOps, "busy">): Promise<boolean> {
  if ((text ?? "").trim() === CHEM_AI_ROW) return true;
  if (!isChemAi(text)) return false;
  return !(ops.busy ? await ops.busy(n).catch(() => false) : false);
}

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
const isOwner = (role: string) => role === "owner" || role === "admin";
export const RX_DESK_PATH = "/rx-desk";

/** The CHEMIST reply: v133 the Bharose Pharma button alone (CHEMIST_OPENS "pharma"), else the old Rx Desk reply. */
export async function chemistAi(n: string, lang: Lang, ops: ChemAiOps): Promise<Out[]> {
  if (CHEMIST_OPENS === "pharma") {
    if (ops.remember) await ops.remember(n).catch(() => undefined);
    return [pharmaOut("home", lang)];
  }
  return await rxDesk(n, lang, ops);
}

/** The Rx Desk reply (RX / RX DESK, and CHEMIST on rollback). Never throws for a missing link: falls back to the plain
 *  Rx Desk button. */
export async function rxDesk(n: string, lang: Lang, ops: ChemAiOps): Promise<Out[]> {
  const base = ops.appBase.replace(/\/+$/, "");
  const plain = base + RX_DESK_PATH;
  const btn = T(lang, "Rx Desk తెరవండి", "Open Rx Desk");
  const image = base + "/posters/chemist.jpg";
  if (ops.remember) await ops.remember(n).catch(() => undefined);
  if (!(await ops.linked(n))) {
    return [
      { text: T(lang,
        "💊 కెమిస్ట్ AI — Rx Desk\nమీ షాప్ ఈమెయిల్ ఖాతాతో Rx Desk లో సైన్ ఇన్ చేయండి. యజమాని, ఉద్యోగులు ఇద్దరికీ వేరే స్క్రీన్లు.\nఈ నంబర్‌ను మీ ఖాతాకు కలిపితే ఇక్కడి నుండి ఒక్క నొక్కుతో తెరుచుకుంటుంది: " + base + "/whatsapp-link",
        "💊 Chemist AI — Rx Desk\nSign in to Rx Desk with your shop's email account. Owners and employees each get their own screen.\nLink this number to your account and it opens from here in one tap: " + base + "/whatsapp-link"),
        cta: { button: btn, url: plain, image } },
    ];
  }
  const shops = (await ops.shops(n).catch(() => [] as ChemShop[])).filter((s) => s.kind === "chemist");
  if (!shops.length) {
    return [{ text: T(lang,
      "💊 కెమిస్ట్ AI: ఈ నంబర్ ఖాతాలో మెడికల్ షాప్ లేదు.\n• యజమాని: Rx Desk తెరిచి మీ షాప్ ప్రారంభించండి.\n• ఉద్యోగి: మీ యజమాని Rx Desk → ఉద్యోగులు లో మీ ఈమెయిల్ చేర్చాలి.",
      "💊 Chemist AI: the account on this number has no medical shop.\n• Owner: open Rx Desk and set up your shop.\n• Employee: ask your owner to add your email in Rx Desk → Staff."),
      cta: { button: btn, url: plain, image } }];
  }
  const code = await ops.goCode(n, RX_DESK_PATH).catch(() => null);
  const url = code ? `${base}/go/${code}` : plain;
  const lines = shops.slice(0, 3).map((s) => `• ${s.name} — ${isOwner(s.role) ? T(lang, "యజమాని", "Owner") : T(lang, "ఉద్యోగి", "Employee")}`);
  const owner = shops.some((s) => isOwner(s.role));
  const how = code
    ? T(lang, "కింద నొక్కండి — సైన్ ఇన్ అయి Rx Desk తెరుచుకుంటుంది (ఒక్కసారి, 10 నిమిషాలు).", "Tap below — you are signed in and Rx Desk opens (once, 10 minutes).")
    : T(lang, "కింద నొక్కండి, Rx Desk లో సైన్ ఇన్ చేయండి.", "Tap below and sign in to Rx Desk.");
  const extra = owner ? T(lang, "\nచాట్‌లోనే: TODAY, MONEY, DUES, STAFF", "\nIn this chat: TODAY, MONEY, DUES, STAFF") : "";
  return [{ text: `💊 ${T(lang, "కెమిస్ట్ AI", "Chemist AI")}\n${lines.join("\n")}\n${how}${extra}`, cta: { button: btn, url, image } }];
}
