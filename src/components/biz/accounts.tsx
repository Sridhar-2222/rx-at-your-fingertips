import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { ChemistShopPage, type ShellProps, btn, btn2, field } from "@/components/chemist-shop-page";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { todayIst } from "@/lib/iso-date";
import { ACCOUNT_COLUMNS, advanceBalances, columnExample, columnLabel, columnTotals, isAccountColumn, parseAmount, profit, type AccountColumn } from "@/lib/shop-accounts";
import { BILL_ACCEPT, isAdminRole, loadAllAdvances, loadEntries, loadRecoveries, loadStaff, monthEnd, monthOf, openBill, uploadBill, type ChemistShop } from "@/lib/shop-accounts-data";


const p = (en: string, te: string) => ({ en, te });
const ui = {
  title: p("Accounts", "ఖాతాలు"), intro: p("Money in and out of the shop, with the bill behind each entry.", "షాప్ డబ్బు లోపలికి, బయటికి — ప్రతి నమోదు వెనుక బిల్లుతో."),
  month: p("Month", "నెల"), add: p("Add entry", "నమోదు చేర్చండి"), date: p("Date", "తేదీ"), column: p("Column", "కాలమ్"), amount: p("Amount ₹", "మొత్తం ₹"), note: p("Short note", "చిన్న గమనిక"),
  staff: p("Staff member", "సిబ్బంది"), reason: p("Reason (needed for advances)", "కారణం (అడ్వాన్సుకు తప్పనిసరి)"),
  bill: p("Supporting bill (optional)", "సహాయక బిల్లు (ఐచ్ఛికం)"), upload: p("Upload bill (photo / PDF)", "బిల్లు అప్‌లోడ్ (ఫోటో / PDF)"), billNeeded: p("Upload bill (photo / PDF) — needed for purchases", "బిల్లు అప్‌లోడ్ (ఫోటో / PDF) — కొనుగోళ్లకు అవసరం"), monthTotal: p("This month", "ఈ నెల"), camera: p("Take photo", "ఫోటో తీయండి"), file: p("Choose file", "ఫైల్ ఎంచుకోండి"), attached: p("Bill attached (paper kept in shop)", "బిల్లు ఉంది (పేపర్ షాప్‌లో ఉంది)"),
  askBill: p("Purchases: please add the purchase bill or tick “Bill attached”.", "కొనుగోళ్లు: కొనుగోలు బిల్లు చేర్చండి లేదా “బిల్లు ఉంది” టిక్ చేయండి."),
  storeBill: p("Upload store bill", "స్టోర్ బిల్లు అప్‌లోడ్"), storeHint: p("Bill chosen: pick the column, amount and date below, then save.", "బిల్లు ఎంచుకున్నారు: కింద కాలమ్, మొత్తం, తేదీ ఎంచుకుని సేవ్ చేయండి."),
  save: p("Save", "సేవ్"), saved: p("Saved.", "సేవ్ అయింది."), failed: p("Could not save. Check the details and try again.", "సేవ్ కాలేదు. వివరాలు చూసి మళ్ళీ ప్రయత్నించండి."),
  total: p("Total", "మొత్తం"), profit: p("Profit (Sales − costs, advances not counted)", "లాభం (అమ్మకాలు − ఖర్చులు, అడ్వాన్సులు లెక్కలో లేవు)"), outstanding: p("Staff advances outstanding", "బాకీ ఉన్న సిబ్బంది అడ్వాన్సులు"),
  view: p("Open bill", "బిల్లు తెరవండి"), voidIt: p("Void", "రద్దు"), voidAsk: p("Reason for voiding this entry?", "ఈ నమోదు రద్దుకు కారణం?"), voided: p("voided", "రద్దు"),
  advTitle: p("Staff advances", "సిబ్బంది అడ్వాన్సులు"), given: p("Given", "ఇచ్చినది"), recovered: p("Recovered", "తిరిగి వచ్చినది"), balance: p("Balance", "బాకీ"),
  recover: p("Record recovery", "తిరిగి వసూలు నమోదు"), salary: p("Deducted from salary", "జీతం నుండి కోత"), cash: p("Cash returned", "నగదు తిరిగి ఇచ్చారు"),
  mine: p("My advances", "నా అడ్వాన్సులు"), staffOnly: p("Only the owner or admin can see the shop accounts. Below are your own advances.", "షాప్ ఖాతాలు యజమాని లేదా అడ్మిన్ మాత్రమే చూడగలరు. కింద మీ స్వంత అడ్వాన్సులు."),
  givenBy: p("given by", "ఇచ్చినవారు"),
};

