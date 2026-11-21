// My appointments and tests (owner, 19 Nov 2026, Patient Fingertip step 4). Rules: lib/appointments.ts.
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Volume2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { apDb, useAppointments } from "@/components/appointments-panel";
import { useLang } from "@/lib/i18n";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { parseAppointment } from "@/lib/appointment-say";
import {
  addDays, apUi as u, formProblem, ics, istDay, KIND_NAME, KINDS, readBack, spokenDay, timeText, toConfirm, toInstant, upcoming,
  type Appt, type Form,
} from "@/lib/appointments";

export const Route = createFileRoute("/_authenticated/appointments")({
  head: () => ({ meta: [{ title: "My appointments and tests" }, { name: "robots", content: "noindex" }] }),
  component: AppointmentsPage,
});

const big = "min-h-14 rounded-xl px-4 text-lg font-bold";
const input = "mt-1 min-h-12 w-full rounded-lg border-2 border-input bg-background px-3";
const sayUi = {
  speak: { en: "🎤 Tap and say: Dr Rao tomorrow 10 am", te: "🎤 నొక్కి చెప్పండి: రేపు ఉదయం 10కి డాక్టర్ రావు" },
  example: { en: "Blood test Monday 8:30 at Vijaya lab", te: "సోమవారం ఉదయం 8:30 రక్త పరీక్ష విజయ ల్యాబ్‌లో" },
};
const blank = (): Form => ({ kind: "doctor", title: "", place: "", date: addDays(istDay(Date.now()), 1), time: "10:00", purpose: "", prepare: "" });

