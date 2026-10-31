// Stock Review: reads a shop's own records (stock entries + label photos, purchases, sales, shortages, shelf counts)
// and suggests one action per medicine, with the reasons and the records behind them.
// Three kinds of number are kept apart and never mixed:
//   verified  = a person counted the shelf, and nothing moved since that count;
//   recorded  = what the app's records say now (entries + purchases − sales);
//   estimate  = calculated from past sales (daily rate, days left). Not counted, not AI.
// Photos only confirm the label (name, batch, expiry). They never prove sales or current stock.

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type ReviewEntry = {
  id: string;
  product_name: string;
  pack: string | null;
  batch: string | null;
  expiry_date: string | null;
  quantity: number;
  created_at: string;
  front_photo_path: string | null;
  back_photo_path: string | null;
  review_status: string;
};
export type ReviewMove = { entry_id: string; kind: "purchase" | "sale" | "adjust"; qty: number; moved_on: string; invoice_ref: string | null };
export type ReviewCheck = { entry_id: string; counted_qty: number; expected_qty: number; created_at: string };
export type ReviewShortage = { product_name: string; qty: number; created_at: string };

export type Action = "replenish" | "hold" | "count" | "retake" | "ok";
export type Flag = "duplicate" | "unclear" | "shortage" | "excess" | "slow" | "expiry" | "expired" | "count_diff";
export type Reason = { flag: Flag; text: T };

export type ProductReview = {
  key: string;
  name: string;
  strength: string | null;
  pack: string | null;
  entryIds: string[];
  batches: number;
  /** Shelf count still valid (no movement since), summed over the batches that have one. */
  verified: { qty: number; countedBatches: number; lastCounted: string } | null;
  recorded: number;
  estimate: { perDay: number; daysLeft: number | null; basisDays: number } | null;
  sold30: number;
  sold90: number;
  lastSale: string | null;
  nearestExpiry: string | null;
  action: Action;
  reasons: Reason[];
  /** Records behind the suggestion, e.g. "Sale 12 on 2026-10-20". */
  evidence: T[];
};

const STRENGTH = /(\d+(?:\.\d+)?)\s?(mg|mcg|µg|g|ml|iu|%)(?:\s?\/\s?(\d+(?:\.\d+)?)?\s?(ml|g|tab))?/i;

/** "Dolo 650mg" -> "650mg"; "Amoxyclav 625 MG" -> "625mg"; none -> null. */
export function parseStrength(name: string): string | null {
  const m = name.match(STRENGTH);
  if (!m) return null;
  const base = `${Number(m[1])}${m[2]!.toLowerCase().replace("µg", "mcg")}`;
  return m[4] ? `${base}/${m[3] ? Number(m[3]) : ""}${m[4].toLowerCase()}` : base;
}

const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Name without the strength, for grouping ("Dolo-650 MG Tab" and "dolo 650mg tab" match). */
export function productKey(name: string, pack: string | null): string {
  const n = norm(name.replace(STRENGTH, " ").replace(/\b(tab|tabs|tablet|tablets|cap|caps|capsule|capsules|syp|syrup|inj)\b/gi, " "));
  return [n, parseStrength(name) ?? "", norm(pack)].join("|");
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86_400_000);
}

const MISS = {
  label: p("label not confirmed", "లేబుల్ నిర్ధారించలేదు"),
  photo: p("no photo", "ఫోటో లేదు"),
  batch: p("no batch", "బ్యాచ్ లేదు"),
  expiry: p("no expiry", "గడువు తేదీ లేదు"),
  pack: p("no pack", "ప్యాక్ లేదు"),
  strength: p("strength not in name", "పేరులో బలం (mg) లేదు"),
};

export const RULES = {
  /** Days of stock left below which we suggest replenishing. */
  lowDays: 7,
  /** Days of stock above which we suggest holding reorders. */
  excessDays: 90,
  /** No sale for this many days while in stock = slow moving. */
  slowDays: 60,
  /** Expiry within this many days is flagged. */
  expiryDays: 90,
  /** A shelf count older than this does not count as recent for a decision. */
  countFreshDays: 30,
};

