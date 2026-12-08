// Morning to-do list (owner, 18 Nov 2026: "every morning app gives a things to do list: customer communication,
// staff, accounting insights, shortages, expiries, seasonal requisitions..."). Plan: docs/DAILY-COMPANION-PLAN.md.
// v1 = chemist + distributor, ONLY from data the app already holds (no database change). Pure rules here: every item
// has a level, a reason and one action. Every number comes from the person's own records; nothing is guessed.

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Level = "must" | "should" | "week";
export type Area = "customers" | "shortages" | "expiry" | "accounts" | "seasonal" | "compliance";
export type Item = {
  /** Stable per type + subject, used for done / later / not-for-me. */
  id: string;
  /** The kind of item, used to hide a kind after repeated "not for me". */
  kind: string;
  area: Area;
  level: Level;
  text: T;
  why: T;
  action?: { to: string; label: T };
  /** How many (patients, items, batches, parties) and how much money, so a line can be told without names
   *  (bot v35 sends counts only on WhatsApp: no medicine or patient names there). */
  n?: number;
  amount?: number;
};

// ---------- inputs (shapes the data layer returns) ----------
export type StockRow = { id: string; product_name: string; quantity: number; mrp: number | null; expiry_date: string | null };
export type SaleRow = { entry_id: string; qty: number; moved_on: string };
export type OrderRow = { id: string; status: string; patient_name: string; created_at: string; updated_at: string };
export type Totals = { yesterday: number | null; weekAvg: number | null };
export type Balance = { name: string; outstanding: number; i_am: "chemist" | "distributor" };
export type Inputs = {
  role: "chemist" | "distributor";
  today: string; // yyyy-mm-dd (India)
  stock: StockRow[] | null; // null = could not read
  sales: SaleRow[] | null; // last 30 days
  orders: OrderRow[] | null;
  totals: Totals | null;
  balances: Balance[] | null;
};

export const rupees = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const DAY = 86_400_000;
const days = (a: string, b: string) => Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / DAY);
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const names = (xs: string[], max = 3) => xs.slice(0, max).join(", ") + (xs.length > max ? ` +${xs.length - max}` : "");
/** English plural: "1 batch", "2 batches". */
const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Per product: stock left, sold in the last 30 days, days left at that rate. */
export function productPicture(stock: StockRow[], sales: SaleRow[]) {
  const nameOf = new Map(stock.map((s) => [s.id, key(s.product_name)]));
  const shown = new Map<string, string>();
  const left = new Map<string, number>();
  for (const s of stock) {
    const k = key(s.product_name);
    if (!shown.has(k)) shown.set(k, s.product_name.trim());
    left.set(k, (left.get(k) ?? 0) + Math.max(0, Number(s.quantity) || 0));
  }
  const sold = new Map<string, number>();
  for (const m of sales) {
    const k = nameOf.get(m.entry_id);
    if (k) sold.set(k, (sold.get(k) ?? 0) + Math.abs(Number(m.qty) || 0));
  }
  return [...shown.entries()].map(([k, name]) => {
    const qty = left.get(k) ?? 0, s30 = sold.get(k) ?? 0, perDay = s30 / 30;
    return { name, qty, sold30: s30, perDay, daysLeft: perDay > 0 ? qty / perDay : Infinity };
  });
}