/** only = one account column (Business detail page); omitted = all columns + monthly profit. */
export function AccountsPage({ back, top, only, title, intro }: ShellProps & { only?: AccountColumn; title?: { en: string; te: string }; intro?: { en: string; te: string } } = {}) {
  return <ChemistShopPage title={title ?? ui.title} intro={intro ?? ui.intro} back={back} top={top}>{(shop, user) => isAdminRole(shop.role) ? <AdminAccounts shop={shop} user={user} only={only} /> : <MyAdvances shop={shop} user={user} />}</ChemistShopPage>;
}

function MyAdvances({ shop, user }: { shop: ChemistShop; user: string }) {
  const { t } = useLang();
  const q = useQuery({ queryKey: ["my-advances", shop.business_id, user], queryFn: async () => ({ adv: await loadAllAdvances(shop.business_id), rec: await loadRecoveries(shop.business_id) }) });
  if (q.isPending) return <Loading />; if (q.error) return <LoadFailed onRetry={() => q.refetch()} />;
  const b = advanceBalances(q.data.adv, q.data.rec).find((x) => x.staff === user) ?? { given: 0, recovered: 0, balance: 0 };
  return <section className="space-y-3"><p className="rounded-lg bg-secondary p-3">{t(ui.staffOnly)}</p><h2 className="text-xl font-bold">{t(ui.mine)}</h2>
    <p>{t(ui.given)} ₹{b.given} · {t(ui.recovered)} ₹{b.recovered} · <b>{t(ui.balance)} ₹{b.balance}</b></p>
    <ul className="space-y-1">{q.data.adv.filter((a) => !a.voided_at).map((a) => <li key={a.id} className="rounded border p-2">{a.entry_date} · ₹{Number(a.amount)} · {a.note}</li>)}
      {q.data.rec.filter((r) => !r.voided_at).map((r) => <li key={r.id} className="rounded border p-2">{r.recovered_on} · −₹{Number(r.amount)} · {t(r.method === "salary" ? ui.salary : ui.cash)}</li>)}</ul></section>;
}