export function reviewStock(
  entries: ReviewEntry[],
  moves: ReviewMove[],
  checks: ReviewCheck[],
  shortages: ReviewShortage[],
  today: string,
): ProductReview[] {
  const movesBy = new Map<string, ReviewMove[]>();
  for (const m of moves) (movesBy.get(m.entry_id) ?? movesBy.set(m.entry_id, []).get(m.entry_id)!).push(m);
  const lastCheck = new Map<string, ReviewCheck>();
  for (const c of checks) {
    const prev = lastCheck.get(c.entry_id);
    if (!prev || c.created_at > prev.created_at) lastCheck.set(c.entry_id, c);
  }
  const openShort = shortages.map((s) => ({ ...s, key: productKey(s.product_name, null) }));

  const groups = new Map<string, ReviewEntry[]>();
  for (const e of entries) {
    const k = productKey(e.product_name, e.pack);
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(e);
  }

  const out: ProductReview[] = [];
  for (const [key, es] of groups) {
    const reasons: Reason[] = [];
    const evidence: T[] = [];
    const first = es[0]!;
    const strength = parseStrength(first.product_name);

    // 1. Check the records themselves.
    const byBatch = new Map<string, number>();
    for (const e of es) byBatch.set(norm(e.batch), (byBatch.get(norm(e.batch)) ?? 0) + 1);
    const dupBatches = [...byBatch].filter(([, n]) => n > 1).map(([b]) => b || "—");
    if (dupBatches.length)
      reasons.push({ flag: "duplicate", text: p(`Same batch entered more than once (${dupBatches.join(", ")})`, `ఒకే బ్యాచ్ ఒకటి కంటే ఎక్కువ సార్లు నమోదైంది (${dupBatches.join(", ")})`) });
    const unclear: T[] = [];
    for (const e of es) {
      const miss: T[] = [];
      if (e.review_status === "needs_review") miss.push(MISS.label);
      if (!e.front_photo_path && !e.back_photo_path) miss.push(MISS.photo);
      if (!e.batch?.trim()) miss.push(MISS.batch);
      if (!e.expiry_date) miss.push(MISS.expiry);
      if (!e.pack?.trim()) miss.push(MISS.pack);
      const b = e.batch?.trim() || "—";
      if (miss.length) unclear.push(p(`${b}: ${miss.map((m) => m.en).join(", ")}`, `${b}: ${miss.map((m) => m.te).join(", ")}`));
    }
    if (!strength) unclear.push(MISS.strength);
    if (unclear.length)
      reasons.push({
        flag: "unclear",
        text: p(`Unclear record: ${unclear.map((u) => u.en).join("; ")}`, `స్పష్టంగా లేని నమోదు: ${unclear.map((u) => u.te).join("; ")}`),
      });

    // 2. Numbers: verified, recorded, estimate.
    const recorded = es.reduce((s, e) => s + Number(e.quantity), 0);
    let vQty = 0, vBatches = 0, vLast = "";
    let diff = false;
    for (const e of es) {
      const c = lastCheck.get(e.id);
      if (!c) continue;
      if (Number(c.counted_qty) !== Number(c.expected_qty)) {
        diff = true;
        evidence.push(p(`Count ${c.created_at.slice(0, 10)}: app had ${Number(c.expected_qty)}, shelf ${Number(c.counted_qty)}`, `లెక్క ${c.created_at.slice(0, 10)}: యాప్‌లో ${Number(c.expected_qty)}, షెల్ఫ్‌లో ${Number(c.counted_qty)}`));
      }
      const movedAfter = (movesBy.get(e.id) ?? []).some((m) => m.moved_on > c.created_at.slice(0, 10));
      if (movedAfter) continue;
      vQty += Number(c.counted_qty);
      vBatches++;
      if (c.created_at > vLast) vLast = c.created_at;
    }
    const verified = vBatches ? { qty: vQty, countedBatches: vBatches, lastCounted: vLast.slice(0, 10) } : null;
    const allVerifiedRecently = !!verified && vBatches === es.length && daysBetween(verified.lastCounted, today) <= RULES.countFreshDays;

    const myMoves = es.flatMap((e) => movesBy.get(e.id) ?? []);
    const sales = myMoves.filter((m) => m.kind === "sale");
    const soldIn = (d: number) => sales.filter((m) => daysBetween(m.moved_on, today) <= d).reduce((s, m) => s + Number(m.qty), 0);
    const sold30 = soldIn(30), sold90 = soldIn(90);
    const lastSale = sales.reduce<string | null>((a, m) => (!a || m.moved_on > a ? m.moved_on : a), null);
    for (const m of [...myMoves].sort((a, b) => b.moved_on.localeCompare(a.moved_on)).slice(0, 4))
      evidence.push(p(
        `${m.kind === "sale" ? "Sale" : m.kind === "purchase" ? "Purchase" : "Adjustment"} ${Number(m.qty)} on ${m.moved_on}${m.invoice_ref ? ` (bill ${m.invoice_ref})` : ""}`,
        `${m.kind === "sale" ? "అమ్మకం" : m.kind === "purchase" ? "కొనుగోలు" : "సర్దుబాటు"} ${Number(m.qty)} — ${m.moved_on}${m.invoice_ref ? ` (బిల్లు ${m.invoice_ref})` : ""}`,
      ));

    const oldest = es.reduce((a, e) => (e.created_at < a ? e.created_at : a), es[0]!.created_at);
    const age = Math.max(1, daysBetween(oldest, today));
    // Use the busier of the last 30 and last 90 days, so a recent rise in demand is not hidden by a quiet quarter.
    const rate30 = sold30 / Math.min(30, age), rate90 = sold90 / Math.min(90, age);
    const perDay = Math.max(rate30, rate90);
    const historyDays = rate30 >= rate90 ? Math.min(30, age) : Math.min(90, age);
    const base = verified && allVerifiedRecently ? verified.qty : recorded;
    const estimate = sales.length
      ? { perDay: Math.round(perDay * 100) / 100, daysLeft: perDay > 0 ? Math.floor(base / perDay) : null, basisDays: historyDays }
      : null;

    // 3. Interpret.
    const short = openShort.find((s) => s.key.split("|")[0] === key.split("|")[0] && (!s.key.split("|")[1] || s.key.split("|")[1] === key.split("|")[1]));
    if (short) {
      reasons.push({ flag: "shortage", text: p(`On the shortage list (${Number(short.qty)} asked)`, `కొరత జాబితాలో ఉంది (${Number(short.qty)} కావాలి)`) });
      evidence.push(p(`Shortage noted ${short.created_at.slice(0, 10)}: ${short.product_name} × ${Number(short.qty)}`, `కొరత నమోదు ${short.created_at.slice(0, 10)}: ${short.product_name} × ${Number(short.qty)}`));
    }
    if (base <= 0)
      reasons.push({ flag: "shortage", text: p("No stock left on record", "రికార్డులో స్టాక్ లేదు") });
    else if (estimate?.daysLeft != null && estimate.daysLeft < RULES.lowDays)
      reasons.push({ flag: "shortage", text: p(`About ${estimate.daysLeft} days left at recent sales (estimate)`, `ఇటీవలి అమ్మకాల ప్రకారం సుమారు ${estimate.daysLeft} రోజులకే సరిపోతుంది (అంచనా)`) });
    if (estimate?.daysLeft != null && estimate.daysLeft > RULES.excessDays)
      reasons.push({ flag: "excess", text: p(`About ${estimate.daysLeft} days of stock (estimate)`, `సుమారు ${estimate.daysLeft} రోజులకు సరిపడా స్టాక్ (అంచనా)`) });
    const sinceSale = lastSale ? daysBetween(lastSale, today) : daysBetween(oldest, today);
    if (base > 0 && sinceSale >= RULES.slowDays)
      reasons.push({ flag: "slow", text: p(lastSale ? `No sale for ${sinceSale} days` : `No sale recorded in ${sinceSale} days`, lastSale ? `${sinceSale} రోజులుగా అమ్మకం లేదు` : `${sinceSale} రోజుల్లో అమ్మకం నమోదు కాలేదు`) });
    const live = es.filter((e) => Number(e.quantity) > 0 && e.expiry_date).map((e) => e.expiry_date!).sort();
    const nearestExpiry = live[0] ?? null;
    if (nearestExpiry) {
      const d = daysBetween(today, nearestExpiry);
      if (d < 0) reasons.push({ flag: "expired", text: p(`Expired stock on shelf (${nearestExpiry})`, `గడువు ముగిసిన స్టాక్ ఉంది (${nearestExpiry})`) });
      else if (d <= RULES.expiryDays) reasons.push({ flag: "expiry", text: p(`Expires in ${d} days (${nearestExpiry})`, `${d} రోజుల్లో గడువు ముగుస్తుంది (${nearestExpiry})`) });
    }
    if (diff) reasons.push({ flag: "count_diff", text: p("Last shelf count did not match the app", "చివరి షెల్ఫ్ లెక్క యాప్‌తో సరిపోలలేదు") });

    // 4. One action. Unclear labels and unverified decisions are fixed first, so an order is never based on a bad record.
    const has = (f: Flag) => reasons.some((r) => r.flag === f);
    const decisionPending = has("shortage") || has("excess") || has("slow") || has("expiry") || has("expired");
    let action: Action = "ok";
    if (has("unclear") && !has("duplicate")) action = "retake";
    else if (has("duplicate") || has("expired") || (decisionPending && !allVerifiedRecently && !short) || (diff && !allVerifiedRecently)) action = "count";
    else if (has("shortage")) action = "replenish";
    else if (has("excess") || has("slow") || has("expiry")) action = "hold";
    if (action === "retake" && short) action = "replenish"; // staff already said it is short: do not delay the order

    out.push({
      key, name: first.product_name, strength, pack: first.pack, entryIds: es.map((e) => e.id), batches: es.length,
      verified, recorded, estimate, sold30, sold90, lastSale, nearestExpiry, action, reasons, evidence,
    });
  }
  const order: Record<Action, number> = { replenish: 0, count: 1, retake: 2, hold: 3, ok: 4 };
  return out.sort((a, b) => order[a.action] - order[b.action] || a.name.localeCompare(b.name));
}

