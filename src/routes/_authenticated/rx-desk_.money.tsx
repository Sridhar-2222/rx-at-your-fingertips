// Money check-up (Chemist AI master structure, 5 Dec 2026, quadrant 3 "Accounting intelligence"). Not day-to-day
// accounting: the owner gives whatever figures they already have (typed, one spoken sentence, an Excel / CSV month table,
// a pasted day book or their own Meta AI's reading of a day-book photo) and each module works on its own. Rules and
// tests: lib/chemist-intelligence.ts (from PR #597). Figures are kept ONLY on this phone per account and shop until a
// reviewed database table exists; nothing is uploaded. Owner/admin only (UI; the figures never leave the phone).
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DeskShell, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/hooks/use-session";
import { useMyShops } from "@/hooks/use-my-shops";
import { amountIn } from "@/lib/voice-journeys";
import {
  branches, change, compareMonths, dailyView, DAY_BOOK_PROMPT, EXPENSE_CATEGORIES, EXPENSE_TEXT, NEED_TEXT, parseDayBook, parseMonthTable,
  parseMoneySentence, pct, previousMonth, PRIMARY, PRIMARY_TEXT, rs, rupeesToPaise, sameMonthLastYear, seasons, summarize, textRows, trend, type Summary,
} from "@/lib/chemist-intelligence";

export const Route = createFileRoute("/_authenticated/rx-desk_/money")({
  head: () => ({ meta: [{ title: "Money check-up — Rx Desk" }] }),
  component: MoneyPage,
});

const ui = {
  title: { en: "Money check-up", te: "ఆర్థిక విశ్లేషణ" },
  intro: { en: "Give only the figures you have. Each part works on its own. Not day-to-day accounting.", te: "మీ దగ్గర ఉన్న లెక్కలే ఇవ్వండి. ప్రతి భాగం విడిగా పనిచేస్తుంది. రోజువారీ అకౌంటింగ్ కాదు." },
  phone: { en: "Kept only on this phone. Nothing is uploaded.", te: "ఈ ఫోన్‌లో మాత్రమే. ఏదీ అప్‌లోడ్ కాదు." },
  ownerOnly: { en: "Only the shop owner or admin sees money figures.", te: "డబ్బు లెక్కలు షాప్ యజమాని / అడ్మిన్‌కే." },
  tabs: { enter: { en: "Enter", te: "నమోదు" }, result: { en: "This month", te: "ఈ నెల" }, trend: { en: "Trends", te: "ధోరణులు" }, bring: { en: "Bring figures", te: "లెక్కలు తెండి" } },
  month: { en: "Month", te: "నెల" },
  say: { en: "Say it: “sales 4.5 lakh, purchases 3 lakh, expenses 60 thousand”", te: "చెప్పండి: “అమ్మకాలు నాలుగున్నర లక్షలు, కొనుగోళ్లు మూడు లక్షలు, ఖర్చులు అరవై వేలు”" },
  sales: { en: "Sales (net)", te: "అమ్మకాలు (నికర)" }, purchases: { en: "Purchases", te: "కొనుగోళ్లు" },
  opening: { en: "Opening stock value", te: "ప్రారంభ స్టాక్ విలువ" }, closing: { en: "Closing stock value", te: "ముగింపు స్టాక్ విలువ" },
  cogs: { en: "Cost of goods sold (from accountant)", te: "అమ్మిన సరుకు ఖర్చు (అకౌంటెంట్ నుంచి)" },
  expenses: { en: "Operating expenses (total)", te: "నిర్వహణ ఖర్చులు (మొత్తం)" }, reported: { en: "Profit as reported by accountant", te: "అకౌంటెంట్ చెప్పిన లాభం" },
  byExpense: { en: "Expenses by category (optional)", te: "కేటగిరీ వారీ ఖర్చులు (ఐచ్ఛికం)" },
  byCategory: { en: "Sales by product category (optional; each sale in one category only)", te: "ప్రోడక్ట్ కేటగిరీ వారీ అమ్మకాలు (ఐచ్ఛికం; ఒక్కో అమ్మకం ఒకే కేటగిరీలో)" },
  catCost: { en: "cost", te: "ఖర్చు" },
  fridge: { en: "Of which refrigerated (a tag, not added again)", te: "అందులో ఫ్రిజ్ మందులు (ట్యాగ్, మళ్ళీ కలపబడదు)" },
  save: { en: "✓ Save this month", te: "✓ ఈ నెల సేవ్" }, saved: { en: "Saved on this phone.", te: "ఈ ఫోన్‌లో సేవ్ అయింది." },
  remove: { en: "Delete this month", te: "ఈ నెల తొలగించు" },
  bad: { en: "Check the amounts: numbers only (e.g. 450000 or 4.5 lakh).", te: "మొత్తాలు చూడండి: సంఖ్యలు మాత్రమే (ఉదా 450000 లేదా 4.5 లక్షలు)." },
  purchasesNote: { en: "Purchases are shown on their own. They are not the cost of goods sold.", te: "కొనుగోళ్లు విడిగా చూపిస్తాం. అవి అమ్మిన సరుకు ఖర్చు కాదు." },
  needs: { en: "Needs", te: "కావాలి" },
  noMonth: { en: "No figures for this month yet.", te: "ఈ నెలకు ఇంకా లెక్కలు లేవు." },
  pasteTable: { en: "Excel or CSV with a Month column (Month, Sales, Purchases, COGS, Opening, Closing, Expenses, Profit)", te: "Month కాలమ్‌తో Excel లేదా CSV (Month, Sales, Purchases, COGS, Opening, Closing, Expenses, Profit)" },
  file: { en: "Choose Excel / CSV file", te: "Excel / CSV ఫైల్ ఎంచుకోండి" },
  orPaste: { en: "or paste rows here", te: "లేదా వరుసలు ఇక్కడ అతికించండి" },
  read: { en: "Read", te: "చదువు" },
  found: { en: "months found — check and add", te: "నెలలు దొరికాయి — చూసి చేర్చండి" },
  addAll: { en: "✓ Add these months (replaces the same months)", te: "✓ ఈ నెలలు చేర్చు (అదే నెలలను మార్చుతుంది)" },
  rowsBad: { en: "Rows not used", te: "వాడని వరుసలు" },
  dayBook: { en: "Sales day book for the month: one line per day, e.g. “1 12500”", te: "నెల సేల్స్ డే బుక్: రోజుకు ఒక లైన్, ఉదా “1 12500”" },
  metaAi: { en: "Photo of the day book? Send it to your own Meta AI / Gemini with this instruction, then paste its reply here.", te: "డే బుక్ ఫోటోనా? ఈ సూచనతో మీ Meta AI / Gemini కి పంపి, జవాబు ఇక్కడ అతికించండి." },
  copy: { en: "Copy instruction", te: "సూచన కాపీ" }, copied: { en: "Copied", te: "కాపీ అయింది" },
  daysAdded: { en: "days added to", te: "రోజులు చేర్చాం:" },
};