/** Telangana season hints by month (1–12). General buying patterns, never medical advice. */
export const SEASON: Record<number, { what: T; stock: T }> = {
  1: { what: p("Cold weather and Sankranti", "చలి, సంక్రాంతి"), stock: p("cough syrups, inhalers, moisturisers", "దగ్గు మందులు, ఇన్‌హేలర్లు, మాయిశ్చరైజర్లు") },
  2: { what: p("End of winter", "చలి ముగింపు"), stock: p("inhalers, allergy tablets, skin creams", "ఇన్‌హేలర్లు, అలర్జీ మాత్రలు, చర్మ క్రీములు") },
  3: { what: p("Summer begins", "ఎండలు మొదలు"), stock: p("ORS, electrolyte drinks, sunscreen", "ఓఆర్ఎస్, ఎలక్ట్రోలైట్ డ్రింక్స్, సన్‌స్క్రీన్") },
  4: { what: p("Peak summer heat", "తీవ్రమైన ఎండలు"), stock: p("ORS, antifungal powders, eye drops", "ఓఆర్ఎస్, ఫంగస్ పౌడర్లు, కంటి చుక్కలు") },
  5: { what: p("Peak summer heat", "తీవ్రమైన ఎండలు"), stock: p("ORS, electrolyte drinks, prickly-heat powders", "ఓఆర్ఎస్, ఎలక్ట్రోలైట్ డ్రింక్స్, చెమటకాయల పౌడర్") },
  6: { what: p("Schools reopen, monsoon starts", "బడులు తెరుచుకుంటాయి, వర్షాలు మొదలు"), stock: p("children's fever syrups, vitamins, repellents", "పిల్లల జ్వరం సిరప్‌లు, విటమిన్లు, దోమల మందులు") },
  7: { what: p("Monsoon: fevers and stomach infections", "వర్షాకాలం: జ్వరాలు, కడుపు ఇన్ఫెక్షన్లు"), stock: p("ORS, paracetamol, repellents, antifungals", "ఓఆర్ఎస్, పారాసిటమాల్, దోమల మందులు, ఫంగస్ మందులు") },
  8: { what: p("Monsoon: dengue and malaria season", "వర్షాకాలం: డెంగ్యూ, మలేరియా సీజన్"), stock: p("ORS, paracetamol, repellents", "ఓఆర్ఎస్, పారాసిటమాల్, దోమల మందులు") },
  9: { what: p("Dengue season peaks", "డెంగ్యూ ఎక్కువ"), stock: p("ORS, paracetamol, repellents, thermometers", "ఓఆర్ఎస్, పారాసిటమాల్, దోమల మందులు, థర్మామీటర్లు") },
  10: { what: p("Bathukamma, Dasara; fevers continue", "బతుకమ్మ, దసరా; జ్వరాలు కొనసాగుతాయి"), stock: p("ORS, paracetamol, antacids", "ఓఆర్ఎస్, పారాసిటమాల్, ఆంటాసిడ్లు") },
  11: { what: p("Diwali and early winter", "దీపావళి, చలి మొదలు"), stock: p("burn creams, inhalers, glucometer strips", "కాలిన గాయాల క్రీమ్, ఇన్‌హేలర్లు, షుగర్ స్ట్రిప్స్") },
  12: { what: p("Winter: coughs, BP rises in elders", "చలికాలం: దగ్గు, పెద్దవారికి బీపీ"), stock: p("cough syrups, inhalers, BP monitors", "దగ్గు మందులు, ఇన్‌హేలర్లు, బీపీ మెషీన్లు") },
};

