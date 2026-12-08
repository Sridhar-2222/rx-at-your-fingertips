// Bharose Business home (owner, 7 Dec 2026: "Home is ONLY a dashboard: small preview cards, NOT full lists. Each major
// thing gets its OWN full page when tapped." Design approved on the Bharose Work demo canvas). Pure rules, tested in
// biz-home.test.ts: today's three numbers, the activity feed built from data the business already has (orders,
// khata receipts/payments, customers who joined, catalogue items), its filters, and short times. No database change.
import { STATUS_TEXT, orderRef, rupees, type Order } from "@/lib/biz-orders";
import type { BizCustomer } from "@/lib/biz-app";
import type { CatalogItem } from "@/lib/biz-catalog";

const p = (en: string, te: string) => ({ en, te });
export type Txt = { en: string; te: string };

/** How many items a preview card shows before "See all". */
export const PREVIEW = 3;

/** India date (YYYY-MM-DD) of a moment. */
export const istDay = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export type Summary = { ordersToday: number; waiting: number; newCustomers: number };
export function todaySummary(orders: Pick<Order, "status" | "created_at">[], customers: Pick<BizCustomer, "joined_at">[], now = new Date()): Summary {
  const today = istDay(now);
  return {
    ordersToday: orders.filter((o) => istDay(o.created_at) === today).length,
    waiting: orders.filter((o) => o.status === "requested" || o.status === "accepted").length,
    newCustomers: customers.filter((c) => c.joined_at && istDay(c.joined_at) === today).length,
  };
}

/** Khata money rows the feed needs (members read them under khata_events_read). */
export type MoneyEvent = { id: string; kind: string; amount_paise: number; status: string; created_at: string };

export type ActKind = "order" | "pay" | "cust" | "cat";
export type Activity = { id: string; kind: ActKind; text: Txt; at: string };

const ORDER_MOVES = new Set(["accepted", "declined", "ready", "done", "cancelled"]);

/** One short line per thing that happened, newest first. Only facts present in the rows are used. */
export function activityFeed(
  orders: Order[], customers: BizCustomer[], items: CatalogItem[], money: MoneyEvent[], limit = 60,
): Activity[] {
  const out: Activity[] = [];
  for (const o of orders) {
    const ref = orderRef(o);
    out.push({
      id: `o:${o.id}`, kind: "order", at: o.created_at,
      text: o.started_by === "business" ? p(`Quote sent · ${ref}`, `కోట్ పంపారు · ${ref}`) : p(`Order received · ${ref}`, `ఆర్డర్ వచ్చింది · ${ref}`),
    });
    if (ORDER_MOVES.has(o.status) && o.updated_at !== o.created_at) {
      const s = STATUS_TEXT[o.status];
      out.push({ id: `os:${o.id}`, kind: "order", at: o.updated_at, text: p(`${s.en} · ${ref}`, `${s.te} · ${ref}`) });
    }
  }
  for (const m of money) {
    if (m.status !== "posted") continue;
    const amt = rupees(m.amount_paise);
    if (m.kind === "receipt") out.push({ id: `m:${m.id}`, kind: "pay", at: m.created_at, text: p(`Money received · ${amt}`, `డబ్బు వచ్చింది · ${amt}`) });
    else if (m.kind === "payment") out.push({ id: `m:${m.id}`, kind: "pay", at: m.created_at, text: p(`Money paid · ${amt}`, `డబ్బు చెల్లించారు · ${amt}`) });
  }
  for (const c of customers) {
    if (!c.joined_at) continue;
    const who = c.display_name?.trim();
    out.push({ id: `c:${c.customer_id}`, kind: "cust", at: c.joined_at, text: who ? p(`New customer · ${who}`, `కొత్త కస్టమర్ · ${who}`) : p("New customer", "కొత్త కస్టమర్") });
  }
  for (const i of items) out.push({ id: `i:${i.id}`, kind: "cat", at: i.updated_at, text: p(`Catalogue · ${i.name}`, `క్యాటలాగ్ · ${i.name}`) });
  return out.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, limit);
}