type Store = Record<string, Summary>; // period -> summary
const keyFor = (user: string, shop: string) => `rxd-money:${user}:${shop}`;
function readStore(raw: string | null): Store {
  try { const v = raw ? JSON.parse(raw) : {}; return v && typeof v === "object" ? (v as Store) : {}; } catch { return {}; }
}
const thisMonth = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 7);

function useMoney(shop: string | undefined) {
  const { session } = useSession();
  const user = session?.user.id;
  const key = user && shop ? keyFor(user, shop) : null;
  const [store, setStore] = useState<Store>({});
  useEffect(() => { if (!key) return; try { setStore(readStore(localStorage.getItem(key))); } catch { setStore({}); } }, [key]);
  const write = (next: Store) => { setStore(next); if (key) try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private mode */ } };
  return { store, write, user };
}

function MoneyPage() {
  const { lang, t } = useLang();
  const { shop, isAdmin, shops } = useDeskShop(null);
  const money = useMoney(shop?.business_id);
  const [tab, setTab] = useState<"enter" | "result" | "trend" | "bring">("enter");
  const [period, setPeriod] = useState(thisMonth());
  if (shops.isLoading) return <DeskShell title={`₹ ${t(ui.title)}`}><p>…</p></DeskShell>;
  if (!isAdmin) return <DeskShell title={`₹ ${t(ui.title)}`}><Notice tone="warn" text={t(ui.ownerOnly)} /></DeskShell>;
  return (
    <DeskShell title={`₹ ${t(ui.title)}`}>
      <p className="text-sm">{t(ui.intro)}</p>
      <p className={`text-xs ${desk.soft}`}>🔒 {t(ui.phone)}</p>
      <div className="grid grid-cols-4 gap-1" role="tablist">
        {(["enter", "result", "trend", "bring"] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} className={`${desk.btn} min-h-11 px-1 text-sm ${tab === k ? desk.green : desk.ghost}`}>{t(ui.tabs[k])}</button>
        ))}
      </div>
      {tab !== "trend" ? (
        <label className="block space-y-1"><span className="text-sm font-semibold">{t(ui.month)}</span>
          <input type="month" value={period} onChange={(e) => e.target.value && setPeriod(e.target.value)} className={desk.input} />
        </label>
      ) : null}
      {tab === "enter" ? <EnterMonth key={period} period={period} store={money.store} write={money.write} /> : null}
      {tab === "result" ? <MonthResultView period={period} store={money.store} /> : null}
      {tab === "trend" ? <Trends store={money.store} user={money.user} /> : null}
      {tab === "bring" ? <Bring period={period} store={money.store} write={money.write} /> : null}
      <p className={`text-xs ${desk.soft}`}>{lang === "te" ? "కొనుగోళ్లను ఎప్పుడూ అమ్మిన సరుకు ఖర్చుగా తీసుకోము. లేని లెక్కలను ఊహించము." : "Purchases are never taken as the cost of goods sold. Missing figures are never made up."}</p>
    </DeskShell>
  );
}