function AdminAccounts({ shop, user, only }: { shop: ChemistShop; user: string; only?: AccountColumn | undefined }) {
  const { t } = useLang(); const qc = useQueryClient(); const biz = shop.business_id;
  const [month, setMonth] = useState(monthOf(todayIst()));
  const [date, setDate] = useState(todayIst()), [col, setCol] = useState<AccountColumn>(only ?? "sales"), [amount, setAmount] = useState(""), [note, setNote] = useState(""), [staff, setStaff] = useState("");
  const [file, setFile] = useState<File | null>(null), [attached, setAttached] = useState(false), [fromStore, setFromStore] = useState(false);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState<"saved" | "failed" | null>(null);
  const storeInput = useRef<HTMLInputElement>(null), formRef = useRef<HTMLFormElement>(null), lock = useRef(false);
  const key = ["accounts", biz, month];
  const q = useQuery({ queryKey: key, queryFn: async () => {
    const [entries, adv, rec, staffList] = await Promise.all([loadEntries(biz, `${month}-01`, monthEnd(month)), loadAllAdvances(biz), loadRecoveries(biz), loadStaff(biz)]);
    return { entries, adv, rec, staffList };
  } });
  const refresh = () => qc.invalidateQueries({ queryKey: ["accounts", biz] });
  async function run(fn: () => Promise<void>) {
    if (lock.current) return; lock.current = true; setBusy(true); setMsg(null);
    try { await fn(); setMsg("saved"); await refresh(); } catch { setMsg("failed"); } finally { lock.current = false; setBusy(false); }
  }
  function submit(e: FormEvent) {
    e.preventDefault(); const amt = parseAmount(amount);
    if (!amt || !isAccountColumn(col) || (col === "advances" && (!staff || note.trim().length < 2))) { setMsg("failed"); return; }
    void run(async () => {
      const id = crypto.randomUUID(); const bill_path = file ? await uploadBill(biz, id, file) : null;
      const { error } = await supabase.from("shop_account_entries").insert({ id, business_id: biz, entry_date: date, column_key: col, amount: amt, note: note.trim() || null, bill_path, bill_attached: attached || !!bill_path, staff_user_id: col === "advances" ? staff : null, created_by: user });
      if (error) throw error; setAmount(""); setNote(""); setFile(null); setAttached(false); setFromStore(false);
    });
  }
  function voidEntry(table: "entry" | "recovery", id: string) {
    const reason = window.prompt(t(ui.voidAsk)); if (!reason || reason.trim().length < 2) return;
    void run(async () => { const { error } = await supabase.rpc("void_shop_record", { p_table: table, p_id: id, p_reason: reason.trim() }); if (error) throw error; });
  }
  if (q.isPending) return <Loading />; if (q.error) return <LoadFailed onRetry={() => q.refetch()} />;
  const { entries, adv, rec, staffList } = q.data; const totals = columnTotals(entries); const balances = advanceBalances(adv, rec);
  const name = (id: string | null) => staffList.find((s) => s.user_id === id)?.name ?? "—";
  const outstanding = balances.reduce((s, b) => s + b.balance, 0);
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end gap-3">
      <label className="space-y-1"><span className="font-semibold">{t(ui.month)}</span><input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className={field} /></label>
      <button type="button" className={btn2} onClick={() => storeInput.current?.click()}>🧾 {t(ui.storeBill)}</button>
      <input ref={storeInput} type="file" accept={BILL_ACCEPT} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setFromStore(true); formRef.current?.scrollIntoView({ behavior: "smooth" }); } e.target.value = ""; }} />
    </div>

    <form ref={formRef} onSubmit={submit} className="space-y-3 rounded-xl border-2 border-primary/30 p-4">
      <h2 className="text-xl font-bold">{t(ui.add)}</h2>
      {fromStore && file && <p role="status" className="rounded bg-accent/20 p-2 font-semibold">{t(ui.storeHint)} ({file.name})</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1"><span>{t(ui.date)}</span><input type="date" required value={date} max={todayIst()} onChange={(e) => setDate(e.target.value)} className={field} /></label>
        {!only && <label className="space-y-1"><span>{t(ui.column)}</span><select value={col} onChange={(e) => setCol(e.target.value as AccountColumn)} className={field}>{ACCOUNT_COLUMNS.map((c) => <option key={c} value={c}>{t(columnLabel[c])}</option>)}</select></label>}
        <label className="space-y-1"><span>{t(ui.amount)}</span><input inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} className={field} /></label>
        {col === "advances" && <label className="space-y-1"><span>{t(ui.staff)}</span><select required value={staff} onChange={(e) => setStaff(e.target.value)} className={field}><option value="">—</option>{staffList.map((s) => <option key={s.user_id} value={s.user_id}>{s.name}</option>)}</select></label>}
        <label className="space-y-1 sm:col-span-2"><span>{t(col === "advances" ? ui.reason : ui.note)}</span><input maxLength={200} value={note} placeholder={t(columnExample[col])} onChange={(e) => setNote(e.target.value)} className={field} /></label>
      </div>
      {col === "purchases" && !file && !attached && <p className="font-semibold text-accent-foreground">{t(ui.askBill)}</p>}
      <fieldset data-upload-bill className={`space-y-2 rounded-lg p-3 ${col === "purchases" ? "border-2 border-accent bg-accent/10" : "border"}`}><legend className="px-1 text-lg font-bold">🧾 {t(col === "purchases" ? ui.billNeeded : ui.upload)}</legend>
        <div className="flex flex-wrap gap-2">
          <label className={`${btn2} inline-flex cursor-pointer items-center`}>📷 {t(ui.camera)}<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }} /></label>
          <label className={`${btn2} inline-flex cursor-pointer items-center`}>📄 {t(ui.file)}<input type="file" accept={BILL_ACCEPT} className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }} /></label>
        </div>
        {file && <p className="text-sm">✓ {file.name} <button type="button" className="underline" onClick={() => setFile(null)}>×</button></p>}
        <label className="flex items-center gap-2"><input type="checkbox" className="h-6 w-6" checked={attached} onChange={(e) => setAttached(e.target.checked)} />{t(ui.attached)}</label>
      </fieldset>
      <button disabled={busy} className={btn}>{t(ui.save)}</button>
      {msg && <p role="status" className={msg === "saved" ? "font-semibold text-primary" : "font-semibold text-destructive"}>{t(ui[msg])}</p>}
    </form>

    {only ? <p className="rounded-xl bg-secondary p-4 text-xl font-bold">{t(ui.monthTotal)} ({month}): ₹{totals[only]}</p> : <section className="grid gap-3 rounded-xl bg-secondary p-4 sm:grid-cols-2">
      <p className="text-lg font-bold">{t(ui.profit)}: ₹{profit(totals)}</p>
      <p className="text-lg font-bold">{t(ui.outstanding)}: ₹{outstanding}</p>
    </section>}

    <section className={only ? "space-y-3" : "grid gap-3 sm:grid-cols-2"}>{(only ? [only] : ACCOUNT_COLUMNS).map((c) => { const rows = entries.filter((e) => e.column_key === c).sort((a, b) => b.entry_date.localeCompare(a.entry_date)); return <div key={c} className="space-y-2 rounded-xl border-2 p-3">
      <h3 className="flex justify-between font-bold"><span>{t(columnLabel[c])}</span><span>₹{totals[c]}</span></h3>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">{t(columnExample[c])}</p> : <ul className="space-y-1 text-sm">{rows.map((r) => <li key={r.id} className={`flex flex-wrap items-center gap-2 border-t pt-1 ${r.voided_at ? "line-through opacity-60" : ""}`}>
        <span>{r.entry_date.slice(8)}</span><b>₹{Number(r.amount)}</b><span className="min-w-0 flex-1 break-words">{r.note}{c === "advances" && ` · ${name(r.staff_user_id)}`}</span>
        {r.bill_path ? <button type="button" className="underline" onClick={() => void openBill(r.bill_path!).catch(() => setMsg("failed"))}>{t(ui.view)}</button> : r.bill_attached ? <span>🧾</span> : null}
        {r.voided_at ? <span>({t(ui.voided)}: {r.void_reason})</span> : <button type="button" className="text-muted-foreground underline" onClick={() => voidEntry("entry", r.id)}>{t(ui.voidIt)}</button>}
      </li>)}</ul>}
    </div>; })}</section>

    {(!only || only === "advances") && <Advances biz={biz} user={user} staffList={staffList} balances={balances} rec={rec} adv={adv} busy={busy} run={run} voidEntry={voidEntry} />}
  </div>;
}

