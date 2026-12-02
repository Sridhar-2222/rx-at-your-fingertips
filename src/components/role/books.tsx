// Phone-only notebooks for the role screens (lib/phone-books.ts): own earnings, trips finished on this phone,
// staff, attendance and salary. Everything stays in this phone's storage, with a delete button on each screen.
import { useEffect, useState } from "react";
import {
  BOOK_KEYS, addTrip, indiaDay, monthPay, newId, paidInMonth, readBook, rupees, totals, wipeBook, writeBook,
  type Attendance, type Money, type Salary, type Staff, type Trip,
} from "@/lib/phone-books";

const field = "min-h-14 w-full rounded-2xl border-2 border-black/10 bg-white px-4 text-lg";
const PHONE_ONLY = "ఈ ఫోన్‌లో మాత్రమే ఉంటుంది, ఎవరికీ పంపబడదు · Kept only on this phone";

function useBook<T>(key: string, empty: T): [T, (v: T) => void, string | null] {
  const [v, setV] = useState<T>(empty);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setV(readBook(key, empty)); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return [v, (n: T) => { setV(n); setErr(writeBook(key, n) ? null : "దాచలేకపోయాము · Could not save"); }, err];
}

export function EarningsBook({ who, accent, accentText }: { who: "driver" | "seeker"; accent: string; accentText: string }) {
  const key = BOOK_KEYS.earnings(who);
  const [items, save, err] = useBook<Money[]>(key, []);
  const [amt, setAmt] = useState(""); const [note, setNote] = useState(""); const [msg, setMsg] = useState<string | null>(null);
  const t = totals(items);
  const add = () => {
    const a = rupees(amt); if (!a) { setMsg("సరైన మొత్తం ఇవ్వండి · Enter an amount"); return; }
    save([{ id: newId(), day: indiaDay(), amount: a, note: note.trim().slice(0, 40) }, ...items].slice(0, 1000));
    setAmt(""); setNote(""); setMsg(`₹${a} చేర్చాం · Added`);
  };
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        {([["ఈ రోజు", "Today", t.today], ["7 రోజులు", "7 days", t.week], ["ఈ నెల", "Month", t.month]] as const).map(([te, en, n]) => (
          <div key={en} className="rounded-2xl bg-white p-3"><p className="text-2xl font-bold">₹{n.toLocaleString("en-IN")}</p><p className="text-sm">{te} · {en}</p></div>
        ))}
      </div>
      <section className="space-y-2 rounded-3xl bg-white p-4">
        <label className="block text-lg font-bold" htmlFor="amt">ఎంత వచ్చింది? · How much did you earn?</label>
        <input id="amt" inputMode="decimal" className={field} placeholder="₹ 300" value={amt} onChange={(e) => setAmt(e.target.value)} />
        <input className={field} placeholder="ఏ పని / ఎక్కడ (ఐచ్ఛికం) · note" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
        <button type="button" onClick={add} className="min-h-14 w-full rounded-2xl text-xl font-bold" style={{ background: accent, color: accentText }}>చేర్చు · Add</button>
        {(msg || err) && <p role="status" className="font-semibold">{err ?? msg}</p>}
      </section>
      {items.length > 0 && (
        <ul className="space-y-2">
          {items.slice(0, 30).map((x) => (
            <li key={x.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
              <span><b>₹{x.amount.toLocaleString("en-IN")}</b> <span className="text-sm opacity-70">{x.day}{x.note ? ` · ${x.note}` : ""}</span></span>
              <button type="button" className="min-h-11 px-2 text-sm underline" onClick={() => save(items.filter((y) => y.id !== x.id))}>తొలగించు</button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm opacity-70">{PHONE_ONLY}</p>
      {items.length > 0 && <button type="button" className="min-h-11 text-sm underline" onClick={() => { wipeBook(key); save([]); }}>అన్నీ తొలగించు · Delete all</button>}
    </div>
  );
}

/** Called by the driver screen when a ride is finished on this phone. */
export function logTrip(place: string) { writeBook(BOOK_KEYS.trips, addTrip(readBook<Trip[]>(BOOK_KEYS.trips, []), place)); }

export function TripsLog() {
  const [trips, save] = useBook<Trip[]>(BOOK_KEYS.trips, []);
  const today = indiaDay();
  const n = trips.filter((t) => indiaDay(Date.parse(t.at)) === today).length;
  return (
    <div className="space-y-3">
      <div className="rounded-3xl bg-white p-4 text-center"><p className="text-4xl font-bold">{n}</p><p>ఈ రోజు ట్రిప్పులు · Trips today</p></div>
      {trips.length === 0 && <p className="rounded-2xl bg-white p-4 text-lg">ఇంకా ట్రిప్పులు లేవు. ఈ స్క్రీన్‌లో "పూర్తయింది" నొక్కిన ప్రతి రైడ్ ఇక్కడ కనిపిస్తుంది. · Rides you finish on this screen appear here.</p>}
      <ul className="space-y-2">
        {trips.slice(0, 50).map((t) => (
          <li key={t.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
            <b className="text-lg">{t.place}</b>
            <span className="text-sm opacity-70">{new Date(t.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm opacity-70">{PHONE_ONLY} · WhatsApp చాట్‌లో పూర్తి చేసిన రైడ్లు ఇక్కడ రావు · Rides finished in the chat are not listed.</p>
      {trips.length > 0 && <button type="button" className="min-h-11 text-sm underline" onClick={() => save([])}>అన్నీ తొలగించు · Delete all</button>}
    </div>
  );
}

// ---------- employer: staff, attendance, salary ----------
export function StaffBook({ accent, accentText }: { accent: string; accentText: string }) {
  const [staff, save, err] = useBook<Staff[]>(BOOK_KEYS.staff, []);
  const [name, setName] = useState(""); const [work, setWork] = useState(""); const [daily, setDaily] = useState(""); const [msg, setMsg] = useState<string | null>(null);
  const add = () => {
    const d = rupees(daily);
    if (!name.trim() || !d) { setMsg("పేరు, రోజు కూలీ ఇవ్వండి · Name and daily wage needed"); return; }
    if (staff.length >= 100) { setMsg("గరిష్టం 100 · Max 100"); return; }
    save([...staff, { id: newId(), name: name.trim().slice(0, 30), work: work.trim().slice(0, 30), daily: d }]);
    setName(""); setWork(""); setDaily(""); setMsg("చేర్చాం · Added");
  };
  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-3xl bg-white p-4">
        <p className="text-lg font-bold">కొత్త సిబ్బంది · Add staff</p>
        <input className={field} placeholder="పేరు · Name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" />
        <input className={field} placeholder="పని · Work (e.g. helper)" value={work} onChange={(e) => setWork(e.target.value)} aria-label="Work" />
        <input className={field} inputMode="decimal" placeholder="రోజు కూలీ ₹ · Daily wage" value={daily} onChange={(e) => setDaily(e.target.value)} aria-label="Daily wage" />
        <button type="button" onClick={add} className="min-h-14 w-full rounded-2xl text-xl font-bold" style={{ background: accent, color: accentText }}>చేర్చు · Add</button>
        {(msg || err) && <p role="status" className="font-semibold">{err ?? msg}</p>}
      </section>
      <ul className="space-y-2">
        {staff.map((s) => (
          <li key={s.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
            <span><b className="text-lg">{s.name}</b> <span className="text-sm opacity-70">{s.work} · ₹{s.daily}/రోజు</span></span>
            <button type="button" className="min-h-11 px-2 text-sm underline" onClick={() => save(staff.filter((x) => x.id !== s.id))}>తొలగించు</button>
          </li>
        ))}
      </ul>
      <p className="text-sm opacity-70">{PHONE_ONLY}</p>
    </div>
  );
}

export function AttendanceBook() {
  const [staff] = useBook<Staff[]>(BOOK_KEYS.staff, []);
  const [att, save] = useBook<Attendance>(BOOK_KEYS.attendance, {});
  const [day, setDay] = useState(indiaDay());
  const marks = att[day] ?? {};
  const mark = (id: string, m: "P" | "A" | "H") => save({ ...att, [day]: { ...marks, [id]: m } });
  const present = staff.filter((s) => marks[s.id] === "P").length;
  if (!staff.length) return <p className="rounded-2xl bg-white p-4 text-lg">ముందు "నా సిబ్బంది"లో పేర్లు చేర్చండి · Add staff first (My staff).</p>;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <input type="date" value={day} max={indiaDay()} onChange={(e) => e.target.value && setDay(e.target.value)} className={field} aria-label="Day" />
        <span className="whitespace-nowrap rounded-2xl bg-white px-3 py-4 font-bold">{present}/{staff.length}</span>
      </div>
      {staff.map((s) => (
        <div key={s.id} className="rounded-2xl bg-white p-3">
          <p className="text-lg font-bold">{s.name}</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {([["P", "వచ్చారు", "Present", "#22a06b"], ["H", "సగం రోజు", "Half day", "#d4a017"], ["A", "రాలేదు", "Absent", "#e2554b"]] as const).map(([m, te, en, c]) => (
              <button key={m} type="button" aria-pressed={marks[s.id] === m} onClick={() => mark(s.id, m)}
                className="min-h-14 rounded-xl border-2 text-sm font-bold leading-tight" style={{ borderColor: c, background: marks[s.id] === m ? c : "#fff", color: marks[s.id] === m ? "#fff" : c }}>{te}<br />{en}</button>
            ))}
          </div>
        </div>
      ))}
      <p className="text-sm opacity-70">{PHONE_ONLY}</p>
    </div>
  );
}

export function SalaryBook({ accent, accentText }: { accent: string; accentText: string }) {
  const [staff] = useBook<Staff[]>(BOOK_KEYS.staff, []);
  const [att] = useBook<Attendance>(BOOK_KEYS.attendance, {});
  const [pay, save] = useBook<Salary[]>(BOOK_KEYS.salary, []);
  const [amt, setAmt] = useState<Record<string, string>>({});
  const month = indiaDay().slice(0, 7);
  if (!staff.length) return <p className="rounded-2xl bg-white p-4 text-lg">ముందు "నా సిబ్బంది"లో పేర్లు చేర్చండి · Add staff first (My staff).</p>;
  return (
    <div className="space-y-3">
      <p className="font-bold">ఈ నెల · {month}</p>
      {staff.map((s) => {
        const { days, due } = monthPay(att, s, month); const paid = paidInMonth(pay, s.id, month);
        return (
          <div key={s.id} className="space-y-2 rounded-2xl bg-white p-3">
            <p className="text-lg font-bold">{s.name}</p>
            <p className="text-sm">{days} రోజులు · days × ₹{s.daily} = <b>₹{due.toLocaleString("en-IN")}</b> · ఇచ్చినది paid <b>₹{paid.toLocaleString("en-IN")}</b> · బాకీ due <b>₹{Math.max(0, due - paid).toLocaleString("en-IN")}</b></p>
            <div className="flex gap-2">
              <input inputMode="decimal" className={field} placeholder="ఇచ్చిన మొత్తం ₹ · Paid" value={amt[s.id] ?? ""} onChange={(e) => setAmt({ ...amt, [s.id]: e.target.value })} aria-label={`Paid to ${s.name}`} />
              <button type="button" className="min-h-14 rounded-2xl px-4 font-bold" style={{ background: accent, color: accentText }}
                onClick={() => { const a = rupees(amt[s.id] ?? ""); if (!a) return; save([{ id: newId(), staffId: s.id, day: indiaDay(), amount: a, note: "" }, ...pay].slice(0, 2000)); setAmt({ ...amt, [s.id]: "" }); }}>రాయి</button>
            </div>
          </div>
        );
      })}
      <p className="text-sm opacity-70">{PHONE_ONLY}</p>
    </div>
  );
}
