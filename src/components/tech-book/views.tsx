// Tech Book: counter shortage, expiry actions, non-moving value and the manual (fallback) sales list.
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import {
  BATCH_ACTIONS, BATCH_ACTION_NAME, MAX_ROWS, UI, clean, fromIstLocalInput, idleRows, idleTotal, istDay, istLocalInput, nearExpiry,
  qtyFrom, rupees, validDay, type Book, type Sale, type Shortage,
} from "@/lib/tech-book";
import { C, card, cardStyle, chip, chipStyle, field, fieldStyle, mainBtn, mainBtnStyle, soft, type Update } from "./store";
import { DemoMark } from "./docs";

const Empty = () => { const { t } = useLang(); return <p className="py-6 text-center" style={{ color: soft }}>{t(UI.none)}</p>; };
const Note = ({ children, tone = soft }: { children: React.ReactNode; tone?: string }) => <p className="text-sm" style={{ color: tone }}>{children}</p>;
const removeBtn = "min-h-11 shrink-0 px-2 text-sm font-semibold";

export function ShortageView({ book, update }: { book: Book; update: Update }) {
  const { t } = useLang();
  const [v, setV] = useState(() => ({ item: "", qty: "", at: istLocalInput(new Date()), note: "" }));
  const [bad, setBad] = useState(false);
  const add = () => {
    const item = clean(v.item), qty = qtyFrom(v.qty), at = fromIstLocalInput(v.at);
    if (!item || qty === null || !at) { setBad(true); return; }
    const row: Shortage = { id: crypto.randomUUID(), item, qty, at, note: clean(v.note, 160) };
    if (update((b) => ({ ...b, shortages: [row, ...b.shortages].slice(0, MAX_ROWS) }))) { setV({ item: "", qty: "", at: istLocalInput(new Date()), note: "" }); setBad(false); }
  };
  return (
    <section className="space-y-3">
      <Note>{t(UI.notMinMax)}</Note>
      <div className={`${card} grid grid-cols-2 gap-2`} style={cardStyle}>
        <input className={`${field} col-span-2`} style={fieldStyle} value={v.item} onChange={(e) => setV({ ...v, item: e.target.value })} placeholder={t(UI.item)} aria-label={t(UI.item)} />
        <input className={field} style={fieldStyle} inputMode="numeric" value={v.qty} onChange={(e) => setV({ ...v, qty: e.target.value })} placeholder={t(UI.qty)} aria-label={t(UI.qty)} />
        <input className={field} style={fieldStyle} type="datetime-local" value={v.at} onChange={(e) => setV({ ...v, at: e.target.value })} aria-label={t(UI.when)} />
        <input className={`${field} col-span-2`} style={fieldStyle} value={v.note} maxLength={160} onChange={(e) => setV({ ...v, note: e.target.value })} placeholder={t(UI.custNote)} aria-label={t(UI.custNote)} />
        {bad && <p role="alert" className="col-span-2 text-sm font-semibold" style={{ color: C.coral }}>{t(UI.need)}</p>}
        <button type="button" className={`${mainBtn} col-span-2`} style={mainBtnStyle} onClick={add}>{t(UI.add)}</button>
      </div>
      {book.shortages.length === 0 && <Empty />}
      {book.shortages.map((s) => (
        <div key={s.id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2`} style={cardStyle} data-testid="tb-shortage">
          <div className="min-w-0">
            <p className="font-bold break-words">{s.item} × {s.qty} {s.demo && <DemoMark />}</p>
            <Note>{istLocalInput(new Date(s.at)).replace("T", " ")}{s.note ? ` · ${s.note}` : ""}</Note>
          </div>
          <button type="button" className={removeBtn} style={{ color: C.coral }} onClick={() => update((b) => ({ ...b, shortages: b.shortages.filter((x) => x.id !== s.id) }))}>{t(UI.remove)}</button>
        </div>
      ))}
    </section>
  );
}

export function ExpiryView({ book, update }: { book: Book; update: Update }) {
  const { t } = useLang();
  const rows = nearExpiry(book, istDay(new Date()));
  return (
    <section className="space-y-3">
      <Note>{t(UI.fromPurchases)}</Note>
      {rows.length === 0 && <Empty />}
      {rows.map((r) => (
        <div key={r.line.id} className={`${card} space-y-2`} style={cardStyle} data-testid="tb-expiry">
          <p className="font-bold break-words">{r.line.item} {r.demo && <DemoMark />}</p>
          <Note>{[r.line.batch && `${t(UI.batch)} ${r.line.batch}`, `${t(UI.expiry)} ${r.line.expiry}`, `${t(UI.qty)} ${r.line.qty}`].filter(Boolean).join(" · ")}</Note>
          <p className="text-sm font-bold" style={{ color: r.daysLeft < 0 ? C.coral : r.daysLeft <= 30 ? C.coral : C.aqua }}>
            {r.daysLeft < 0 ? t(UI.expired) : `${r.daysLeft} ${t(UI.daysLeft)}`}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {BATCH_ACTIONS.map((a) => (
              <button key={a} type="button" aria-pressed={r.mark === a} className={chip} style={chipStyle(r.mark === a)}
                onClick={() => update((b) => { const marks = { ...b.marks }; if (marks[r.line.id] === a) delete marks[r.line.id]; else marks[r.line.id] = a; return { ...b, marks }; })}>
                {t(BATCH_ACTION_NAME[a])}
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export function IdleView({ book }: { book: Book }) {
  const { t } = useLang();
  const rows = idleRows(book, istDay(new Date()));
  const total = idleTotal(rows);
  return (
    <section className="space-y-3">
      <Note>{t(UI.idleRule)}</Note>
      {rows.length > 0 && (
        <div className={card} style={{ ...cardStyle, borderColor: C.acc }}>
          <p className="text-2xl font-bold" style={{ color: C.acc }}>{rupees(total.paise)}</p>
          {total.noRate > 0 && <Note>{total.noRate} · {t(UI.noRate)}</Note>}
        </div>
      )}
      {rows.length === 0 && <Empty />}
      {rows.map((r) => (
        <div key={r.line.id} className={`${card} space-y-1`} style={cardStyle} data-testid="tb-idle">
          <p className="font-bold break-words">{r.line.item} {r.demo && <DemoMark />}</p>
          <Note>{r.line.batch ? `${t(UI.batch)} ${r.line.batch} · ` : ""}{r.days} {t(UI.daysNoSale)}</Note>
          <p className="text-sm">{t(UI.bought)} {r.bought} − {t(UI.sold)} {r.sold} = <b>{r.left}</b></p>
          <p className="text-sm">{r.valuePaise === null ? t(UI.noRate) : <>{r.left} × {rupees(r.line.ratePaise ?? 0)} = <b>{rupees(r.valuePaise)}</b></>}</p>
          <p className="text-sm font-bold" style={{ color: r.suggest === "return" ? C.coral : C.aqua }}>→ {t(r.suggest === "return" ? UI.sugReturn : UI.sugReview)}</p>
        </div>
      ))}
    </section>
  );
}

export function SalesView({ book, update }: { book: Book; update: Update }) {
  const { t } = useLang();
  const blank = () => ({ item: "", qty: "", batch: "", day: istDay(new Date()), customer: "", credit: false });
  const [v, setV] = useState(blank);
  const [bad, setBad] = useState(false);
  const add = () => {
    const item = clean(v.item), qty = qtyFrom(v.qty);
    if (!item || qty === null || !validDay(v.day)) { setBad(true); return; }
    const row: Sale = { id: crypto.randomUUID(), item, qty, batch: clean(v.batch, 30), day: v.day, customer: clean(v.customer, 60), credit: v.credit };
    if (update((b) => ({ ...b, sales: [row, ...b.sales].slice(0, MAX_ROWS) }))) { setV(blank()); setBad(false); }
  };
  return (
    <section className="space-y-3">
      <div className="rounded-2xl border p-3" style={{ borderColor: C.coral }}>
        <p className="font-bold" style={{ color: C.coral }}>{t(UI.manual)}</p>
        <Note tone={C.ink}>{t(UI.notBilling)}</Note>
      </div>
      <div className={`${card} grid grid-cols-2 gap-2`} style={cardStyle}>
        <input className={`${field} col-span-2`} style={fieldStyle} value={v.item} onChange={(e) => setV({ ...v, item: e.target.value })} placeholder={t(UI.item)} aria-label={t(UI.item)} />
        <input className={field} style={fieldStyle} inputMode="numeric" value={v.qty} onChange={(e) => setV({ ...v, qty: e.target.value })} placeholder={t(UI.qty)} aria-label={t(UI.qty)} />
        <input className={field} style={fieldStyle} value={v.batch} onChange={(e) => setV({ ...v, batch: e.target.value })} placeholder={t(UI.batch)} aria-label={t(UI.batch)} />
        <input className={field} style={fieldStyle} type="date" value={v.day} onChange={(e) => setV({ ...v, day: e.target.value })} aria-label={t(UI.saleDay)} />
        <input className={field} style={fieldStyle} value={v.customer} maxLength={60} onChange={(e) => setV({ ...v, customer: e.target.value })} placeholder={t(UI.customer)} aria-label={t(UI.customer)} />
        <label className="col-span-2 flex min-h-11 items-center gap-3 text-base">
          <input type="checkbox" className="h-6 w-6 shrink-0" checked={v.credit} onChange={(e) => setV({ ...v, credit: e.target.checked })} /> {t(UI.credit)}
        </label>
        {bad && <p role="alert" className="col-span-2 text-sm font-semibold" style={{ color: C.coral }}>{t(UI.need)}</p>}
        <button type="button" className={`${mainBtn} col-span-2`} style={mainBtnStyle} onClick={add}>{t(UI.add)}</button>
      </div>
      {book.sales.length === 0 && <Empty />}
      {book.sales.map((s) => (
        <div key={s.id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2`} style={cardStyle} data-testid="tb-sale">
          <div className="min-w-0">
            <p className="font-bold break-words">{s.item} × {s.qty} {s.demo && <DemoMark />}</p>
            <Note>{[s.day, s.batch && `${t(UI.batch)} ${s.batch}`, s.customer, s.credit && t(UI.credit)].filter(Boolean).join(" · ")}</Note>
          </div>
          <button type="button" className={removeBtn} style={{ color: C.coral }} onClick={() => update((b) => ({ ...b, sales: b.sales.filter((x) => x.id !== s.id) }))}>{t(UI.remove)}</button>
        </div>
      ))}
    </section>
  );
}
