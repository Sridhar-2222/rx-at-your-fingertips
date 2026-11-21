// Orders & Quotes, step 3 of the universal Business & Customer apps (owner, 9 Nov 2026). Customer → order;
// business → quote (prices); customer → accept / decline; business → ready → done. Database: customer_vault.biz_orders,
// changed only through checked functions (migration 20261109161348). The other side gets our own phone alert (Rule 00: no WhatsApp).
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Status = "requested" | "quoted" | "accepted" | "declined" | "ready" | "done" | "cancelled";
export type Line = { name: string; qty: number; unit?: string; price_paise?: number };
export type Order = {
  id: string; business_id: string; customer_id: string; number: number; started_by: "customer" | "business"; status: Status;
  lines: Line[]; note: string | null; reply: string | null; total_paise: number | null; valid_until: string | null;
  cancelled_by: "customer" | "business" | null; created_at: string; updated_at: string;
};

const db = () => (supabase as unknown as SupabaseClient).schema("customer_vault");
async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
const COLS = "id, business_id, customer_id, number, started_by, status, lines, note, reply, total_paise, valid_until, cancelled_by, created_at, updated_at";
export async function businessOrders(businessId: string): Promise<Order[]> {
  const { data, error } = await db().from("biz_orders").select(COLS).eq("business_id", businessId).order("updated_at", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as Order[];
}
export async function myOrders(): Promise<Order[]> {
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) throw new Error("not_signed_in");
  const { data, error } = await db().from("biz_orders").select(COLS).eq("customer_id", uid).order("updated_at", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as Order[];
}
/** Names and WhatsApp numbers of businesses (any I ordered from, including ones I left). */
export async function businessNames(ids: string[]): Promise<Map<string, { name: string; phone: string | null }>> {
  if (!ids.length) return new Map();
  const { data, error } = await db().from("businesses").select("id, name, phone").in("id", ids);
  if (error) throw new Error(error.message);
  return new Map(((data ?? []) as { id: string; name: string; phone: string | null }[]).map((b) => [b.id, { name: b.name, phone: b.phone }]));
}
export const placeOrder = (businessId: string, lines: Line[], note: string) =>
  rpc<string>("place_order", { p_business: businessId, p_lines: lines.map(({ price_paise: _p, ...l }) => l), p_note: note.trim() || null });
export const quoteOrder = (orderId: string, lines: Line[], reply: string, validUntil: string | null) =>
  rpc<number>("quote_order", { p_order: orderId, p_lines: lines, p_reply: reply.trim() || null, p_valid_until: validUntil || null });
export const createQuote = (businessId: string, customerId: string, lines: Line[], reply: string, validUntil: string | null) =>
  rpc<string>("create_quote", { p_business: businessId, p_customer: customerId, p_lines: lines, p_reply: reply.trim() || null, p_valid_until: validUntil || null });
export const answerQuote = (orderId: string, accept: boolean) => rpc<string>("answer_quote", { p_order: orderId, p_accept: accept });
export const setOrderStatus = (orderId: string, status: "ready" | "done" | "cancelled") => rpc<string>("set_order_status", { p_order: orderId, p_status: status });

// ---- Pure helpers (tested) ----
/** "420", "420.5", "₹1,200.75" → paise; null when not a valid amount. */
export function parseRupees(s: string): number | null {
  const t = s.replace(/[₹,\s]/g, "");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(t)) return null;
  const [r, p = ""] = t.split(".");
  return Number(r) * 100 + Number((p + "00").slice(0, 2));
}
/** Quantities like "10", "1.5" (up to 3 decimals, more than 0, at most 100 000). */
export function parseQty(s: string): number | null {
  const t = s.replace(/,/g, "").trim();
  if (!/^\d{1,6}(\.\d{1,3})?$/.test(t)) return null;
  const n = Number(t);
  return n > 0 && n <= 100000 ? n : null;
}
/** Same rounding as the database (round(qty × price)). */
export const lineTotal = (l: Line) => Math.round(l.qty * (l.price_paise ?? 0));
export const total = (lines: Line[]) => lines.reduce((a, l) => a + lineTotal(l), 0);
/** ₹ with Indian grouping; paise shown only when there are some. */
export function rupees(paise: number): string {
  const r = paise / 100;
  return "₹" + r.toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 });
}
export const qtyText = (l: Pick<Line, "qty" | "unit">) => `${Number(l.qty).toLocaleString("en-IN", { maximumFractionDigits: 3 })}${l.unit ? ` ${l.unit}` : ""}`;
export const orderRef = (o: Pick<Order, "number">) => `#${o.number}`;
export const isExpired = (o: Pick<Order, "status" | "valid_until">, today = new Date().toISOString().slice(0, 10)) =>
  o.status === "quoted" && !!o.valid_until && o.valid_until < today;