const FIELDS = ["sales", "purchases", "openingStock", "closingStock", "cogs", "expenses", "reportedProfit"] as const;
const LABEL: Record<(typeof FIELDS)[number], { en: string; te: string }> = { sales: ui.sales, purchases: ui.purchases, openingStock: ui.opening, closingStock: ui.closing, cogs: ui.cogs, expenses: ui.expenses, reportedProfit: ui.reported };
const toText = (paise: number | undefined) => (paise === undefined ? "" : String(paise / 100));
/** Typed rupees → paise; "" = not given; NaN = unclear. "4.5 lakh", "45,000", "-2000" (profit only). */
function readRupees(v: string, negative = false): number | undefined | typeof NaN {
  const t = v.trim();
  if (!t) return undefined;
  if (negative && /^-\s*[\d,.]+$/.test(t)) { const n = Number(t.replace(/[\s,]/g, "")); return Number.isFinite(n) ? Math.round(n * 100) : NaN; }
  return rupeesToPaise(amountIn(t)) ?? NaN;
}

function EnterMonth({ period, store, write }: { period: string; store: Store; write: (s: Store) => void }) {
  const { lang, t } = useLang();
  const cur = store[period];
  const [f, setF] = useState<Record<string, string>>(() => Object.fromEntries(FIELDS.map((k) => [k, toText(cur?.[k] as number | undefined)])));
  const [ex, setEx] = useState<Record<string, string>>(() => Object.fromEntries(EXPENSE_CATEGORIES.map((k) => [k, toText(cur?.expenseCategories?.[k])])));
  const [cat, setCat] = useState<Record<string, string>>(() => Object.fromEntries(PRIMARY.map((k) => [k, toText(cur?.salesCategories?.[k])])));
  const [cost, setCost] = useState<Record<string, string>>(() => Object.fromEntries(PRIMARY.map((k) => [k, toText(cur?.categoryCost?.[k])])));
  const [fridge, setFridge] = useState(toText(cur?.refrigeratedSales));
  const [msg, setMsg] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
  const [source, setSource] = useState<Summary["source"]>(cur?.source ?? "typed");
  const v = useListen(lang, (said) => {
    const got = parseMoneySentence(said, amountIn);
    if (!Object.keys(got).length) { setMsg({ tone: "bad", text: t(ui.bad) }); return; }
    setF((x) => ({ ...x, ...Object.fromEntries(Object.entries(got).map(([k, p]) => [k, String((p as number) / 100)])) })); setSource("voice"); setMsg(null);
  });
  function save() {
    const s: Summary = { period, source: source ?? "typed", updatedAt: new Date().toISOString() };
    let bad = false;
    for (const k of FIELDS) { const r = readRupees(f[k] ?? "", k === "reportedProfit"); if (Number.isNaN(r)) bad = true; else if (r !== undefined) (s as Record<string, unknown>)[k] = r; }
    const group = (src: Record<string, string>) => { const o: Record<string, number> = {}; for (const [k, val] of Object.entries(src)) { const r = readRupees(val); if (Number.isNaN(r)) bad = true; else if (r !== undefined) o[k] = r as number; } return Object.keys(o).length ? o : undefined; };
    const e = group(ex), c = group(cat), cc = group(cost);
    if (e) s.expenseCategories = e; if (c) s.salesCategories = c; if (cc) s.categoryCost = cc;
    const fr = readRupees(fridge); if (Number.isNaN(fr)) bad = true; else if (fr !== undefined) s.refrigeratedSales = fr as number;
    if (cur?.days) s.days = cur.days;
    if (bad) { setMsg({ tone: "bad", text: t(ui.bad) }); return; }
    try { summarize(s); } catch { setMsg({ tone: "bad", text: t(ui.bad) }); return; }
    write({ ...store, [period]: s }); setMsg({ tone: "info", text: t(ui.saved) });
  }
  const field = (k: string, label: { en: string; te: string }, val: string, set: (v: string) => void) => (
    <label key={k} className="block space-y-1"><span className="text-sm font-semibold">{t(label)}</span>
      <input inputMode="decimal" value={val} placeholder="₹" onChange={(e) => set(e.target.value)} className={desk.input} />
    </label>
  );
  return (
    <section className={`${desk.card} space-y-3`}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={v.listening ? v.stop : v.listen} aria-pressed={v.listening} className={`grid h-14 w-14 shrink-0 place-items-center rounded-full text-2xl ${v.listening ? "animate-pulse bg-[#e5674f]" : "bg-[#2fbf71]"} text-[#06120c]`}>🎙️</button>
        <p className={`text-sm ${desk.soft}`}>{t(ui.say)}</p>
      </div>
      <OnlineAsk v={v} />
      {FIELDS.map((k) => field(k, LABEL[k], f[k] ?? "", (val) => setF((x) => ({ ...x, [k]: val }))))}
      <p className={`text-xs ${desk.soft}`}>{t(ui.purchasesNote)}</p>
      <details className="space-y-2"><summary className="cursor-pointer font-bold">{t(ui.byExpense)}</summary>
        {EXPENSE_CATEGORIES.map((k) => field(`e-${k}`, EXPENSE_TEXT[k], ex[k] ?? "", (val) => setEx((x) => ({ ...x, [k]: val }))))}
      </details>
      <details className="space-y-2"><summary className="cursor-pointer font-bold">{t(ui.byCategory)}</summary>
        {PRIMARY.map((k) => (
          <div key={k} className="grid grid-cols-2 gap-2">
            {field(`c-${k}`, PRIMARY_TEXT[k], cat[k] ?? "", (val) => setCat((x) => ({ ...x, [k]: val })))}
            {field(`cc-${k}`, { en: `${PRIMARY_TEXT[k].en} ${ui.catCost.en}`, te: `${PRIMARY_TEXT[k].te} ${ui.catCost.te}` }, cost[k] ?? "", (val) => setCost((x) => ({ ...x, [k]: val })))}
          </div>
        ))}
        {field("fridge", ui.fridge, fridge, setFridge)}
      </details>
      {msg ? <Notice tone={msg.tone} text={msg.text} /> : null}
      <button type="button" onClick={save} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.save)}</button>
      {cur ? <button type="button" onClick={() => { const n = { ...store }; delete n[period]; write(n); }} className={`${desk.btn} ${desk.ghost} w-full text-sm`}>{t(ui.remove)}</button> : null}
    </section>
  );
}