/** Build the list. Missing data never invents items; it adds one "couldn't read" line instead. */
export function buildList(x: Inputs): { items: Item[]; unread: T[] } {
  const items: Item[] = [];
  const unread: T[] = [];
  const isChemist = x.role === "chemist";

  // Customers: patient orders (chemists).
  if (isChemist) {
    if (!x.orders) unread.push(p("patient orders", "పేషెంట్ ఆర్డర్లు"));
    else {
      const waiting = x.orders.filter((o) => o.status === "requested");
      if (waiting.length) items.push({ id: `orders:${waiting.map((o) => o.id).sort().join(",").slice(0, 120)}`, kind: "orders_waiting", area: "customers", level: "must", n: waiting.length,
        text: p(`${pl(waiting.length, "patient order", "patient orders")} waiting: ${names(waiting.map((o) => o.patient_name || "Patient"))}`, `${waiting.length} పేషెంట్ ఆర్డర్లు వేచి ఉన్నాయి: ${names(waiting.map((o) => o.patient_name || "పేషెంట్"))}`),
        why: p("Patients are waiting for your reply.", "పేషెంట్లు మీ జవాబు కోసం చూస్తున్నారు."),
        action: { to: "/patient-orders", label: p("Open orders", "ఆర్డర్లు తెరవండి") } });
      const uncollected = x.orders.filter((o) => o.status === "ready" && days(o.updated_at, x.today) >= 2);
      if (uncollected.length) items.push({ id: `uncollected:${uncollected.length}:${x.today}`, kind: "uncollected", area: "customers", level: "should", n: uncollected.length,
        text: p(`${pl(uncollected.length, "ready order", "ready orders")} not collected for 2+ days: ${names(uncollected.map((o) => o.patient_name || "Patient"))}`, `${uncollected.length} సిద్ధమైన ఆర్డర్లు 2+ రోజులుగా తీసుకోలేదు: ${names(uncollected.map((o) => o.patient_name || "పేషెంట్"))}`),
        why: p("Medicines are packed and waiting; a reminder helps.", "మందులు ప్యాక్ చేసి ఉన్నాయి; గుర్తు చేస్తే మంచిది."),
        action: { to: "/patient-orders", label: p("Remind them", "గుర్తు చేయండి") } });
      // Likely refills: a patient's latest order is 25–35 days old (a month's supply ending).
      const latest = new Map<string, OrderRow>();
      for (const o of x.orders) if (o.status !== "cancelled") {
        const k = key(o.patient_name || "");
        if (!k) continue;
        const cur = latest.get(k);
        if (!cur || o.created_at > cur.created_at) latest.set(k, o);
      }
      const due = [...latest.values()].filter((o) => { const d = days(o.created_at, x.today); return d >= 25 && d <= 35; });
      if (due.length) items.push({ id: `refills:${x.today}`, kind: "refills", area: "customers", level: "should", n: due.length,
        text: p(`${pl(due.length, "patient", "patients")} may need a refill this week: ${names(due.map((o) => o.patient_name))}`, `${due.length} మంది పేషెంట్లకు ఈ వారం మందులు అయిపోవచ్చు: ${names(due.map((o) => o.patient_name))}`),
        why: p("Their last order was about a month ago.", "వారి చివరి ఆర్డర్ సుమారు నెల క్రితం."),
        action: { to: "/patient-orders", label: p("See patients", "పేషెంట్లను చూడండి") } });
    }
  }

  // Shortages and expiry: from stock (+ 30-day sales).
  if (!x.stock) unread.push(p("stock", "స్టాక్"));
  else {
    const pic = x.sales ? productPicture(x.stock, x.sales) : null;
    if (!x.sales) unread.push(p("sales", "అమ్మకాలు"));
    if (pic) {
      const out = pic.filter((r) => r.qty <= 0 && r.sold30 > 0).sort((a, b) => b.sold30 - a.sold30);
      if (out.length) items.push({ id: `out:${out.map((r) => key(r.name)).join(",").slice(0, 120)}`, kind: "out_of_stock", area: "shortages", level: "must", n: out.length,
        text: p(`Out of stock: ${names(out.map((r) => r.name), 4)}`, `స్టాక్ అయిపోయింది: ${names(out.map((r) => r.name), 4)}`),
        why: p("These sold in the last 30 days and none is left.", "గత 30 రోజుల్లో అమ్ముడయ్యాయి, ఇప్పుడు ఒక్కటీ లేదు."),
        action: { to: isChemist ? "/shortages" : "/stock-report", label: p("Make the order", "ఆర్డర్ తయారు చేయండి") } });
      const low = pic.filter((r) => r.qty > 0 && r.daysLeft < 4).sort((a, b) => a.daysLeft - b.daysLeft);
      if (low.length) items.push({ id: `low:${low.map((r) => key(r.name)).join(",").slice(0, 120)}`, kind: "running_out", area: "shortages", level: "should", n: low.length,
        text: p(`Will run out in 3 days: ${names(low.map((r) => `${r.name} (${r.qty})`), 4)}`, `3 రోజుల్లో అయిపోతాయి: ${names(low.map((r) => `${r.name} (${r.qty})`), 4)}`),
        why: p("Stock left ÷ your average daily sale is under 4 days.", "మిగిలిన స్టాక్ ÷ రోజువారీ అమ్మకం 4 రోజుల కంటే తక్కువ."),
        action: { to: isChemist ? "/shortages" : "/stock-report", label: p("Add to order", "ఆర్డర్‌లో చేర్చండి") } });
      const slow = pic.filter((r) => r.qty > 0 && r.sold30 === 0);
      if (slow.length >= 5) items.push({ id: `slow:${x.today.slice(0, 7)}`, kind: "slow_movers", area: "expiry", level: "week", n: slow.length,
        text: p(`${pl(slow.length, "item", "items")} not sold in 30 days`, `${slow.length} వస్తువులు 30 రోజులుగా అమ్ముడవలేదు`),
        why: p("Money is stuck in stock that isn't moving; return or offer them.", "కదలని స్టాక్‌లో డబ్బు ఇరుక్కుంది; తిరిగి ఇవ్వండి లేదా ఆఫర్ చేయండి."),
        action: { to: "/stock-records", label: p("See items", "వస్తువులు చూడండి") } });
    }
    const live = x.stock.filter((s) => Number(s.quantity) > 0 && s.expiry_date);
    const value = (rows: StockRow[]) => rows.reduce((a, s) => a + (s.mrp ? Number(s.mrp) * Number(s.quantity) : 0), 0);
    const expired = live.filter((s) => s.expiry_date! < x.today);
    if (expired.length) items.push({ id: `expired:${expired.length}:${x.today}`, kind: "expired", area: "expiry", level: "must", n: expired.length, amount: value(expired),
      text: p(`Expired on the shelf: ${pl(expired.length, "batch", "batches")}${value(expired) ? ` (${rupees(value(expired))})` : ""}. Remove today.`, `గడువు ముగిసినవి షెల్ఫ్‌లో: ${expired.length} బ్యాచ్‌లు${value(expired) ? ` (${rupees(value(expired))})` : ""}. ఈ రోజే తీసేయండి.`),
      why: p("Selling expired medicine is unsafe and against the law.", "గడువు ముగిసిన మందు అమ్మడం ప్రమాదం, చట్ట విరుద్ధం."),
      action: { to: "/stock-records", label: p("See batches", "బ్యాచ్‌లు చూడండి") } });
    const soon = live.filter((s) => s.expiry_date! >= x.today && s.expiry_date! <= addDays(x.today, 90));
    if (soon.length) items.push({ id: `expiring:${x.today.slice(0, 7)}`, kind: "expiring", area: "expiry", level: "should", n: soon.length, amount: value(soon),
      text: p(`Expiring in 90 days: ${pl(soon.length, "batch", "batches")}${value(soon) ? ` (${rupees(value(soon))})` : ""}`, `90 రోజుల్లో గడువు: ${soon.length} బ్యాచ్‌లు${value(soon) ? ` (${rupees(value(soon))})` : ""}`),
      why: p("Most suppliers take returns only before expiry. Make the return list now.", "చాలా సరఫరాదారులు గడువు ముందే తిరిగి తీసుకుంటారు. ఇప్పుడే రిటర్న్ లిస్ట్ చేయండి."),
      action: { to: "/stock-records", label: p("Make return list", "రిటర్న్ లిస్ట్") } });
  }

  // Accounts: yesterday vs the week, and party balances.
  if (!x.totals) unread.push(p("sales totals", "అమ్మకాల మొత్తాలు"));
  else if (x.totals.yesterday !== null) {
    const y = x.totals.yesterday, avg = x.totals.weekAvg;
    const diff = avg && avg > 0 ? Math.round(((y - avg) / avg) * 100) : null;
    items.push({ id: `yesterday:${x.today}`, kind: "yesterday", area: "accounts", level: "should", amount: y,
      text: p(`Yesterday's sales ${rupees(y)}${diff !== null ? ` (${diff >= 0 ? "+" : ""}${diff}% vs last 7 days' average)` : ""}`, `నిన్నటి అమ్మకాలు ${rupees(y)}${diff !== null ? ` (గత 7 రోజుల సగటుతో ${diff >= 0 ? "+" : ""}${diff}%)` : ""}`),
      why: p("From the sale bills entered on your page.", "మీ పేజీలో నమోదైన అమ్మకపు బిల్లుల నుండి."),
      action: { to: "/daily-summary", label: p("See summary", "సారాంశం చూడండి") } });
  }
  if (!x.balances) unread.push(p("party balances", "పార్టీ బాకీలు"));
  else {
    const owe = x.balances.filter((b) => b.i_am === "chemist" && b.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding);
    const get = x.balances.filter((b) => b.i_am === "distributor" && b.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding);
    if (owe.length) items.push({ id: `owe:${x.today}`, kind: "you_owe", area: "accounts", level: "should", n: owe.length, amount: owe.reduce((a, b) => a + b.outstanding, 0),
      text: p(`You owe ${rupees(owe.reduce((a, b) => a + b.outstanding, 0))}: ${names(owe.map((b) => `${b.name} ${rupees(b.outstanding)}`), 2)}`, `మీరు ఇవ్వాల్సింది ${rupees(owe.reduce((a, b) => a + b.outstanding, 0))}: ${names(owe.map((b) => `${b.name} ${rupees(b.outstanding)}`), 2)}`),
      why: p("Paying on time keeps your credit and discounts.", "సమయానికి చెల్లిస్తే క్రెడిట్, డిస్కౌంట్లు నిలుస్తాయి."),
      action: { to: "/accounts", label: p("See accounts", "లెక్కలు చూడండి") } });
    if (get.length) items.push({ id: `collect:${x.today}`, kind: "to_collect", area: "accounts", level: "must", n: get.length, amount: get.reduce((a, b) => a + b.outstanding, 0),
      text: p(`To collect ${rupees(get.reduce((a, b) => a + b.outstanding, 0))}: ${names(get.map((b) => `${b.name} ${rupees(b.outstanding)}`), 3)}`, `రావాల్సింది ${rupees(get.reduce((a, b) => a + b.outstanding, 0))}: ${names(get.map((b) => `${b.name} ${rupees(b.outstanding)}`), 3)}`),
      why: p("Outstanding from your linked chemists.", "లింక్ అయిన షాపుల నుండి బాకీ."),
      action: { to: "/accounts", label: p("Collect dues", "బాకీలు వసూలు") } });
  }

  // Seasonal (calendar; own last-year history comes later).
  const month = Number(x.today.slice(5, 7));
  const s = SEASON[month];
  if (s) items.push({ id: `season:${x.today.slice(0, 7)}`, kind: "season", area: "seasonal", level: "week",
    text: p(`${s.what.en}: check stock of ${s.stock.en}`, `${s.what.te}: ${s.stock.te} స్టాక్ చూసుకోండి`),
    why: p("What people usually buy more of in Telangana this month.", "తెలంగాణలో ఈ నెల సాధారణంగా ఎక్కువ కొనేవి."),
    action: { to: isChemist ? "/shortages" : "/stock-report", label: p("Check stock", "స్టాక్ చూడండి") } });

  // GST dates (only a reminder; the app does not file).
  const dom = Number(x.today.slice(8, 10));
  if (dom >= 6 && dom <= 11) items.push({ id: `gstr1:${x.today.slice(0, 7)}`, kind: "gst", area: "compliance", level: dom >= 9 ? "should" : "week",
    text: p(`GSTR-1 is due on the 11th (if you file GST).`, `జీఎస్‌టీఆర్-1 గడువు 11వ తేదీ (మీరు జీఎస్‌టీ ఫైల్ చేస్తే).`),
    why: p("Monthly GST calendar.", "నెలవారీ జీఎస్‌టీ క్యాలెండర్."), action: { to: "/gst-books", label: p("Sales register", "అమ్మకాల రిజిస్టర్") } });
  if (dom >= 15 && dom <= 20) items.push({ id: `gstr3b:${x.today.slice(0, 7)}`, kind: "gst", area: "compliance", level: dom >= 18 ? "should" : "week",
    text: p(`GSTR-3B is due on the 20th (if you file GST).`, `జీఎస్‌టీఆర్-3బి గడువు 20వ తేదీ (మీరు జీఎస్‌టీ ఫైల్ చేస్తే).`),
    why: p("Monthly GST calendar.", "నెలవారీ జీఎస్‌టీ క్యాలెండర్."), action: { to: "/gst-books", label: p("GST books", "జీఎస్‌టీ పుస్తకాలు") } });

  const rank: Record<Level, number> = { must: 0, should: 1, week: 2 };
  items.sort((a, b) => rank[a.level] - rank[b.level]);
  return { items, unread };
}

// ---------- done / later / not for me (kept on this phone) ----------
export type Marks = { done: string[]; later: string[]; hidden: Record<string, number>; day: string };
export const blankMarks = (day: string): Marks => ({ done: [], later: [], hidden: {}, day });
/** A new day keeps "not for me" counts but clears done/later. */
export function marksFor(saved: Marks | null, day: string): Marks {
  if (!saved) return blankMarks(day);
  return saved.day === day ? saved : { ...blankMarks(day), hidden: saved.hidden ?? {} };
}
export const HIDE_AFTER = 3;
export function visible(items: Item[], m: Marks): { open: Item[]; done: Item[]; later: Item[] } {
  const shown = items.filter((i) => (m.hidden[i.kind] ?? 0) < HIDE_AFTER);
  return {
    open: shown.filter((i) => !m.done.includes(i.id) && !m.later.includes(i.id)),
    done: shown.filter((i) => m.done.includes(i.id)),
    later: shown.filter((i) => m.later.includes(i.id) && !m.done.includes(i.id)),
  };
}

/** What is spoken for "Read my list": greeting, the open items in order. */
export function spokenList(open: Item[], lang: "en" | "te", name: string): string {
  const te = lang === "te";
  if (!open.length) return te ? `${name}, ఈ రోజు జాబితాలో అన్నీ పూర్తయ్యాయి. బాగుంది!` : `${name}, everything on today's list is done. Well done!`;
  const head = te ? `శుభోదయం. ${name} కోసం ఈ రోజు ${open.length} పనులు.` : `Good morning. ${open.length} things for ${name} today.`;
  return [head, ...open.map((i, k) => `${k + 1}. ${(te ? i.text.te : i.text.en).replace(/[.!]$/, "")}.`)].join(" ");
}

export const listUi = {
  title: p("Today's list", "ఈ రోజు పనులు"),
  open: p("Today's list", "ఈ రోజు పనుల జాబితా"),
  read: p("Read my list", "నా జాబితా చదివి వినిపించు"), stop: p("Stop", "ఆపండి"),
  must: p("Must do today", "ఈ రోజు తప్పనిసరి"), should: p("Should do today", "ఈ రోజు చేయాలి"), week: p("This week / ideas", "ఈ వారం / ఆలోచనలు"),
  done: p("Done", "అయింది"), later: p("Later", "తర్వాత"), notForMe: p("Not for me", "నాకు అవసరం లేదు"),
  why: p("Why?", "ఎందుకు?"), doneList: p("Done today", "ఈ రోజు పూర్తయినవి"), laterList: p("Later", "తర్వాత"),
  undo: p("Undo", "వెనక్కి"), allDone: p("All done for today.", "ఈ రోజు అన్నీ పూర్తయ్యాయి."),
  unread: p("Couldn't read:", "చదవలేకపోయాను:"), retry: p("Try again", "మళ్ళీ ప్రయత్నించండి"),
  showHidden: p("Show hidden kinds again", "దాచినవి మళ్ళీ చూపించు"),
  source: p("Made only from your shop's records here. Nothing is guessed.", "ఇక్కడ ఉన్న మీ షాపు రికార్డుల నుండి మాత్రమే. ఏదీ ఊహించలేదు."),
  noShop: p("This list is for chemist and distributor shops.", "ఈ జాబితా మెడికల్ షాపులు, డిస్ట్రిబ్యూటర్ల కోసం."),
};