function addToCalendar(a: Appt) {
  const file = new File([ics(a)], "appointment.ics", { type: "text/calendar" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a"); link.href = url; link.download = "appointment.ics"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function AppointmentsPage() {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const qc = useQueryClient();
  const q = useAppointments();
  const [f, setF] = useState<Form>(blank());
  const [open, setOpen] = useState(false);
  const [review, setReview] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [savedAppt, setSavedAppt] = useState<Appt | null>(null);
  const today = istDay(Date.now());
  const set = (patch: Partial<Form>) => { setF({ ...f, ...patch }); setReview(false); setMsg(null); };

  const save = useMutation({
    mutationFn: async () => {
      const { data, error } = await apDb().from("patient_appointments").insert({
        kind: f.kind, title: f.title.trim(), place: f.place.trim() || null, starts_at: toInstant(f.date, f.time),
        purpose: f.purpose.trim() || null, prepare: f.prepare.trim() || null,
      }).select("id, kind, title, place, starts_at, purpose, prepare, status").single();
      if (error) throw error;
      return data as Appt;
    },
    onSuccess: (a) => { setF(blank()); setReview(false); setOpen(false); setSaid(""); setSavedAppt(a); setMsg(t(u.saved)); speakNow(t(u.saved), l); void qc.invalidateQueries({ queryKey: ["appointments"] }); },
    onError: () => setMsg(t(u.failed)),
  });
  const mark = useMutation({
    mutationFn: async (v: { id: string; status: "done" | "cancelled" }) => { const { error } = await apDb().from("patient_appointments").update({ status: v.status }).eq("id", v.id); if (error) throw error; },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["appointments"] }),
  });

  // One sentence → filled form → straight to the read-back when name and day are there (owner, 21 Nov 2026).
  function fromSaid(text: string) {
    const got = parseAppointment(text, today);
    const next: Form = { ...blank(), ...got, title: got.title ?? (got.kind ? t(KIND_NAME[got.kind]) : "") };
    setF(next); setOpen(true); setMsg(null); setSavedAppt(null);
    if (next.title && got.date && !formProblem(next)) { setReview(true); speakNow(readBack(next, l), l); }
    else { setReview(false); const m = t(!next.title ? u.needTitle : u.needDate); setMsg(m); speakNow(m, l); }
  }
  const v = useListen(l, (s) => { if (s) { setSaid(s); fromSaid(s); } });

  function check() {
    const p = formProblem(f);
    if (p) { const m = t(p === "title" ? u.needTitle : p === "date" ? u.needDate : u.badRange); setMsg(m); speakNow(m, l); return; }
    setReview(true); speakNow(readBack(f, l), l);
  }

  const list = q.data ? upcoming(q.data) : [];
  const past = q.data ? toConfirm(q.data) : [];
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <section className="space-y-2 rounded-2xl border-2 border-primary bg-card p-3">
          <button type="button" onClick={v.listen} className={`${big} w-full ${v.listening ? "bg-primary/70" : "bg-primary"} text-primary-foreground`}>{t(sayUi.speak)}</button>
          <OnlineAsk v={v} />
          <div className="flex gap-2">
            <input value={said} onChange={(e) => setSaid(e.target.value)} placeholder={t(sayUi.example)} aria-label={t(sayUi.speak)} className={`${input} mt-0 min-w-0 flex-1`} />
            <button type="button" disabled={!said.trim()} onClick={() => fromSaid(said)} className="min-h-12 rounded-lg border-2 border-primary px-3 font-bold text-primary disabled:opacity-40">{t(u.check)}</button>
          </div>
        </section>
        {savedAppt && (
          <button type="button" onClick={() => addToCalendar(savedAppt)} className={`${big} flex w-full items-center justify-center gap-2 border-2 border-primary text-primary`}><CalendarPlus aria-hidden className="h-6 w-6" />{t(u.calendar)}</button>
        )}
        {!open ? (
          <button type="button" onClick={() => { setOpen(true); setSavedAppt(null); speakNow(t(u.what), l); }} className="min-h-12 w-full rounded-xl border-2 font-semibold">＋ {t(u.add)}</button>
        ) : (
          <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
            <p className="text-xl font-semibold">{t(u.what)}</p>
            <div className="grid grid-cols-3 gap-2">
              {KINDS.map((k) => <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => set({ kind: k })} className={`min-h-12 rounded-lg border-2 px-1 font-semibold ${f.kind === k ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>{t(KIND_NAME[k])}</button>)}
            </div>
            <label className="block font-semibold">{t(u.name)}<input value={f.title} maxLength={120} onChange={(e) => set({ title: e.target.value })} className={input} /></label>
            <p className="font-semibold">{t(u.date)}</p>
            <div className="grid grid-cols-2 gap-2">
              {[["today", today], ["tomorrow", addDays(today, 1)]].map(([k, d]) => <button key={k} type="button" aria-pressed={f.date === d} onClick={() => set({ date: d! })} className={`min-h-12 rounded-lg border-2 font-semibold ${f.date === d ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>{t(k === "today" ? u.today : u.tomorrow)}</button>)}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-semibold">{t(u.date)}<input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} className={input} /></label>
              <label className="block text-sm font-semibold">{t(u.time)}<input type="time" value={f.time} onChange={(e) => set({ time: e.target.value })} className={input} /></label>
            </div>
            <label className="block font-semibold">{t(u.place)}<input value={f.place} maxLength={160} onChange={(e) => set({ place: e.target.value })} className={input} /></label>
            <label className="block font-semibold">{t(u.purpose)}<input value={f.purpose} maxLength={300} onChange={(e) => set({ purpose: e.target.value })} className={input} /></label>
            <label className="block font-semibold">{t(u.prepare)}<input value={f.prepare} maxLength={300} onChange={(e) => set({ prepare: e.target.value })} className={input} /></label>
            {!review ? (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={check} className={`${big} bg-primary text-primary-foreground`}>{t(u.check)}</button>
                <button type="button" onClick={() => { setOpen(false); setReview(false); setMsg(null); }} className={`${big} border-2`}>{t(u.cancel)}</button>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg bg-secondary p-3">
                <p className="text-lg font-semibold">{readBack(f, l)}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className={`${big} bg-primary text-primary-foreground`}>{t(u.save)}</button>
                  <button type="button" onClick={() => setReview(false)} className={`${big} border-2`}>{t(u.change)}</button>
                </div>
              </div>
            )}
          </section>
        )}
        {msg && <p role="status" className="font-semibold">{msg}</p>}

        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold">{t(u.upcoming)}</h2>
            {list.length > 0 && <button type="button" onClick={() => speakNow(spokenDay(list.slice(0, 5), l, istDay(list[0]!.starts_at) === today ? "today" : "tomorrow").replace(/^[^:]+: /, ""), l)} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><Volume2 aria-hidden className="h-4 w-4" />{t(u.read)}</button>}
          </div>
          {q.isLoading ? <Loading /> : q.error ? <LoadFailed onRetry={() => void q.refetch()} /> : !list.length ? <p className="text-muted-foreground">{t(u.none)}</p> : (
            <ul className="space-y-2">
              {list.map((a) => (
                <li key={a.id} className="space-y-2 rounded-xl border-2 bg-card p-3">
                  <p className="text-sm text-muted-foreground">{t(KIND_NAME[a.kind])}</p>
                  <p className="text-lg font-semibold break-words">{a.title}</p>
                  <p>{timeText(a.starts_at, l)}{a.place ? ` · ${a.place}` : ""}</p>
                  {a.purpose && <p className="text-sm">{a.purpose}</p>}
                  {a.prepare && <p className="text-sm font-semibold">{l === "te" ? "సిద్ధం: " : "Prepare: "}{a.prepare}</p>}
                  <button type="button" onClick={() => addToCalendar(a)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-primary font-bold text-primary"><CalendarPlus aria-hidden className="h-5 w-5" />{t(u.calendar)}</button>
                  <button type="button" onClick={() => mark.mutate({ id: a.id, status: "cancelled" })} className="text-sm underline">{t(u.cancelled)}</button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">{t(u.calendarNote)}</p>
        </section>

        {past.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-xl font-bold">{t(u.confirmPast)}</h2>
            <ul className="space-y-2">
              {past.map((a) => (
                <li key={a.id} className="space-y-2 rounded-xl border p-3">
                  <p className="font-semibold">{a.title} · {timeText(a.starts_at, l)}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => mark.mutate({ id: a.id, status: "done" })} className="min-h-11 rounded-lg bg-secondary font-bold">{t(u.done)}</button>
                    <button type="button" onClick={() => mark.mutate({ id: a.id, status: "cancelled" })} className="min-h-11 rounded-lg border font-bold">{t(u.cancelled)}</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="text-sm text-muted-foreground">{t(u.rule)}</p>
      </main>
    </SiteShell>
  );
}
