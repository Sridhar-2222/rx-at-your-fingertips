// v35 — the chemist / distributor desk inside WhatsApp (owner, 29 Nov 2026: "A big disappointment is chemist features.
// Everything is functioning, only an app. Not even the simple today to do things. Also not on WhatsApp bot." → "Yes").
//
// TODAY  — the same morning list as the page (/today, morning.ts = a copy of src/lib/morning-list.ts, a bun test keeps
//          them equal), told as COUNTS and MONEY only; a number opens that item's page signed in (/go link).
// MONEY  — sales today / yesterday / this month, purchases this month, owe / collect, last payment.
// DUES   — parties with amounts; a party that owes you → a payment-reminder message to forward from your own WhatsApp.
// STAFF  — who has access (owner/admin only); STAFF ADD name@mail.com [ADMIN] adds a person who signed in once.
// GST    — next GSTR-1 / GSTR-3B dates and this month's totals from the bills entered.
//
// HARD RULE (AGENTS.md, 21 Nov 2026, rule 00): nothing here names a medicine, a patient, or a bill line. The database
// function wa_chem_inputs never even sends product or patient names to the bot (only hashes for grouping); every line
// below is built from counts and money. A test refuses medicine / order / prescription words and "app" in every reply.
import type { Inbound, Lang, Out } from "./bot.ts";
import { buildList, rupees, type Inputs, type Item } from "./morning.ts";

type T2 = [te: string, en: string];
const tx = (lang: Lang, t: T2) => (lang === "te" ? t[0] : t[1]);

export type ChemShop = { business_id: string; name: string; kind: "chemist" | "distributor"; role: string };
export type Party = { name: string; outstanding: number; i_am: "chemist" | "distributor" };
/** What wa_chem_inputs returns (see the migration): hashes instead of names. */
export type ChemRaw = {
  name: string; role: "chemist" | "distributor"; today: string;
  stock: { id: string; k: string; quantity: number; mrp: number | null; expiry_date: string | null }[] | null;
  sales: { entry_id: string; qty: number; moved_on: string }[] | null;
  orders: { id: string; status: string; p: string; created_at: string; updated_at: string }[] | null;
  totals: { yesterday: number | null; weekAvg: number | null } | null;
  balances: Party[] | null;
  money: { today: number; month_sale: number; month_buy: number } | null;
  last_payment: { amount: number; paid_on: string; party: string; i_am: "chemist" | "distributor" } | null;
};
export type Cmd = "today" | "money" | "dues" | "staff" | "gst";
export type ChemState =
  | { a: "pick"; cmd: Cmd; ids: string[] }
  | { a: "open"; paths: string[] }
  | { a: "dues"; shop: string; rows: { name: string; amount: number; collect: boolean }[] };
export type AddResult = "added" | "not_allowed" | "user_not_found" | "already_member" | "bad_role" | "failed";
export type ChemOps = {
  appBase: string;
  linked(n: string): Promise<boolean>;
  /** The number's chemist / distributor shops (wa_chem_shops). */
  shops(n: string): Promise<ChemShop[]>;
  data(n: string, business: string): Promise<ChemRaw>;
  /** Owner/admin only (the database refuses others with not_allowed). */
  staff(n: string, business: string): Promise<{ name: string; role: string }[] | "not_allowed">;
  addStaff(n: string, business: string, email: string, role: "staff" | "admin"): Promise<AddResult>;
  goCode(n: string, path: string): Promise<string | null>;
  /** Only this desk's own waiting step (wa_pending action 'chem'). */
  state(n: string): Promise<ChemState | null>;
  /** false = another bot step is waiting; this desk never replaces it. */
  setState(n: string, st: ChemState): Promise<boolean>;
  clear(n: string): Promise<void>;
  /** India date, yyyy-mm-dd. */
  today(): string;
};

