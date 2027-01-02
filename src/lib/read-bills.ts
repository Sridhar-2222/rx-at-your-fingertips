import { supabase } from "@/integrations/supabase/client";
import { csvCell } from "@/lib/trade-export";
import type { Bill } from "@/lib/bill-totals";

// Read bills kept in the shop's account and sent to a computer (owner, 8 Dec 2026: "a provision for chemist to
// upload his data, purchase data, sales bills data into a computer"; "We will revive decision of 28 November ...
// it is all happening in app"). The bill page still shows its totals from the phone at once; every read bill is
// ALSO saved to the shop's account (save_read_bills), where the shop's owner/admin can download it as an Excel
// file. Photos are never kept, and customer names are never read. Database rules: …_read_bills.sql.

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });
export type ReadKind = "sale" | "purchase";
export type Period = "this_month" | "last_month" | "all";

export type SaveRow = {
  bill_no: string | null; bill_date: string | null; total: number; party: string | null; unsure: boolean; photo_taken: string | null;
  items: { name: string | null; qty: number | null; amount: number | null }[];
};
export type SavedBill = {
  id: string; kind: ReadKind; bill_no: string | null; bill_date: string | null; party: string | null; total: number;
  items: { name: string | null; qty: number | null; amount: number | null }[]; unsure: boolean; created_at: string;
};

/** A read bill as the database takes it. Bills with no total are never sent (they were not counted either). */
export function toSaveRow(b: Bill): SaveRow | null {
  if (b.total == null || !Number.isFinite(b.total) || b.total < 0) return null;
  return {
    bill_no: b.bill_no ?? null, bill_date: b.bill_date ?? null, total: b.total, party: b.supplier ?? null,
    unsure: b.unsure === true, photo_taken: b.photo_taken ?? null,
    items: (b.items ?? []).slice(0, 80).map((i) => ({ name: i.name ?? null, qty: i.qty ?? null, amount: i.amount ?? null })),
  };
}

// ---------- which bills on this phone are already in the account ----------
export const SYNCED_KEY = (biz: string, kind: string) => `rxf-bills-synced:${biz}:${kind}`;
/** How many of the phone's kept bills (counted from the oldest) are already saved for this shop. */
export function syncedCount(biz: string, kind: string): number {
  try { const n = Number(localStorage.getItem(SYNCED_KEY(biz, kind)) ?? "0"); return Number.isInteger(n) && n > 0 ? n : 0; } catch { return 0; }
}
export function setSyncedCount(biz: string, kind: string, n: number): void {
  try { localStorage.setItem(SYNCED_KEY(biz, kind), String(Math.max(0, n))); } catch { /* private mode: they are sent again next time; numbered bills are kept once */ }
}
/** The phone's bills that still have to be saved: everything after the first `synced`. */
export function unsynced<B>(kept: readonly B[], synced: number): B[] {
  return kept.slice(Math.min(Math.max(0, synced), kept.length));
}

export type SaveState = "saved" | "phone_only" | "not_ready";
/** Saves bills to the shop's account, 200 at a time. "not_ready" = the database step is not applied yet. */
export async function saveToAccount(biz: string, kind: ReadKind, bills: readonly Bill[]): Promise<SaveState> {
  const rows = bills.map(toSaveRow).filter((r): r is SaveRow => !!r);
  if (!rows.length) return "saved";
  type Rpc = (fn: string, args: Record<string, unknown>) => Promise<{ error: { message: string; code?: string } | null }>;
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await (supabase.rpc as unknown as Rpc)("save_read_bills", { p_business: biz, p_kind: kind, p_bills: rows.slice(i, i + 200) });
    if (error) return isNotReady(`${error.code ?? ""} ${error.message}`) ? "not_ready" : "phone_only";
  }
  return "saved";
}
export const isNotReady = (m: string) => /PGRST202|PGRST205|42P01|42883|does not exist|schema cache/i.test(m);

// ---------- period and file ----------
/** India-time month as YYYY-MM-DD bounds (from inclusive, to exclusive); "all" has none. */
export function periodDates(period: Period, now = new Date()): { from: string | null; to: string | null } {
  if (period === "all") return { from: null, to: null };
  const ist = new Date(now.getTime() + 330 * 60_000);
  let y = ist.getUTCFullYear(), m = ist.getUTCMonth();
  if (period === "last_month") { m -= 1; if (m < 0) { m = 11; y -= 1; } }
  const day = (yy: number, mm: number) => `${yy}-${String(mm + 1).padStart(2, "0")}-01`;
  return { from: day(y, m), to: day(m === 11 ? y + 1 : y, (m + 1) % 12) };
}
const istDay = (iso: string) => new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 10);
/** A bill belongs to the period by the date written on it, else by the day it was saved. */
export function inPeriod(b: Pick<SavedBill, "bill_date" | "created_at">, r: { from: string | null; to: string | null }): boolean {
  const d = b.bill_date ?? istDay(b.created_at);
  return (!r.from || d >= r.from) && (!r.to || d < r.to);
}

const BOM = "﻿";
const csv = (header: string[], rows: unknown[][]) => BOM + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";