/** Which list an order sits in on the business side. */
export type Bucket = "new" | "waiting" | "todo" | "closed";
export function bucketOf(s: Status): Bucket {
  if (s === "requested") return "new";
  if (s === "quoted") return "waiting";
  if (s === "accepted" || s === "ready") return "todo";
  return "closed";
}
/** What each side may do now (the database checks the same rules). */
export function businessActions(s: Status): ("quote" | "ready" | "done" | "cancel")[] {
  if (s === "requested" || s === "quoted") return ["quote", "cancel"];
  if (s === "accepted") return ["ready", "done", "cancel"];
  if (s === "ready") return ["done", "cancel"];
  return [];
}
export function customerActions(s: Status): ("accept" | "decline" | "cancel")[] {
  if (s === "quoted") return ["accept", "decline", "cancel"];
  if (s === "requested") return ["cancel"];
  return [];
}

/** The message a customer sends from their own WhatsApp after ordering. */
export function orderMessage(o: Pick<Order, "number" | "lines" | "note">, businessName: string, lang: "en" | "te", origin = "https://rx-fingertip.lovable.app"): string {
  const items = o.lines.map((l) => `• ${l.name} × ${qtyText(l)}`).join("\n");
  return lang === "te"
    ? `${businessName} గారికి, నేను Fingertip లో ఆర్డర్ ${orderRef(o)} పంపాను:\n${items}${o.note ? `\n${o.note}` : ""}\nధర పంపండి: ${origin}/business-app`
    : `Hello ${businessName}, I sent order ${orderRef(o)} on Fingertip:\n${items}${o.note ? `\n${o.note}` : ""}\nPlease send the price: ${origin}/business-app`;
}
/** The message a business sends from its own WhatsApp after quoting. */
export function quoteMessage(o: Pick<Order, "number" | "lines" | "reply" | "valid_until">, businessName: string, lang: "en" | "te", origin = "https://rx-fingertip.lovable.app"): string {
  const items = o.lines.map((l) => `• ${l.name} × ${qtyText(l)} = ${rupees(lineTotal(l))}`).join("\n");
  const sum = rupees(total(o.lines));
  const until = o.valid_until ? new Date(`${o.valid_until}T00:00:00`).toLocaleDateString("en-IN") : null;
  return lang === "te"
    ? `${businessName} నుండి కోట్ ${orderRef(o)}:\n${items}\nమొత్తం: ${sum}${until ? `\n${until} వరకు చెల్లుతుంది` : ""}${o.reply ? `\n${o.reply}` : ""}\nఅంగీకరించడానికి: ${origin}/customer-app`
    : `Quote ${orderRef(o)} from ${businessName}:\n${items}\nTotal: ${sum}${until ? `\nValid until ${until}` : ""}${o.reply ? `\n${o.reply}` : ""}\nAccept or decline: ${origin}/customer-app`;
}

