// Today's medicines with Taken / Not taken / Unsure, and the times editor. Rules: lib/medicine-times.ts.
// Reads/writes only the patient's own rows (owner RLS). New columns/table are not in the generated types yet.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Volume2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { indiaToday } from "@/lib/voice-answers";
import {
  afterMark, doseLine, dueToday, FOOD_NAME, FOODS, mtUi as u, readBack, SLOT_NAME, SLOTS, spokenToday, STATUS_NAME, STATUSES,
  timesProblem, withoutTimes, type DoseRow, type Food, type Med, type Slot, type Status, type TimesForm,
} from "@/lib/medicine-times";

const db = () => supabase as unknown as SupabaseClient;
const MED_COLS = "id, name, dose, times, food, prescriber, start_on, end_on";

export function useMedsAndLog() {
  const day = indiaToday();
  return useQuery({
    queryKey: ["med-times", day],
    queryFn: async () => {
      const [m, l] = await Promise.all([
        db().from("patient_medicines").select(MED_COLS).order("name"),
        db().from("patient_dose_log").select("medicine_id, day, slot, status").eq("day", day),
      ]);
      if (m.error) throw m.error;
      if (l.error) throw l.error;
      const meds = ((m.data ?? []) as Med[]).map((x) => ({ ...x, times: x.times ?? [] }));
      return { day, meds, log: (l.data ?? []) as DoseRow[] };
    },
  });
}

/** Speak through the phone's own voice; always stops the previous message first. */
export function speakNow(text: string, lang: "en" | "te") {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth) return;
  synth.cancel();
  const code = lang === "te" ? "te" : "en";
  const voices = synth.getVoices?.() ?? [];
  if (voices.length && !voices.some((v) => v.lang.toLowerCase().startsWith(code))) return; // no voice: text only
  const s = new SpeechSynthesisUtterance(text);
  s.lang = lang === "te" ? "te-IN" : "en-IN"; s.rate = 0.9;
  synth.speak(s);
}