const CMDS: [Cmd, RegExp][] = [
  // Not a bare "ఈ రోజు" / "ఈరోజు": that is also an answer in other steps (book an auto for later).
  ["today", /^(today|today'?s list|todo|to do|ఈరోజు పనులు|ఈ రోజు పనులు|పనులు|ఈరోజు జాబితా)$/i],
  ["money", /^(money|sales|డబ్బు|లెక్కలు|అమ్మకాలు)$/i],
  ["dues", /^(dues|due|బాకీలు|బాకీ)$/i],
  ["staff", /^(staff|సిబ్బంది)$/i],
  ["gst", /^(gst|జీఎస్టీ|జిఎస్టి|జీ ఎస్ టీ)$/i],
];
/** "TODAY", "money 2" (2 = the second shop) → the command; anything else → null. */
export function parseCmd(text: string): { cmd: Cmd; shop: number | null } | null {
  const m = /^(.*?)(?:\s+([1-9]))?$/.exec(text.trim());
  if (!m) return null;
  const word = m[1]!.trim();
  for (const [cmd, re] of CMDS) if (re.test(word)) return { cmd, shop: m[2] ? Number(m[2]) : null };
  return null;
}
const ADD_RE = /^(?:staff add|add staff|సిబ్బంది చేర్చు)\s+([^\s@]+@[^\s@]+\.[^\s@]+)(?:\s+(admin|staff|అడ్మిన్))?$/i;
export function parseAdd(text: string): { email: string; role: "staff" | "admin" } | null {
  const m = ADD_RE.exec(text.trim());
  return m ? { email: m[1]!.toLowerCase(), role: m[2] && /admin|అడ్మిన్/i.test(m[2]) ? "admin" : "staff" } : null;
}

/** The database rows → the page's Inputs (hashes stand in for names; only counts are ever told). */
export function toInputs(r: ChemRaw): Inputs {
  return {
    role: r.role, today: r.today,
    stock: r.stock ? r.stock.map((s) => ({ id: s.id, product_name: s.k, quantity: Number(s.quantity), mrp: s.mrp === null ? null : Number(s.mrp), expiry_date: s.expiry_date })) : null,
    sales: r.sales ? r.sales.map((s) => ({ entry_id: s.entry_id, qty: Number(s.qty), moved_on: s.moved_on })) : null,
    orders: r.orders ? r.orders.map((o) => ({ id: o.id, status: o.status, patient_name: o.p, created_at: o.created_at, updated_at: o.updated_at })) : null,
    totals: r.totals ? { yesterday: r.totals.yesterday === null ? null : Number(r.totals.yesterday), weekAvg: r.totals.weekAvg === null ? null : Number(r.totals.weekAvg) } : null,
    balances: r.balances ? r.balances.map((b) => ({ name: b.name, outstanding: Number(b.outstanding), i_am: b.i_am })) : null,
  };
}

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
const money = (a: number | undefined) => (a ? ` (${rupees(a)})` : "");

/** One list item → a WhatsApp line with NO names, and the page that shows the names. null = not told here. */
export function lineOf(it: Item, lang: Lang, role: "chemist" | "distributor"): { text: string; path: string } {
  const n = it.n ?? 0;
  const stockPage = role === "chemist" ? "/shortages" : "/today";
  switch (it.kind) {
    case "orders_waiting": return { path: "/patient-orders", text: tx(lang, [`🧾 ${n} కస్టమర్ అభ్యర్థనలు మీ జవాబు కోసం`, `🧾 ${many(n, "customer request", "customer requests")} waiting for your reply`]) };
    case "uncollected": return { path: "/patient-orders", text: tx(lang, [`📦 సిద్ధమైన ${n} అభ్యర్థనలు 2+ రోజులుగా తీసుకోలేదు`, `📦 ${many(n, "ready request", "ready requests")} not collected for 2+ days`]) };
    case "refills": return { path: "/patient-orders", text: tx(lang, [`🔁 ${n} మంది రెగ్యులర్ కస్టమర్లు ఈ వారం మళ్ళీ రావచ్చు`, `🔁 ${many(n, "regular customer", "regular customers")} may come back this week`]) };
    case "out_of_stock": return { path: stockPage, text: tx(lang, [`🚫 అమ్ముడయ్యే ${n} వస్తువులు స్టాక్‌లో లేవు`, `🚫 ${many(n, "item that was selling is", "items that were selling are")} out of stock`]) };
    case "running_out": return { path: stockPage, text: tx(lang, [`⏳ ${n} వస్తువులు 3 రోజుల్లో అయిపోతాయి`, `⏳ ${many(n, "item", "items")} will run out within 3 days`]) };
    case "slow_movers": return { path: "/today", text: tx(lang, [`🐢 ${n} వస్తువులు 30 రోజులుగా అమ్ముడవలేదు`, `🐢 ${n} items not sold in 30 days`]) };
    case "expired": return { path: "/today", text: tx(lang, [`⛔ గడువు ముగిసిన ${n} బ్యాచ్‌లు షెల్ఫ్‌లో${money(it.amount)} — ఈ రోజే తీసేయండి`, `⛔ ${many(n, "expired batch", "expired batches")} still on the shelf${money(it.amount)} — remove today`]) };
    case "expiring": return { path: "/today", text: tx(lang, [`📅 ${n} బ్యాచ్‌ల గడువు 90 రోజుల్లో${money(it.amount)} — రిటర్న్ లిస్ట్ చేయండి`, `📅 ${many(n, "batch expires", "batches expire")} within 90 days${money(it.amount)} — make the return list`]) };
    case "yesterday": return { path: "/today", text: `📈 ${tx(lang, [it.text.te, it.text.en])}` };
    case "you_owe": return { path: "/orders", text: tx(lang, [`💸 ${n} పార్టీలకు మీరు ఇవ్వాల్సింది ${rupees(it.amount ?? 0)}`, `💸 You owe ${rupees(it.amount ?? 0)} to ${many(n, "party", "parties")}`]) };
    case "to_collect": return { path: "/orders", text: tx(lang, [`💰 ${n} పార్టీల నుండి రావాల్సింది ${rupees(it.amount ?? 0)}`, `💰 To collect ${rupees(it.amount ?? 0)} from ${many(n, "party", "parties")}`]) };
    case "season": return { path: stockPage, text: tx(lang, ["🌦️ ఈ నెల సీజన్ స్టాక్ చూసుకోండి", "🌦️ Check this month's seasonal stock"]) };
    case "gst": return { path: "/gst-books", text: `🧮 ${tx(lang, [it.text.te, it.text.en])}` };
    // Anything new on the page is never told here by its own words (they may carry names): only a pointer.
    default: return { path: "/today", text: tx(lang, ["📋 ఇంకొక పని — పేజీలో చూడండి", "📋 One more item — see it on your page"]) };
  }
}

const more = (lang: Lang) => tx(lang, ["ఇంకా: డబ్బు (MONEY) · బాకీలు (DUES) · సిబ్బంది (STAFF) · GST · మెనూ 0", "More: MONEY · DUES · STAFF · GST · 0 = menu"]);
const head = (lang: Lang, t: T2, shop: string) => `${tx(lang, t)} — ${shop}`;

export function todayText(raw: ChemRaw, lang: Lang): { text: string; paths: string[] } {
  const { items, unread } = buildList(toInputs(raw));
  const out: string[] = [head(lang, ["📋 ఈ రోజు పనులు", "📋 Today's list"], raw.name)];
  const paths: string[] = [];
  const groups: [Item["level"], T2][] = [["must", ["🔴 ఈ రోజు తప్పనిసరి", "🔴 Must do today"]], ["should", ["🟡 ఈ రోజు చేయాలి", "🟡 Should do today"]], ["week", ["⚪ ఈ వారం", "⚪ This week"]]];
  for (const [level, title] of groups) {
    const these = items.filter((i) => i.level === level);
    if (!these.length) continue;
    out.push("", tx(lang, title));
    for (const it of these) { const l = lineOf(it, lang, raw.role); paths.push(l.path); out.push(`${paths.length}. ${l.text}`); }
  }
  if (!items.length) out.push("", tx(lang, ["✅ ఈ రోజు అత్యవసరం ఏమీ లేదు.", "✅ Nothing urgent today."]));
  if (unread.length) out.push("", `${tx(lang, ["చదవలేకపోయాను:", "Couldn't read:"])} ${unread.map((u) => tx(lang, [u.te, u.en])).join(", ")}`);
  out.push("", paths.length
    ? tx(lang, ["ఒక నంబర్ పంపితే ఆ పని మీ పేజీలో మీ పేరుతో తెరుచుకుంటుంది (పేర్లు పేజీలోనే ఉంటాయి).", "Reply a number to open it on your page, already signed in (names stay on the page)."])
    : "", more(lang));
  return { text: out.filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n").trim(), paths };
}

const dmy = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].at(m! - 1)} ${y}`; };

export function moneyText(raw: ChemRaw, lang: Lang): string {
  const m = raw.money ?? { today: 0, month_sale: 0, month_buy: 0 };
  const y = raw.totals?.yesterday ?? 0;
  const owe = (raw.balances ?? []).filter((b) => b.i_am === "chemist" && b.outstanding > 0);
  const get = (raw.balances ?? []).filter((b) => b.i_am === "distributor" && b.outstanding > 0);
  const sum = (xs: Party[]) => xs.reduce((a, b) => a + Number(b.outstanding), 0);
  const lines = [head(lang, ["💰 డబ్బు", "💰 Money"], raw.name), "",
    tx(lang, [`ఈ రోజు అమ్మకాలు: ${rupees(m.today)}`, `Sales today: ${rupees(m.today)}`]),
    tx(lang, [`నిన్న: ${rupees(y)}`, `Yesterday: ${rupees(y)}`]),
    tx(lang, [`ఈ నెల అమ్మకాలు: ${rupees(m.month_sale)}`, `This month's sales: ${rupees(m.month_sale)}`]),
    tx(lang, [`ఈ నెల కొనుగోళ్లు: ${rupees(m.month_buy)}`, `This month's purchases: ${rupees(m.month_buy)}`])];
  if (owe.length) lines.push(tx(lang, [`మీరు ఇవ్వాల్సింది: ${rupees(sum(owe))} (${owe.length} పార్టీలు)`, `You owe: ${rupees(sum(owe))} (${many(owe.length, "party", "parties")})`]));
  if (get.length) lines.push(tx(lang, [`రావాల్సింది: ${rupees(sum(get))} (${get.length} పార్టీలు)`, `To collect: ${rupees(sum(get))} (${many(get.length, "party", "parties")})`]));
  const p = raw.last_payment;
  if (p) lines.push(tx(lang, [
    `చివరి చెల్లింపు: ${rupees(p.amount)}, ${dmy(p.paid_on)} (${p.party}${p.i_am === "chemist" ? "కు" : " నుండి"})`,
    `Last payment: ${rupees(p.amount)} on ${dmy(p.paid_on)} (${p.i_am === "chemist" ? "to" : "from"} ${p.party})`]));
  lines.push("", tx(lang, ["మీ పేజీలో నమోదైన బిల్లుల నుండి. పార్టీల జాబితా: DUES", "From the bills entered on your page. Party list: DUES"]), more(lang));
  return lines.join("\n");
}