function Line({ label, value, need }: { label: string; value: string; need?: string | undefined }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[#24332e] py-2 last:border-0">
      <span className="text-sm">{label}</span>
      <span className="text-right font-extrabold">{value}{need ? <span className={`block text-[11px] font-normal ${desk.soft}`}>{need}</span> : null}</span>
    </div>
  );
}

function MonthResultView({ period, store }: { period: string; store: Store }) {
  const { lang, t } = useLang();
  const s = store[period];
  if (!s) return <Notice tone="warn" text={t(ui.noMonth)} />;
  const r = summarize(s);
  const needText = (n: (keyof typeof NEED_TEXT)[]) => (n.length ? `${t(ui.needs)}: ${n.map((x) => NEED_TEXT[x][lang]).join(", ")}` : undefined);
  const prev = store[previousMonth(period)], ly = store[sameMonthLastYear(period)];
  const mom = prev ? compareMonths(s, prev) : null, yoy = ly ? compareMonths(s, ly) : null;
  const d = dailyView(s);
  return (
    <div className="space-y-3">
      <section className={desk.card}>
        <h2 className="mb-1 font-extrabold">{lang === "te" ? "లాభం" : "Profit"}</h2>
        <Line label={t(ui.sales)} value={rs(r.sales)} />
        <Line label={`${t(ui.cogs).split(" (")[0]}${r.cogsBasis === "stock" ? (lang === "te" ? " (స్టాక్ నుంచి)" : " (from stock)") : ""}`} value={rs(r.cogs)} need={r.cogs === null ? NEED_TEXT.cogs[lang] : undefined} />
        <Line label={lang === "te" ? "స్థూల లాభం" : "Gross profit"} value={`${rs(r.grossProfit)}${r.grossMargin !== null ? ` · ${pct(r.grossMargin)}` : ""}`} need={needText(r.needs.gross)} />
        <Line label={t(ui.expenses)} value={rs(r.expenses)} />
        <Line label={lang === "te" ? "నిర్వహణ లాభం" : "Operating profit"} value={rs(r.operatingProfit)} need={needText(r.needs.operating)} />
        {r.reportedProfit !== null ? <Line label={t(ui.reported)} value={rs(r.reportedProfit)} /> : null}
        <Line label={lang === "te" ? "బ్రేక్-ఈవెన్ అమ్మకాలు" : "Break-even sales"} value={rs(r.breakEvenSales)} need={needText(r.needs.breakEven)} />
        <Line label={t(ui.purchases)} value={rs(r.purchases)} />
      </section>
      <section className={desk.card}>
        <h2 className="mb-1 font-extrabold">{lang === "te" ? "పోలిక" : "Compared"}</h2>
        <Line label={lang === "te" ? "అమ్మకాలు — గత నెలతో" : "Sales vs last month"} value={change(mom?.salesGrowth)} />
        <Line label={lang === "te" ? "అమ్మకాలు — గత సంవత్సరం అదే నెలతో" : "Sales vs same month last year"} value={change(yoy?.salesGrowth)} />
        <Line label={lang === "te" ? "ఖర్చులు — గత నెలతో" : "Expenses vs last month"} value={change(mom?.expenseGrowth)} />
        <Line label={lang === "te" ? "ఖర్చులు / అమ్మకాలు" : "Expenses / sales"} value={pct(r.expenseRatio)} />
      </section>
      <section className={desk.card}>
        <h2 className="mb-1 font-extrabold">{lang === "te" ? "పెట్టుబడి ఉత్పాదకత" : "Capital productivity"}</h2>
        <Line label={lang === "te" ? "సగటు స్టాక్" : "Average stock"} value={rs(r.avgStock === null ? null : Math.round(r.avgStock))} need={needText(r.needs.capital)} />
        <Line label={lang === "te" ? "స్టాక్ తిరిగిన సార్లు (ఈ నెల)" : "Stock turns this month"} value={r.stockTurns === null ? "—" : r.stockTurns.toFixed(2)} />
        <Line label={lang === "te" ? "₹1 స్టాక్‌పై స్థూల లాభం" : "Gross profit per ₹1 of stock"} value={r.gmroi === null ? "—" : `₹${r.gmroi.toFixed(2)}`} />
      </section>
      {r.salesCategories.length || r.expenseCategories.length ? (
        <section className={desk.card}>
          <h2 className="mb-1 font-extrabold">{lang === "te" ? "కేటగిరీలు" : "Categories"}</h2>
          {r.salesCategories.map((c) => <Line key={c.name} label={PRIMARY_TEXT[c.name as keyof typeof PRIMARY_TEXT][lang]} value={`${rs(c.amount)} · ${pct(c.share)}${c.margin !== null ? ` · ${lang === "te" ? "మార్జిన్" : "margin"} ${pct(c.margin)}` : ""}`} />)}
          {r.unclassified !== null && r.salesCategories.length ? <Line label={lang === "te" ? "వర్గీకరించనివి" : "Not classified"} value={rs(r.unclassified)} /> : null}
          {r.categoryOverlap ? <Notice tone="warn" text={lang === "te" ? "కేటగిరీల మొత్తం అమ్మకాల కంటే ఎక్కువ — ఏదో రెండుసార్లు లెక్కించారు." : "Categories add up to more than sales — something is counted twice."} /> : null}
          {r.refrigerated ? <Line label={t(ui.fridge)} value={`${rs(r.refrigerated.amount)} · ${pct(r.refrigerated.share)}`} /> : null}
          {r.expenseCategories.map((c) => <Line key={c.name} label={EXPENSE_TEXT[c.name as keyof typeof EXPENSE_TEXT]?.[lang] ?? c.name} value={`${rs(c.amount)} · ${pct(c.share)}`} />)}
          {r.expenseMismatch ? <Notice tone="warn" text={lang === "te" ? "కేటగిరీ ఖర్చుల మొత్తం, మొత్తం ఖర్చు సరిపోలడం లేదు." : "Expense categories do not add up to the expense total."} /> : null}
        </section>
      ) : null}
      {d ? (
        <section className={desk.card}>
          <h2 className="mb-1 font-extrabold">{lang === "te" ? "రోజువారీ అమ్మకాలు" : "Day by day"}</h2>
          <Line label={lang === "te" ? "రోజులు / సగటు" : "Days / average"} value={`${d.days} · ${rs(d.average)}`} />
          <Line label={lang === "te" ? "అత్యధికం" : "Best day"} value={`${d.best.day.slice(8)} · ${rs(d.best.amount)}`} />
          <Line label={lang === "te" ? "అత్యల్పం" : "Lowest day"} value={`${d.worst.day.slice(8)} · ${rs(d.worst.amount)}`} />
          {d.monthTotalDiffers ? <Notice tone="warn" text={lang === "te" ? `డే బుక్ మొత్తం ${rs(d.total)} — నెల అమ్మకాలతో సరిపోలడం లేదు (కలపలేదు).` : `Day book total ${rs(d.total)} differs from month sales (not added).`} /> : null}
          <ul className="mt-2 max-h-60 space-y-1 overflow-auto text-sm">{d.rows.map((x) => <li key={x.day} className="flex justify-between"><span>{x.day.slice(8)}</span><span>{rs(x.amount)} <span className={desk.soft}>{change(x.change)}</span></span></li>)}</ul>
        </section>
      ) : null}
    </div>
  );
}

