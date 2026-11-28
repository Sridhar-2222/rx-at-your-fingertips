// Simple sales-bill page (owner, 28 Nov 2026): add photos → read → counted, or sent back to try again.
// Read bills are kept on this phone only (localStorage), never saved online. Photos are never kept.
import { istDate, totalBills, type Bill, type DayTotals } from "./bill-totals";

const p = (en: string, te: string) => ({ en, te });
export const KEPT_KEY = (kind: string) => `rxf-bills-${kind}`;
const MAX_KEPT = 2000;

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
};