export function duesRows(raw: ChemRaw): { name: string; amount: number; collect: boolean }[] {
  return (raw.balances ?? []).filter((b) => b.outstanding > 0)
    .map((b) => ({ name: b.name, amount: Math.round(Number(b.outstanding)), collect: b.i_am === "distributor" }))
    .sort((a, b) => Number(b.collect) - Number(a.collect) || b.amount - a.amount).slice(0, 9);
}
export function duesText(raw: ChemRaw, rows: ReturnType<typeof duesRows>, lang: Lang): string {
  if (!rows.length) return [head(lang, ["📒 బాకీలు", "📒 Dues"], raw.name), "", tx(lang, ["✅ ఏ పార్టీతోనూ బాకీ లేదు.", "✅ Nothing due with any party."]), "", more(lang)].join("\n");
  const lines = [head(lang, ["📒 బాకీలు", "📒 Dues"], raw.name), ""];
  rows.forEach((r, i) => lines.push(`${i + 1}. ${r.name} — ${rupees(r.amount)} ${r.collect ? tx(lang, ["(రావాలి)", "(to collect)"]) : tx(lang, ["(ఇవ్వాలి)", "(you owe)"])}`));
  lines.push("", tx(lang, ["నంబర్ పంపండి: రావాల్సినదైతే గుర్తు సందేశం, ఇవ్వాల్సినదైతే మీ పేజీ.", "Reply a number: to collect = a reminder message to send; you owe = your page."]), more(lang));
  return lines.join("\n");
}
export function reminderText(shop: string, amount: number, lang: Lang): string {
  return tx(lang, [
    `🙏 ${shop} నుండి గుర్తు: ${rupees(amount)} బాకీ ఉంది. వీలైనప్పుడు చెల్లించండి. ధన్యవాదాలు.`,
    `🙏 Payment reminder from ${shop}: ${rupees(amount)} is due. Please pay when you can. Thank you.`,
  ]);
}