export type ActFilter = "all" | ActKind;
export const FILTERS: { id: ActFilter; label: Txt }[] = [
  { id: "all", label: p("All", "అన్నీ") },
  { id: "order", label: p("Orders", "ఆర్డర్లు") },
  { id: "pay", label: p("Payments", "పేమెంట్లు") },
  { id: "cust", label: p("Customers", "కస్టమర్లు") },
  { id: "cat", label: p("Catalogue", "క్యాటలాగ్") },
];
export const filterFeed = (feed: Activity[], f: ActFilter) => (f === "all" ? feed : feed.filter((a) => a.kind === f));

/** Short time: "5 min", "2 hr", "Yesterday", "3 days", else the date. */
export function shortTime(at: string, now = new Date()): Txt {
  const mins = Math.max(0, Math.floor((now.getTime() - new Date(at).getTime()) / 60000));
  if (mins < 1) return p("now", "ఇప్పుడే");
  if (mins < 60) return p(`${mins} min`, `${mins} ని.`);
  const hrs = Math.floor(mins / 60);
  const days = Math.round((new Date(istDay(now)).getTime() - new Date(istDay(at)).getTime()) / 86400000);
  if (days <= 0) return p(`${hrs} hr`, `${hrs} గం.`);
  if (days === 1) return p("Yesterday", "నిన్న");
  if (days < 7) return p(`${days} days`, `${days} రోజులు`);
  const d = new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return p(d, d);
}

export const homeUi = {
  ordersToday: p("Orders today", "నేటి ఆర్డర్లు"),
  waiting: p("Waiting", "వేచి ఉన్నవి"),
  newCustomers: p("New customers", "కొత్త కస్టమర్లు"),
  catalogue: p("Catalogue", "క్యాటలాగ్"),
  orders: p("Orders", "ఆర్డర్లు"),
  activities: p("Activities", "కార్యకలాపాలు"),
  customersKhata: p("Customers · Khata", "కస్టమర్లు · ఖాతా"),
  seeAll: p("See all", "అన్నీ"),
  newestFirst: p("Newest first", "కొత్తవి ముందు"),
  nothingYet: p("Nothing yet", "ఇంకా ఏమీ లేదు"),
  noPrice: p("Price not set", "ధర లేదు"),
  items: (n: number) => p(`${n} item${n === 1 ? "" : "s"}`, `${n} వస్తువులు`),
  more: p("More", "మరిన్ని"),
  home: p("Home", "హోమ్"),
  alerts: p("Alerts", "అలర్ట్స్"),
  help: p("Help", "సహాయం"),
  about: p("About", "గురించి"),
  aboutLine: p("Bharose Business: your catalogue, orders, customers and khata in one place. Customers join only when they agree.", "భరోసే బిజినెస్: మీ క్యాటలాగ్, ఆర్డర్లు, కస్టమర్లు, ఖాతా ఒకే చోట. కస్టమర్లు ఒప్పుకుంటేనే చేరతారు."),
  suggest: p("Suggest a change", "మార్పు సూచించండి"),
  suggestHint: p("What should change on this page?", "ఈ పేజీలో ఏం మార్చాలి?"),
  copy: p("Copy and paste in the chat", "కాపీ చేసి చాట్‌లో పేస్ట్ చేయండి"),
  copied: p("Copied — paste it in the Claude chat and send", "కాపీ అయింది — Claude చాట్‌లో పేస్ట్ చేసి పంపండి"),
  couldntRead: p("Couldn't read", "చదవలేకపోయాం"),
  tryAgain: p("Try again", "మళ్ళీ"),
};

/** Help page lines: one per card, function names only. */
export const HELP: { title: Txt; line: Txt }[] = [
  { title: homeUi.catalogue, line: p("Your items with photo and price. Add, change, share.", "ఫోటో, ధరతో మీ వస్తువులు. చేర్చండి, మార్చండి, షేర్ చేయండి.") },
  { title: homeUi.orders, line: p("Orders from your customers. Give price, mark ready.", "కస్టమర్ల ఆర్డర్లు. ధర ఇవ్వండి, సిద్ధం అని గుర్తించండి.") },
  { title: homeUi.activities, line: p("Everything that happened, newest first.", "జరిగినవన్నీ, కొత్తవి ముందు.") },
  { title: homeUi.customersKhata, line: p("Customers who joined, and money in the khata.", "చేరిన కస్టమర్లు, ఖాతాలో డబ్బు.") },
];