function Trends({ store, user }: { store: Store; user: string | undefined }) {
  const { lang } = useLang();
  const list = Object.values(store);
  const rows = trend(list);
  const season = seasons(list);
  const shops = useMyShops();
  const mine = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist" && (s.role === "owner" || s.role === "admin"));
  const latest = rows.at(-1)?.period;
  const branchRows = useMemo(() => {
    if (!user || mine.length < 2 || !latest) return null;
    return branches(mine.map((s) => { let other: Store = {}; try { other = readStore(localStorage.getItem(keyFor(user, s.business_id))); } catch { /* none */ } return { shop: s.business_id, name: s.businesses?.legal_name ?? "", summary: other[latest] }; }));
  }, [user, mine.length, latest]);
  const months = lang === "te" ? ["జన", "ఫిబ్ర", "మార్చి", "ఏప్రి", "మే", "జూన్", "జూలై", "ఆగ", "సెప్టె", "అక్టో", "నవం", "డిసెం"] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (!rows.length) return <Notice tone="warn" text={lang === "te" ? "ఇంకా నెలలు లేవు." : "No months yet."} />;
  return (
    <div className="space-y-3">
      <section className={`${desk.card} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead><tr className={desk.soft}><th className="text-left">{lang === "te" ? "నెల" : "Month"}</th><th className="text-right">{lang === "te" ? "అమ్మకాలు" : "Sales"}</th><th className="text-right">{lang === "te" ? "ఖర్చులు" : "Expenses"}</th><th className="text-right">{lang === "te" ? "నిర్వహణ లాభం" : "Op. profit"}</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.period} className="border-t border-[#24332e]"><td className="py-1">{r.period}</td><td className="text-right">{rs(r.sales)}</td><td className="text-right">{rs(r.expenses)}</td><td className="text-right">{rs(r.operating)}</td></tr>)}</tbody>
        </table>
      </section>
      <section className={desk.card}>
        <h2 className="mb-1 font-extrabold">{lang === "te" ? "సీజన్లు" : "Seasons"}</h2>
        {season ? (
          <p className="text-sm">{lang === "te" ? "ఎక్కువ అమ్మకాల నెలలు" : "Strongest months"}: <b>{season.high.map((m) => months[m - 1]).join(", ")}</b> · {lang === "te" ? "తక్కువ" : "weakest"}: {season.low.map((m) => months[m - 1]).join(", ")}</p>
        ) : <p className={`text-sm ${desk.soft}`}>{lang === "te" ? "సీజన్లు చూడడానికి కనీసం 6 వేర్వేరు నెలలు కావాలి." : "Needs at least 6 different months."}</p>}
      </section>
      {branchRows ? (
        <section className={desk.card}>
          <h2 className="mb-1 font-extrabold">{lang === "te" ? `బ్రాంచీలు — ${latest}` : `Branches — ${latest}`}</h2>
          {branchRows.map((b) => <Line key={b.shop} label={b.name} value={`${rs(b.sales)} · ${rs(b.operating)}`} />)}
          <p className={`text-xs ${desk.soft}`}>{lang === "te" ? "అమ్మకాలు · నిర్వహణ లాభం (ఈ ఫోన్‌లో నమోదు చేసినవి)" : "Sales · operating profit (as entered on this phone)"}</p>
        </section>
      ) : null}
    </div>
  );
}

function Bring({ period, store, write }: { period: string; store: Store; write: (s: Store) => void }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [found, setFound] = useState<ReturnType<typeof parseMonthTable> | null>(null);
  const [day, setDay] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  async function readFile(file: File) {
    if (/\.xlsx$/i.test(file.name)) {
      const { default: readXlsx } = await import("read-excel-file/browser");
      setFound(parseMonthTable(((await readXlsx(file))[0]?.data ?? []) as unknown[][]));
    } else setFound(parseMonthTable(textRows(await file.text())));
  }
  return (
    <div className="space-y-3">
      <section className={`${desk.card} space-y-2`}>
        <p className="text-sm font-semibold">{t(ui.pasteTable)}</p>
        <label className={`${desk.btn} ${desk.ghost} w-full cursor-pointer`}>📄 {t(ui.file)}
          <input type="file" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void readFile(f); }} />
        </label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={t(ui.orPaste)} rows={4} className={`${desk.input} py-2`} />
        <button type="button" onClick={() => setFound(parseMonthTable(textRows(text)))} className={`${desk.btn} ${desk.ghost} w-full`}>{t(ui.read)}</button>
        {found ? (
          <div className="space-y-2">
            <p className="text-sm font-bold">{found.months.length} {t(ui.found)}</p>
            <ul className="text-sm">{found.months.map((m) => <li key={m.period}>{m.period}: {rs(m.sales)} · {rs(m.expenses)}</li>)}</ul>
            {found.problems.length ? <p className="text-xs text-[#e5674f]">{t(ui.rowsBad)}: {found.problems.map((p) => p.row).join(", ")}</p> : null}
            {found.months.length ? <button type="button" onClick={() => { const n = { ...store }; for (const m of found.months) n[m.period] = { ...m, ...(store[m.period]?.days ? { days: store[m.period]!.days } : {}), updatedAt: new Date().toISOString() }; write(n); setFound(null); setText(""); setMsg(t(ui.saved)); }} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.addAll)}</button> : null}
          </div>
        ) : null}
      </section>
      <section className={`${desk.card} space-y-2`}>
        <p className="text-sm font-semibold">{t(ui.dayBook)} ({period})</p>
        <p className={`text-xs ${desk.soft}`}>{t(ui.metaAi)}</p>
        <button type="button" onClick={() => { void navigator.clipboard?.writeText(DAY_BOOK_PROMPT).then(() => setCopied(true)); }} className={`${desk.btn} ${desk.ghost} w-full text-sm`}>{copied ? `✓ ${t(ui.copied)}` : t(ui.copy)}</button>
        <textarea value={day} onChange={(e) => setDay(e.target.value)} rows={5} placeholder={"1 12500\n2 13000"} className={`${desk.input} py-2`} />
        <button type="button" onClick={() => {
          const r = parseDayBook(day, period);
          const n = Object.keys(r.days).length;
          if (n) write({ ...store, [period]: { ...(store[period] ?? { period }), days: { ...(store[period]?.days ?? {}), ...r.days }, source: store[period]?.source ?? "day-book", updatedAt: new Date().toISOString() } });
          setMsg(`${n} ${t(ui.daysAdded)} ${period}${r.problems.length ? ` · ${t(ui.rowsBad)}: ${r.problems.join(", ")}` : ""}`);
          if (n) setDay("");
        }} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.read)}</button>
      </section>
      {msg ? <Notice text={msg} /> : null}
    </div>
  );
}
