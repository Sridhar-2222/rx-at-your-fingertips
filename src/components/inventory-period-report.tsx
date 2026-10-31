import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLang } from '@/lib/i18n';
import { Loading, LoadFailed } from '@/components/net-status';
import { Button } from '@/components/ui/button';
import { indiaToday, periodBounds, periodUi as u, readReportPages, rupees, summarizePeriod, validPeriod, type Period, type PeriodBill, type PeriodEntry, type PeriodMove } from '@/lib/inventory-period';

const month = (): Period => { const to = indiaToday(); return { from: `${to.slice(0, 7)}-01`, to }; };
const input = 'min-h-12 w-full rounded-lg border-2 border-input bg-background px-3';

export function InventoryPeriodReport({ businessId }: { businessId: string }) {
  const { t } = useLang();
  const [dates, setDates] = useState<Period>(month);
  const [applied, setApplied] = useState<Period | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [itemPage, setItemPage] = useState(0);
  const [billPage, setBillPage] = useState(0);
  const report = useQuery({
    queryKey: ['inventory-period', businessId, applied?.from, applied?.to],
    enabled: applied != null,
    retry: false,
    queryFn: async ({ signal }) => {
      if (!applied) throw new Error('invalid_period');
      const { start, end } = periodBounds(applied);
      const [entries, moves, bills] = await Promise.all([
        readReportPages<PeriodEntry>((from, to) => supabase.from('shop_stock_entries')
          .select('id,product_name,pack,batch,bin,expiry_date,quantity,mrp', { count: 'exact' })
          .eq('business_id', businessId).order('id').range(from, to).abortSignal(signal)),
        readReportPages<PeriodMove>((from, to) => supabase.from('stock_movements')
          .select('id,entry_id,kind,qty,rate,moved_on', { count: 'exact' })
          .eq('business_id', businessId).gte('moved_on', applied.from).lte('moved_on', applied.to)
          .order('id').range(from, to).abortSignal(signal)),
        readReportPages<PeriodBill>((from, to) => supabase.from('bills')
          .select('id,bill_number,grand_total,issued_at', { count: 'exact' })
          .eq('chemist_id', businessId).gte('issued_at', start).lt('issued_at', end)
          .order('id').range(from, to).abortSignal(signal)),
      ]);
      return summarizePeriod(entries, moves, bills, applied);
    },
  });
  function change(next: Period) { setDates(next); setApplied(null); setInvalid(false); setItemPage(0); setBillPage(0); }
  function run(event: FormEvent) {
    event.preventDefault();
    if (!validPeriod(dates)) { setInvalid(true); return; }
    setInvalid(false);
    setItemPage(0); setBillPage(0);
    if (applied?.from === dates.from && applied.to === dates.to) void report.refetch();
    else setApplied({ ...dates });
  }
  const data = report.data;
  const cards = data ? [
    [u.bills, String(data.bills.length)], [u.billTotal, rupees(data.billPaise)],
    [u.purchaseValue, rupees(data.purchasePaise)], [u.saleValue, rupees(data.salePaise)],
    [u.movedItems, String(data.movedItems)], [u.missing, String(data.missingRates)],
  ] as const : [];
  return <section className="space-y-4">
    <h2 className="text-xl font-bold text-primary">{t(u.title)}</h2>
    <form onSubmit={run} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="min-w-0 font-semibold">{t(u.from)}<input type="date" required className={input} value={dates.from} onChange={event => change({ ...dates, from: event.target.value })}/></label>
        <label className="min-w-0 font-semibold">{t(u.to)}<input type="date" required className={input} value={dates.to} onChange={event => change({ ...dates, to: event.target.value })}/></label>
      </div>
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={report.isFetching}>{t(u.run)}</Button><Button type="button" variant="outline" onClick={() => change(month())}>{t(u.month)}</Button></div>
      {invalid && <p role="alert" className="text-destructive">{t(u.invalid)}</p>}
    </form>
    {applied && <p className="font-semibold">{applied.from} → {applied.to} · IST</p>}
    {applied && report.isFetching && <Loading/>}
    {applied && report.isError && <LoadFailed message={u.failed} onRetry={() => report.refetch()}/>}
    {applied && data && !report.isError && !report.isFetching && <>
      <dl className="grid grid-cols-2 gap-3">{cards.map(([label, value]) => <div key={label.en} className="rounded-xl border-2 p-3"><dt className="text-sm">{t(label)}</dt><dd className="break-words text-xl font-bold">{value}</dd></div>)}</dl>
      <p className="rounded-lg bg-secondary p-3 text-sm">{t(u.source)}</p>
      <p className="text-sm">{t(u.current)}</p>
      <div className="rounded-lg border p-3"><p className="font-semibold">{t(u.noSale)} {data.noRecordedSale}</p><p className="text-sm">{t(u.caution)}</p><Link to="/stock-review" className="inline-flex min-h-11 items-center font-semibold text-primary underline">{t({ en: 'Open stock insights', te: 'స్టాక్ సూచనలు చూడండి' })}</Link></div>
      {data.unlinkedMoves > 0 && <p role="status">{t(u.unlinked)} {data.unlinkedMoves}</p>}
      {!data.items.length && !data.bills.length && !data.unlinkedMoves && <p>{t(u.empty)}</p>}
      {data.items.length > 0 && <details open className="space-y-2"><summary className="min-h-11 cursor-pointer font-bold">{t(u.items)} ({data.items.length})</summary>
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr>{[u.item, u.stock, u.purchased, u.sold, u.purchaseValue, u.saleValue].map(label => <th scope="col" key={label.en} className="border-b p-2">{t(label)}</th>)}</tr></thead>
          <tbody>{data.items.slice(itemPage * 50, (itemPage + 1) * 50).map(item => <tr key={item.entry.id}><th scope="row" className="border-b p-2 font-normal"><b>{item.entry.product_name}</b><span className="block">{item.entry.pack ?? '—'} · {item.entry.batch ?? '—'} · {item.entry.bin ?? '—'}</span></th><td className="border-b p-2">{item.entry.quantity}</td><td className="border-b p-2">{item.purchased}</td><td className="border-b p-2">{item.sold}</td><td className="border-b p-2">{rupees(item.purchasePaise)}{item.missingRates ? '*' : ''}</td><td className="border-b p-2">{rupees(item.salePaise)}{item.missingRates ? '*' : ''}</td></tr>)}</tbody></table></div>
        {data.items.length > 50 && <div className="flex items-center gap-2"><Button variant="outline" disabled={itemPage === 0} onClick={() => setItemPage(page => page - 1)}>{t(u.previous)}</Button><span>{t(u.page)} {itemPage + 1} / {Math.ceil(data.items.length / 50)}</span><Button variant="outline" disabled={(itemPage + 1) * 50 >= data.items.length} onClick={() => setItemPage(page => page + 1)}>{t(u.next)}</Button></div>}
        {data.missingRates > 0 && <p className="text-sm">* {t(u.missing)}: {data.missingRates}</p>}
      </details>}
      <details><summary className="min-h-11 cursor-pointer font-bold">{t(u.bills)} ({data.bills.length})</summary>
        {data.bills.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{[u.number, u.date, u.total].map(label => <th scope="col" key={label.en} className="border-b p-2">{t(label)}</th>)}</tr></thead><tbody>{data.bills.slice(billPage * 50, (billPage + 1) * 50).map(bill => <tr key={bill.id}><th scope="row" className="border-b p-2 font-normal">{bill.bill_number}</th><td className="border-b p-2">{indiaToday(new Date(bill.issued_at))}</td><td className="border-b p-2">{rupees(Math.round(bill.grand_total * 100))}</td></tr>)}</tbody></table></div> : <p>{t(u.none)}</p>}
        {data.bills.length > 50 && <div className="flex items-center gap-2"><Button variant="outline" disabled={billPage === 0} onClick={() => setBillPage(page => page - 1)}>{t(u.previous)}</Button><span>{t(u.page)} {billPage + 1} / {Math.ceil(data.bills.length / 50)}</span><Button variant="outline" disabled={(billPage + 1) * 50 >= data.bills.length} onClick={() => setBillPage(page => page + 1)}>{t(u.next)}</Button></div>}
      </details>
    </>}
  </section>;
}