/** Next due date for a GST return due on day `d` of the month (this month if not passed, else next month). */
export function nextDue(today: string, d: number): string {
  const [y, m, day] = today.split("-").map(Number);
  const yy = day! <= d ? y! : m === 12 ? y! + 1 : y!;
  const mm = day! <= d ? m! : m === 12 ? 1 : m! + 1;
  return `${yy}-${String(mm).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
const daysTo = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
export function gstText(raw: ChemRaw, today: string, lang: Lang): string {
  const r1 = nextDue(today, 11), r3 = nextDue(today, 20);
  const when = (d: string) => { const n = daysTo(today, d); return n === 0 ? tx(lang, ["ఈ రోజే", "today"]) : tx(lang, [`${n} రోజుల్లో`, `in ${many(n, "day", "days")}`]); };
  const m = raw.money ?? { today: 0, month_sale: 0, month_buy: 0 };
  return [head(lang, ["🧮 GST", "🧮 GST"], raw.name), "",
    `GSTR-1: ${dmy(r1)} (${when(r1)})`, `GSTR-3B: ${dmy(r3)} (${when(r3)})`, "",
    tx(lang, [`ఈ నెల మీ బిల్లుల నుండి: అమ్మకాలు ${rupees(m.month_sale)}, కొనుగోళ్లు ${rupees(m.month_buy)} (GST విభజనకు ముందు).`,
      `This month from your bills: sales ${rupees(m.month_sale)}, purchases ${rupees(m.month_buy)} (before the GST split).`]),
    tx(lang, ["మీ CA తేదీలు వేరైతే అవే పాటించండి.", "Follow your CA's dates if different."]), "",
    tx(lang, ["1 = GST పుస్తకాలు తెరవండి", "1 = open GST books"]), more(lang)].join("\n");
}

const ROLE_NAME: Record<string, T2> = { owner: ["యజమాని", "owner"], admin: ["అడ్మిన్", "admin"], staff: ["సిబ్బంది", "staff"] };
export function staffText(shop: string, rows: { name: string; role: string }[], lang: Lang): string {
  const lines = [head(lang, ["👥 సిబ్బంది", "👥 Staff"], shop), ""];
  rows.forEach((r, i) => lines.push(`${i + 1}. ${r.name || tx(lang, ["పేరు లేదు", "No name"])} — ${tx(lang, ROLE_NAME[r.role] ?? [r.role, r.role])}`));
  lines.push("", tx(lang, [
    "చేర్చాలంటే: STAFF ADD పేరు@మెయిల్.com (అడ్మిన్ అయితే చివర ADMIN). వారు ఆ ఈమెయిల్‌తో ఒకసారి సైన్ ఇన్ అయి ఉండాలి.",
    "To add: STAFF ADD name@mail.com (add ADMIN at the end for an admin). They must have signed in once with that email."]), more(lang));
  return lines.join("\n");
}
const ADD_TEXT: Record<AddResult, T2> = {
  added: ["✅ చేర్చాం. వారు తమ ఖాతాలో మీ షాప్‌ను చూస్తారు.", "✅ Added. They will see your shop in their account."],
  not_allowed: ["యజమాని లేదా అడ్మిన్ మాత్రమే సిబ్బందిని చేర్చగలరు (అడ్మిన్‌ను యజమాని మాత్రమే).", "Only the owner or an admin can add staff (only the owner can add an admin)."],
  user_not_found: ["ఆ ఈమెయిల్‌తో ఖాతా లేదు. వారిని ఒకసారి ఆ ఈమెయిల్‌తో సైన్ ఇన్ అవ్వమని చెప్పి మళ్ళీ పంపండి.", "No account with that email yet. Ask them to sign in once with it, then send this again."],
  already_member: ["వారు ఇప్పటికే మీ షాప్‌లో ఉన్నారు.", "They are already in your shop."],
  bad_role: ["STAFF లేదా ADMIN మాత్రమే.", "Only STAFF or ADMIN."],
  failed: ["ఇప్పుడు చేర్చలేకపోయాం. కాసేపటి తర్వాత మళ్ళీ పంపండి.", "Could not add just now. Please try again in a little while."],
};

async function openLink(m: Inbound, lang: Lang, ops: ChemOps, path: string): Promise<Out[]> {
  const base = ops.appBase.replace(/\/$/, "");
  const code = await ops.goCode(m.from, path).catch(() => null);
  if (!code) return [{ text: tx(lang, [`${base}${path}\n(లింక్ ఇప్పుడు తయారు కాలేదు; పేజీలో సైన్ ఇన్ అవ్వండి.)`, `${base}${path}\n(A signed-in link could not be made just now; please sign in on the page.)`]) }];
  return [{ text: tx(lang, [`🔐 నొక్కండి — మీ పేరుతో తెరుచుకుంటుంది (ఒకసారి, 10 నిమిషాలు):\n${base}/go/${code}`, `🔐 Tap — it opens signed in (once, for 10 minutes):\n${base}/go/${code}`]) }];
}

async function run(m: Inbound, lang: Lang, ops: ChemOps, cmd: Cmd, shop: ChemShop): Promise<Out[]> {
  if (cmd === "staff") {
    const rows = await ops.staff(m.from, shop.business_id);
    if (rows === "not_allowed") return [{ text: tx(lang, ["యజమాని లేదా అడ్మిన్ మాత్రమే సిబ్బంది జాబితా చూడగలరు.", "Only the owner or an admin can see the staff list."]) }];
    return [{ text: staffText(shop.name, rows, lang) }];
  }
  const raw = await ops.data(m.from, shop.business_id);
  if (cmd === "today") {
    const t = todayText(raw, lang);
    if (t.paths.length) await ops.setState(m.from, { a: "open", paths: t.paths });
    return [{ text: t.text }];
  }
  if (cmd === "money") return [{ text: moneyText(raw, lang) }];
  if (cmd === "gst") { await ops.setState(m.from, { a: "open", paths: ["/gst-books"] }); return [{ text: gstText(raw, ops.today(), lang) }]; }
  const rows = duesRows(raw);
  if (rows.length) await ops.setState(m.from, { a: "dues", shop: raw.name, rows });
  return [{ text: duesText(raw, rows, lang) }];
}

/** The desk. undefined = not ours (other handlers and the menu go on as before). */
export async function handleChem(m: Inbound, lang: Lang, ops: ChemOps): Promise<Out[] | undefined> {
  if (m.media || m.loc) return undefined;
  const text = m.text.trim();
  const add = parseAdd(text);
  const c = add ? null : parseCmd(text);
  const st = await ops.state(m.from).catch(() => null);

  if (!add && !c) {
    if (!st) return undefined;
    const k = /^([1-9]|1[0-9])$/.test(text) ? Number(text) : 0;
    if (!k) { await ops.clear(m.from).catch(() => {}); return undefined; } // they moved on; let the message go
    if (st.a === "open") {
      const path = st.paths[k - 1];
      return path ? await openLink(m, lang, ops, path) : [{ text: tx(lang, [`1 నుండి ${st.paths.length} లోపు నంబర్ పంపండి.`, `Send a number from 1 to ${st.paths.length}.`]) }];
    }
    if (st.a === "pick") {
      const shops = await ops.shops(m.from);
      const shop = shops.find((s) => s.business_id === st.ids[k - 1]);
      if (!shop) return [{ text: tx(lang, ["ఆ నంబర్ షాప్ లేదు. మళ్ళీ పంపండి.", "No shop with that number. Please send it again."]) }];
      await ops.clear(m.from).catch(() => {});
      return await run(m, lang, ops, st.cmd, shop);
    }
    const r = st.rows[k - 1];
    if (!r) return [{ text: tx(lang, [`1 నుండి ${st.rows.length} లోపు నంబర్ పంపండి.`, `Send a number from 1 to ${st.rows.length}.`]) }];
    if (!r.collect) return await openLink(m, lang, ops, "/orders");
    const msg = reminderText(st.shop, r.amount, lang);
    return [
      { text: tx(lang, [`${r.name} కు ఈ సందేశం మీ WhatsApp నుండి పంపండి (క్రింది సందేశాన్ని ఫార్వర్డ్ చేయండి, లేదా నొక్కండి):\nhttps://wa.me/?text=${encodeURIComponent(msg)}`,
        `Send this to ${r.name} from your own WhatsApp (forward the next message, or tap):\nhttps://wa.me/?text=${encodeURIComponent(msg)}`]) },
      { text: msg },
    ];
  }

  // Not linked: not ours (the same words may mean something to another step); the role menu explains LINK.
  if (!(await ops.linked(m.from).catch(() => false))) return undefined;
  const shops = await ops.shops(m.from).catch(() => [] as ChemShop[]);
  if (!shops.length) return undefined; // linked, but no medical shop or distributor: not ours
  if (add) {
    if (shops.length > 1) return [{ text: tx(lang, ["మీకు ఒకటి కంటే ఎక్కువ షాపులు ఉన్నాయి; సిబ్బందిని పేజీలో చేర్చండి.", "You have more than one shop; please add staff on the page."]) }];
    return [{ text: tx(lang, ADD_TEXT[await ops.addStaff(m.from, shops[0]!.business_id, add.email, add.role).catch(() => "failed" as const)]) }];
  }
  const cmd = c!;
  if (cmd.shop) {
    const shop = shops[cmd.shop - 1];
    if (shop) return await run(m, lang, ops, cmd.cmd, shop);
  }
  if (shops.length === 1) return await run(m, lang, ops, cmd.cmd, shops[0]!);
  const ok = await ops.setState(m.from, { a: "pick", cmd: cmd.cmd, ids: shops.map((s) => s.business_id) });
  const list = shops.map((s, i) => `${i + 1}. ${s.name}`).join("\n");
  return [{ text: ok
    ? tx(lang, [`ఏ షాప్?\n${list}\nనంబర్ పంపండి.`, `Which shop?\n${list}\nReply a number.`])
    : tx(lang, [`ఏ షాప్? పదం తర్వాత నంబర్ పంపండి, ఉదా. "${text} 2"\n${list}`, `Which shop? Send the word with its number, e.g. "${text} 2"\n${list}`]) }];
}