function Advances({ biz, user, staffList, balances, rec, adv, busy, run, voidEntry }: {
  biz: string; user: string; staffList: { user_id: string; name: string }[]; balances: ReturnType<typeof advanceBalances>;
  rec: { id: string; staff_user_id: string; recovered_on: string; amount: number; method: string; voided_at: string | null; void_reason: string | null }[];
  adv: { id: string; staff_user_id: string | null; entry_date: string; amount: number; note: string | null; created_by: string; voided_at: string | null }[];
  busy: boolean; run: (fn: () => Promise<void>) => Promise<void>; voidEntry: (table: "entry" | "recovery", id: string) => void;
}) {
  const { t } = useLang();
  const [staff, setStaff] = useState(""), [date, setDate] = useState(todayIst()), [amount, setAmount] = useState(""), [method, setMethod] = useState<"salary" | "cash">("salary"), [note, setNote] = useState("");
  const name = (id: string | null) => staffList.find((s) => s.user_id === id)?.name ?? "—";
  return <section className="space-y-3 rounded-xl border-2 p-4"><h2 className="text-xl font-bold">{t(ui.advTitle)}</h2>
    <ul className="space-y-1">{balances.map((b) => <li key={b.staff} className="flex flex-wrap gap-2"><b>{name(b.staff)}</b><span>{t(ui.given)} ₹{b.given}</span><span>{t(ui.recovered)} ₹{b.recovered}</span><b>{t(ui.balance)} ₹{b.balance}</b></li>)}</ul>
    <details><summary className="min-h-11 cursor-pointer font-semibold">{t(ui.given)} / {t(ui.recovered)}</summary><ul className="space-y-1 text-sm">
      {adv.map((a) => <li key={a.id} className={a.voided_at ? "line-through opacity-60" : ""}>{a.entry_date} · {name(a.staff_user_id)} · ₹{Number(a.amount)} · {a.note} · {t(ui.givenBy)} {name(a.created_by)}</li>)}
      {rec.map((r) => <li key={r.id} className={r.voided_at ? "line-through opacity-60" : ""}>{r.recovered_on} · {name(r.staff_user_id)} · −₹{Number(r.amount)} · {t(r.method === "salary" ? ui.salary : ui.cash)} {!r.voided_at && <button type="button" className="underline" onClick={() => voidEntry("recovery", r.id)}>{t(ui.voidIt)}</button>}</li>)}
    </ul></details>
    <form className="grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const amt = parseAmount(amount); if (!amt || !staff) return; void run(async () => {
      const { error } = await supabase.from("shop_advance_recoveries").insert({ business_id: biz, staff_user_id: staff, recovered_on: date, amount: amt, method, note: note.trim() || null, created_by: user }); if (error) throw error; setAmount(""); setNote("");
    }); }}>
      <h3 className="font-bold sm:col-span-2">{t(ui.recover)}</h3>
      <select required value={staff} onChange={(e) => setStaff(e.target.value)} className={field} aria-label={t(ui.staff)}><option value="">{t(ui.staff)}</option>{staffList.map((s) => <option key={s.user_id} value={s.user_id}>{s.name}</option>)}</select>
      <input type="date" value={date} max={todayIst()} onChange={(e) => setDate(e.target.value)} className={field} aria-label={t(ui.date)} />
      <input inputMode="decimal" required placeholder={t(ui.amount)} value={amount} onChange={(e) => setAmount(e.target.value)} className={field} />
      <select value={method} onChange={(e) => setMethod(e.target.value as "salary" | "cash")} className={field}><option value="salary">{t(ui.salary)}</option><option value="cash">{t(ui.cash)}</option></select>
      <input maxLength={200} placeholder={t(ui.note)} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} sm:col-span-2`} />
      <button disabled={busy} className={btn}>{t(ui.save)}</button>
    </form>
  </section>;
}