export function MedicineToday({ onSay }: { onSay?: (text: string) => void }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const qc = useQueryClient();
  const q = useMedsAndLog();
  const say = (s: string) => (onSay ? onSay(s) : speakNow(s, l));
  const mark = useMutation({
    mutationFn: async (v: { med: Med; slot: Slot; status: Status; day: string }) => {
      const { error } = await db().from("patient_dose_log")
        .upsert({ medicine_id: v.med.id, day: v.day, slot: v.slot, status: v.status }, { onConflict: "medicine_id,day,slot" });
      if (error) throw error;
      return v;
    },
    onSuccess: (v) => { say(afterMark(v.med, v.slot, v.status, l)); void qc.invalidateQueries({ queryKey: ["med-times"] }); },
    onError: () => say(t(u.failed)),
  });

  if (q.isLoading) return <Loading />;
  if (q.error) return <LoadFailed onRetry={() => void q.refetch()} />;
  const { meds, log, day } = q.data!;
  if (!meds.length) return <p className="text-lg">{t(u.none)} <Link to="/my-records" search={{ task: "reminders" }} className="font-semibold underline">{t(u.addMeds)}</Link></p>;
  const due = dueToday(meds, log, day);
  const missing = withoutTimes(meds);
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => say(spokenToday(due, l))} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary px-3 font-bold text-primary"><Volume2 aria-hidden className="h-5 w-5" />{t(u.readToday)}</button>
      {SLOTS.map((slot) => {
        const xs = due.filter((d) => d.slot === slot);
        if (!xs.length) return null;
        return (
          <section key={slot} className="space-y-2">
            <h3 className="text-lg font-bold">{t(SLOT_NAME[slot])}</h3>
            <ul className="space-y-2">
              {xs.map((d) => (
                <li key={`${d.med.id}:${slot}`} className="space-y-2 rounded-xl border-2 bg-card p-3">
                  <p className="text-lg font-semibold break-words">{doseLine(d.med, l)}</p>
                  <p className="text-sm text-muted-foreground">{d.status ? t(STATUS_NAME[d.status]) : t(u.notRecorded)}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {STATUSES.map((s) => (
                      <button key={s} type="button" aria-pressed={d.status === s} disabled={mark.isPending}
                        onClick={() => mark.mutate({ med: d.med, slot, status: s, day })}
                        className={`min-h-12 rounded-lg border-2 px-1 text-sm font-bold ${d.status === s ? (s === "taken" ? "border-emerald-600 bg-emerald-600 text-white" : "border-primary bg-primary text-primary-foreground") : "border-primary/30"}`}>
                        {t(STATUS_NAME[s])}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {missing.length > 0 && (
        <p className="rounded-lg bg-secondary p-3">{t(u.noTimes)} {missing.map((m) => m.name).join(", ")}. <Link to="/medicine-times" className="font-semibold underline">{t(u.setTimes)}</Link></p>
      )}
    </div>
  );
}

/** Times editor for one medicine: chips for when, food, optional doctor and dates; read-back then save. */
export function TimesEditor({ med, onDone }: { med: Med; onDone: () => void }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const qc = useQueryClient();
  const [f, setF] = useState<TimesForm>({
    times: med.times.filter((s): s is Slot => (SLOTS as readonly string[]).includes(s)),
    food: med.food && (FOODS as readonly string[]).includes(med.food) ? (med.food as Food) : "",
    prescriber: med.prescriber ?? "", start_on: med.start_on ?? "", end_on: med.end_on ?? "",
  });
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await db().from("patient_medicines").update({
        times: SLOTS.filter((s) => f.times.includes(s)), food: f.food || null, prescriber: f.prescriber.trim() || null,
        start_on: f.start_on || null, end_on: f.end_on || null,
      }).eq("id", med.id);
      if (error) throw error;
    },
    onSuccess: () => { speakNow(t(u.saved), l); void qc.invalidateQueries({ queryKey: ["med-times"] }); onDone(); },
    onError: () => setMsg(t(u.failed)),
  });
  const problem = timesProblem(f);
  const chip = (on: boolean) => `min-h-12 rounded-lg border-2 px-2 font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`;
  return (
    <div className="space-y-3 rounded-xl border-2 border-primary/40 p-3">
      <p className="font-semibold">{t(u.when)}</p>
      <div className="grid grid-cols-2 gap-2">
        {SLOTS.map((s) => <button key={s} type="button" aria-pressed={f.times.includes(s)} onClick={() => { setConfirm(false); setF({ ...f, times: f.times.includes(s) ? f.times.filter((x) => x !== s) : [...f.times, s] }); }} className={chip(f.times.includes(s))}>{t(SLOT_NAME[s])}</button>)}
      </div>
      <p className="font-semibold">{t(u.food)}</p>
      <div className="grid grid-cols-2 gap-2">
        {FOODS.map((x) => <button key={x} type="button" aria-pressed={f.food === x} onClick={() => { setConfirm(false); setF({ ...f, food: f.food === x ? "" : x }); }} className={chip(f.food === x)}>{t(FOOD_NAME[x])}</button>)}
      </div>
      <label className="block font-semibold">{t(u.prescriber)}<input value={f.prescriber} maxLength={80} onChange={(e) => { setConfirm(false); setF({ ...f, prescriber: e.target.value }); }} className="mt-1 min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm font-semibold">{t(u.start)}<input type="date" value={f.start_on} onChange={(e) => { setConfirm(false); setF({ ...f, start_on: e.target.value }); }} className="mt-1 min-h-12 w-full rounded-lg border-2 border-input bg-background px-2" /></label>
        <label className="block text-sm font-semibold">{t(u.end)}<input type="date" value={f.end_on} onChange={(e) => { setConfirm(false); setF({ ...f, end_on: e.target.value }); }} className="mt-1 min-h-12 w-full rounded-lg border-2 border-input bg-background px-2" /></label>
      </div>
      {problem === "bad_dates" && <p role="alert" className="font-semibold text-destructive">{t(u.badDates)}</p>}
      {!confirm ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={!!problem} onClick={() => { setConfirm(true); speakNow(readBack(med.name, f, l), l); }} className="min-h-12 rounded-lg bg-primary font-bold text-primary-foreground disabled:opacity-50">{t(u.save)}</button>
          <button type="button" onClick={onDone} className="min-h-12 rounded-lg border-2 font-bold">{t(u.cancel)}</button>
        </div>
      ) : (
        <div className="space-y-2 rounded-lg bg-secondary p-3">
          <p className="text-lg font-semibold">{readBack(med.name, f, l)}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className="min-h-12 rounded-lg bg-primary font-bold text-primary-foreground">✓ {t(u.save)}</button>
            <button type="button" onClick={() => setConfirm(false)} className="min-h-12 rounded-lg border-2 font-bold">{t(u.edit)}</button>
          </div>
        </div>
      )}
      {msg && <p role="alert" className="text-destructive">{msg}</p>}
    </div>
  );
}