/** One row per item line with the bill's details repeated (a bill with no lines gets one row), so Excel can total either way. */
export function readBillsCsv(kind: ReadKind, bills: readonly SavedBill[]): string {
  const header = ["Bill date", "Bill no", ...(kind === "purchase" ? ["Supplier"] : []), "Item", "Qty", "Amount", "Bill total", "Check needed", "Saved on"];
  const rows: unknown[][] = [];
  const sorted = [...bills].sort((a, b) => (a.bill_date ?? istDay(a.created_at)).localeCompare(b.bill_date ?? istDay(b.created_at)) || a.created_at.localeCompare(b.created_at));
  for (const b of sorted) {
    const lines = b.items.length ? b.items : [{ name: null, qty: null, amount: null }];
    lines.forEach((l, i) => rows.push([
      b.bill_date ?? "", b.bill_no ?? "", ...(kind === "purchase" ? [b.party ?? ""] : []),
      l.name ?? "", l.qty ?? "", l.amount ?? "", i === 0 ? b.total : "", b.unsure ? "yes" : "", istDay(b.created_at),
    ]));
  }
  return csv(header, rows);
}

export type StockRow = { product_name: string; batch: string | null; pack: string | null; quantity: number; mrp: number | null; expiry_date: string | null; bin: string | null };
export function stockCsv(rows: readonly StockRow[]): string {
  return csv(["Product", "Batch", "Pack", "Quantity", "MRP", "Expiry", "Rack"],
    [...rows].sort((a, b) => a.product_name.localeCompare(b.product_name)).map((r) => [r.product_name, r.batch ?? "", r.pack ?? "", r.quantity, r.mrp ?? "", r.expiry_date ?? "", r.bin ?? ""]));
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "shop";
export function exportFileName(what: "sales-bills" | "purchase-bills" | "stock-list", shop: string, period: Period | null, now = new Date()): string {
  const day = istDay(now.toISOString());
  return `${slug(shop)}-${what}${period ? `-${period.replace("_", "-")}` : ""}-${day}.csv`;
}

export const computerUi = {
  title: p("Send to my computer", "నా కంప్యూటర్‌కు పంపండి"),
  what: p("Download your shop's data as Excel files. Open this page on the computer, or download here and send the file to yourself.", "మీ షాప్ డేటాను Excel ఫైళ్లుగా డౌన్‌లోడ్ చేయండి. ఈ పేజీని కంప్యూటర్‌లో తెరవండి, లేదా ఇక్కడ డౌన్‌లోడ్ చేసి ఫైల్‌ను మీకే పంపుకోండి."),
  period: p("Period", "కాలం"),
  this_month: p("This month", "ఈ నెల"),
  last_month: p("Last month", "గత నెల"),
  all: p("All", "అన్నీ"),
  sales: p("Sales bills (read from photos)", "అమ్మకపు బిల్లులు (ఫోటోల నుంచి చదివినవి)"),
  purchases: p("Purchase bills (read from photos)", "కొనుగోలు బిల్లులు (ఫోటోల నుంచి చదివినవి)"),
  stock: p("Stock list with batch and expiry", "బ్యాచ్, గడువుతో స్టాక్ జాబితా"),
  distributorBills: p("Bills from distributors", "డిస్ట్రిబ్యూటర్ల బిల్లులు"),
  stockBook: p("Daily stock book", "రోజువారీ స్టాక్ పుస్తకం"),
  opens: p("Opens its own download screen", "దాని డౌన్‌లోడ్ స్క్రీన్ తెరుచుకుంటుంది"),
  download: p("Download", "డౌన్‌లోడ్"),
  share: p("Send file", "ఫైల్ పంపండి"),
  bills: p("bills", "బిల్లులు"),
  items: p("items", "ఐటెమ్‌లు"),
  nothing: p("Nothing saved for this period yet.", "ఈ కాలానికి ఇంకా ఏమీ సేవ్ కాలేదు."),
  done: p("File ready.", "ఫైల్ సిద్ధం."),
  ownerOnly: p("Only the shop owner or admin can download the shop's data.", "షాప్ ఓనర్ లేదా అడ్మిన్ మాత్రమే షాప్ డేటాను డౌన్‌లోడ్ చేయగలరు."),
  notShop: p("This page is for chemist shops.", "ఈ పేజీ కెమిస్ట్ షాపుల కోసం."),
  notReady: p("Saving bills to the shop account is not switched on yet.", "బిల్లులను షాప్ ఖాతాలో సేవ్ చేయడం ఇంకా ప్రారంభం కాలేదు."),
  failed: p("Could not make the file. Check the internet and try again.", "ఫైల్ తయారు కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి."),
  // on the bill page
  inAccount: p("Saved to the shop account", "షాప్ ఖాతాలో సేవ్ అయింది"),
  phoneOnly: p("On this phone only for now; it will be saved when the internet is back", "ప్రస్తుతానికి ఈ ఫోన్‌లోనే ఉంది; ఇంటర్నెట్ వచ్చాక సేవ్ అవుతుంది"),
  toComputer: p("Send to my computer", "నా కంప్యూటర్‌కు పంపండి"),
} satisfies Record<string, T>;