/** Shelf counts vs the app, for the milestone comparison ("how close were the records?"). */
export function countAccuracy(checks: ReviewCheck[]): { counted: number; matched: number; within10: number; totalAbsDiff: number } {
  let matched = 0, within10 = 0, totalAbsDiff = 0;
  for (const c of checks) {
    const d = Math.abs(Number(c.counted_qty) - Number(c.expected_qty));
    totalAbsDiff += d;
    if (d === 0) matched++;
    if (d <= Math.max(1, Number(c.counted_qty) * 0.1)) within10++;
  }
  return { counted: checks.length, matched, within10, totalAbsDiff };
}

export const actionText: Record<Action, T> = {
  replenish: p("Replenish", "మళ్ళీ తెప్పించండి"),
  hold: p("Hold reorder", "ఆర్డర్ ఆపండి"),
  count: p("Count shelf", "షెల్ఫ్ లెక్కించండి"),
  retake: p("Retake photo", "ఫోటో మళ్ళీ తీయండి"),
  ok: p("No action", "చర్య అవసరం లేదు"),
};

export const srUi = {
  title: p("Stock review", "స్టాక్ సమీక్ష"),
  intro: p(
    "Checks your shop's records and suggests what to do. Shelf counts are verified; everything else is from records or an estimate.",
    "మీ షాప్ రికార్డులు చూసి ఏమి చేయాలో సూచిస్తుంది. షెల్ఫ్ లెక్కలు మాత్రమే ధృవీకరించినవి; మిగతావి రికార్డులు లేదా అంచనా.",
  ),
  photoNote: p(
    "Photos confirm the label only. They cannot show how much was sold or how much is on the shelf.",
    "ఫోటోలు లేబుల్‌ను మాత్రమే నిర్ధారిస్తాయి. ఎంత అమ్మారో, షెల్ఫ్‌లో ఎంత ఉందో చూపించలేవు.",
  ),
  noShop: p("No chemist shop is linked to this account.", "ఈ ఖాతాకు కెమిస్ట్ షాప్ లింక్ కాలేదు."),
  verified: p("Shelf count (verified)", "షెల్ఫ్ లెక్క (ధృవీకరించినది)"),
  notCounted: p("Not counted yet", "ఇంకా లెక్కించలేదు"),
  partCounted: p("batches counted", "బ్యాచ్‌లు లెక్కించారు"),
  recorded: p("In app records", "యాప్ రికార్డుల్లో"),
  estimate: p("Estimate (calculated, not counted)", "అంచనా (లెక్కించలేదు, లెక్కకట్టినది)"),
  perDay: p("per day", "రోజుకు"),
  daysLeft: p("days left", "రోజులు సరిపోతుంది"),
  noSales: p("No sales recorded yet", "ఇంకా అమ్మకాలు నమోదు కాలేదు"),
  why: p("Why", "ఎందుకు"),
  records: p("Records used", "ఉపయోగించిన రికార్డులు"),
  open: p("Open", "తెరవండి"),
  all: p("All", "అన్నీ"),
  empty: p("No stock data to check", "తనిఖీ చేయడానికి స్టాక్ డేటా లేదు"),
  addProduct: p("Add a product with photos", "ఫోటోలతో ఉత్పత్తి జోడించండి"),
  loadFailed: p("Could not load stock review.", "స్టాక్ సమీక్ష లోడ్ కాలేదు."),
  accuracyTitle: p("Shelf counts vs app (last 30 days)", "షెల్ఫ్ లెక్క vs యాప్ (గత 30 రోజులు)"),
  accuracy: p("{c} counted · {m} exact · {w} within 10%", "{c} లెక్కించారు · {m} సరిగ్గా · {w} 10% లోపు"),
  noCounts: p("No shelf counts yet. Use Weekly count in Shop stock.", "ఇంకా షెల్ఫ్ లెక్కలు లేవు. షాప్ స్టాక్‌లో వారపు లెక్క వాడండి."),
  strength: p("Strength", "బలం"),
  pack: p("Pack", "ప్యాక్"),
  batches: p("batches", "బ్యాచ్‌లు"),
};