const p = (en: string, te: string) => ({ en, te });
export const STATUS_TEXT: Record<Status, { en: string; te: string }> = {
  requested: p("Waiting for price", "ధర కోసం వేచి ఉంది"),
  quoted: p("Quote sent", "కోట్ పంపారు"),
  accepted: p("Accepted", "అంగీకరించారు"),
  declined: p("Declined", "తిరస్కరించారు"),
  ready: p("Ready", "సిద్ధం"),
  done: p("Done", "పూర్తయింది"),
  cancelled: p("Cancelled", "రద్దు"),
};
export const orderUi = {
  new: p("New", "కొత్తవి"),
  waiting: p("Waiting", "వేచి ఉన్నవి"),
  todo: p("To deliver", "ఇవ్వాల్సినవి"),
  closed: p("Closed", "ముగిసినవి"),
  none: p("Nothing here.", "ఇక్కడ ఏమీ లేదు."),
  newQuote: p("+ New quote", "+ కొత్త కోట్"),
  customer: p("Customer", "కస్టమర్"),
  pickCustomer: p("Choose a customer", "కస్టమర్‌ను ఎంచుకోండి"),
  noCustomers: p("No customers have joined yet. Share your QR first.", "ఇంకా కస్టమర్లు చేరలేదు. ముందు మీ QR పంచుకోండి."),
  item: p("Item", "వస్తువు"),
  qty: p("Qty", "సంఖ్య"),
  unit: p("Unit", "యూనిట్"),
  price: p("Price ₹ (each)", "ధర ₹ (ఒక్కొక్కటి)"),
  addLine: p("+ Add item", "+ వస్తువు చేర్చండి"),
  removeLine: p("Remove item", "వస్తువు తీసివేయండి"),
  note: p("Note (optional)", "నోట్ (ఐచ్ఛికం)"),
  reply: p("Message to the customer (optional)", "కస్టమర్‌కు సందేశం (ఐచ్ఛికం)"),
  validUntil: p("Valid until (optional)", "చెల్లుబాటు తేదీ (ఐచ్ఛికం)"),
  total: p("Total", "మొత్తం"),
  sendQuote: p("Send quote", "కోట్ పంపండి"),
  requote: p("Change prices", "ధరలు మార్చండి"),
  ready: p("Mark ready", "సిద్ధం అని గుర్తించండి"),
  done: p("Mark done", "పూర్తయింది అని గుర్తించండి"),
  cancel: p("Cancel order", "ఆర్డర్ రద్దు చేయండి"),
  cancelAsk: p("Cancel this order?", "ఈ ఆర్డర్ రద్దు చేయాలా?"),
  yes: p("Yes, cancel", "అవును, రద్దు"),
  no: p("No", "వద్దు"),
  tellCustomer: p("The customer's phone gets an alert to open the app.", "కస్టమర్ ఫోన్‌కు యాప్ తెరవమని అలర్ట్ వెళ్తుంది."),
  tellShop: p("The shop's phone gets an alert to open the app.", "షాప్ ఫోన్‌కు యాప్ తెరవమని అలర్ట్ వెళ్తుంది."),
  order: p("Order", "ఆర్డర్"),
  placeOrder: p("Send order", "ఆర్డర్ పంపండి"),
  orderSent: p("Order sent. The shop will reply with prices.", "ఆర్డర్ పంపాం. షాప్ ధరలతో జవాబు ఇస్తుంది."),
  quoteSent: p("Quote sent.", "కోట్ పంపాం."),
  myOrders: p("My orders & quotes", "నా ఆర్డర్లు & కోట్‌లు"),
  noOrders: p("No orders yet. Tap Order on a business above.", "ఇంకా ఆర్డర్లు లేవు. పైన ఒక వ్యాపారంపై Order నొక్కండి."),
  accept: p("Accept", "అంగీకరించండి"),
  decline: p("Decline", "తిరస్కరించండి"),
  expired: p("This quote has expired. Ask the shop for a new one.", "ఈ కోట్ గడువు ముగిసింది. షాప్‌ను కొత్తది అడగండి."),
  from: p("From", "నుండి"),
  left: p("(customer left)", "(కస్టమర్ వదిలేశారు)"),
  cancelledBy: p("cancelled by", "రద్దు చేసినవారు"),
  byCustomer: p("customer", "కస్టమర్"),
  byBusiness: p("shop", "షాప్"),
  shopNote: p("Shop says", "షాప్ సందేశం"),
};
/** Database error codes → plain words. */
export function orderError(message: string): { en: string; te: string } {
  if (message.includes("price_needed")) return p("Every item needs a price.", "ప్రతి వస్తువుకూ ధర కావాలి.");
  if (message.includes("bad_qty")) return p("Check the quantities.", "సంఖ్యలు సరిచూడండి.");
  if (message.includes("bad_price")) return p("Check the prices.", "ధరలు సరిచూడండి.");
  if (message.includes("bad_item") || message.includes("no_items")) return p("Write at least one item.", "కనీసం ఒక వస్తువు రాయండి.");
  if (message.includes("too_many_items")) return p("At most 50 items in one order.", "ఒక ఆర్డర్‌లో గరిష్ఠంగా 50 వస్తువులు.");
  if (message.includes("too_many_open")) return p("You already have 20 open orders here. Wait for the shop to finish some.", "ఇక్కడ ఇప్పటికే 20 ఆర్డర్లు తెరిచి ఉన్నాయి. షాప్ కొన్ని పూర్తి చేసే వరకు ఆగండి.");
  if (message.includes("not_joined")) return p("This customer is no longer joined.", "ఈ కస్టమర్ ఇప్పుడు చేరి లేరు.");
  if (message.includes("quote_expired")) return orderUi.expired;
  if (message.includes("wrong_status")) return p("This order changed. Pull down to refresh.", "ఈ ఆర్డర్ మారింది. రిఫ్రెష్ చేయండి.");
  if (message.includes("bad_date")) return p("The date has passed.", "ఆ తేదీ దాటిపోయింది.");
  return p("Could not save. Check the internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.");
}
