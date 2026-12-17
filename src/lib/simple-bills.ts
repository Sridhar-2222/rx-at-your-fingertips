// Simple sales-bill page (owner, 28 Nov 2026): add photos → read → counted, or sent back to try again.
// Read bills are kept on this phone (localStorage) so totals show at once, and since 8 Dec 2026 (owner: "revive
// decision of 28 November") also saved to the shop's account through src/lib/read-bills.ts. Photos are never kept.
import { istDate, totalBills, type Bill, type DayTotals } from "./bill-totals";

const p = (en: string, te: string) => ({ en, te });
export const KEPT_KEY = (kind: string) => `rxf-bills-${kind}`;
const MAX_KEPT = 2000;
/** A photo is read at most this many times; after that it is declared unreadable (owner, 28 Nov 2026). */
export const MAX_TRIES = 3;
export type Missed<F> = { file: F; tries: number };

/** Photos that failed again get one more try counted; at MAX_TRIES they move from "try again" to "unable to read". */
export function nextMissed<F>(previous: readonly Missed<F>[], failedNow: readonly F[]): { retry: Missed<F>[]; unable: Missed<F>[] } {
  const was = new Map(previous.map((m) => [m.file, m.tries] as const));
  const all = failedNow.map((file) => ({ file, tries: (was.get(file) ?? 0) + 1 }));
  return { retry: all.filter((m) => m.tries < MAX_TRIES), unable: all.filter((m) => m.tries >= MAX_TRIES) };
}


/** Same bill twice (same number, date and total) is kept once; bills with no number are always kept. */
export function mergeBills(old: readonly Bill[], fresh: readonly Bill[]): Bill[] {
  const key = (b: Bill) => (b.bill_no ? `${b.bill_no}|${b.bill_date ?? ""}|${b.total ?? ""}` : null);
  const seen = new Set(old.map(key).filter((k): k is string => !!k));
  const out = [...old];
  for (const b of fresh) {
    const k = key(b);
    if (k && seen.has(k)) continue;
    if (k) seen.add(k);
    out.push(b);
  }
  return out.slice(-MAX_KEPT);
}

/** Total over every kept bill (all dates), or null when nothing is kept. */
export function keptTotals(bills: readonly Bill[]): DayTotals | null {
  const days = bills.map((b) => b.bill_date ?? istDate(b.photo_taken)).filter((d): d is string => !!d).sort();
  if (!days.length) return null;
  return totalBills([...bills], days[0]!, days[days.length - 1]!);
}

/** A read counts only with a total and the right kind; anything else goes back to be sent again. */
export function countsAsRead(b: Bill | null, kind: "sale" | "purchase"): b is Bill {
  return !!b && b.total != null && (b.kind ?? "sale") === kind;
}

export function loadKept(kind: string): Bill[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEPT_KEY(kind)) ?? "[]");
    return Array.isArray(v) ? (v as Bill[]) : [];
  } catch { return []; }
}
export function saveKept(kind: string, bills: readonly Bill[]): void {
  try { localStorage.setItem(KEPT_KEY(kind), JSON.stringify(bills)); } catch { /* private mode: totals still show this visit */ }
}

export const simpleUi = {
  add: p("📷 Add bill photos", "📷 బిల్లు ఫోటోలు జోడించండి"),
  reading: p("Reading", "చదువుతోంది"),
  read: p("bills read", "బిల్లులు చదివాం"),
  failed: p("could not be read", "చదవలేకపోయాం"),
  again: p("Try again", "మళ్లీ ప్రయత్నించండి"),
  onPhone: p("Kept on this phone", "ఈ ఫోన్‌లో ఉంది"),
  clear: p("Clear", "తీసివేయి"),
  total: p("Total", "మొత్తం"),
  specialSaved: { en: "special-category drug lines found and saved to your special-drug list. Please make their bills.", te: "ప్రత్యేక వర్గ మందుల లైన్లు దొరికి మీ ప్రత్యేక మందుల జాబితాలో సేవ్ అయ్యాయి. వాటికి బిల్లులు చేయండి." },
  specialOpen: { en: "Open list", te: "జాబితా చూడండి" },
  before: p("Before you start: this helps your business data. Better data comes only from clear photos: full bill, flat, in good light.", "మొదలుపెట్టే ముందు: ఇది మీ వ్యాపార డేటాకు సహాయం. స్పష్టమైన ఫోటోలతోనే మంచి డేటా వస్తుంది: పూర్తి బిల్లు, సమతలంగా, మంచి వెలుతురులో."),
  go: p("Continue", "కొనసాగండి"),
  cancel: p("Cancel", "వద్దు"),
  unable: p("Unable to read these bills", "ఈ బిల్లులు చదవలేకపోయాం"),
  clearOnly: p("This helps your business data. Better data comes only from clear photos: full bill, flat, in good light. Take them again.", "ఇది మీ వ్యాపార డేటాకు సహాయం. స్పష్టమైన ఫోటోలతోనే మంచి డేటా వస్తుంది: పూర్తి బిల్లు, సమతలంగా, మంచి వెలుతురులో. మళ్లీ తీయండి."),
};
