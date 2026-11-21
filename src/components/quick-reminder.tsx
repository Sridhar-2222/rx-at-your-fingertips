// Quick medicine reminders (owner, 21 Nov 2026: "a single button or two clicks gives him a reminder"). Rules and
// text: lib/quick-reminder.ts; sending: lib/push-plan.ts + push-send.server.ts. Owner-only rows (RLS).
//  - QuickReminder: name (optional, type or speak) → tap a time → Save. Save also switches reminders on.
//  - MyReminders: every saved medicine; one tap on a time sets its reminder; Change / Stop.
//  - AskTaken: opened from a reminder (?ask=<medicine>&slot=<slot>): asks aloud, Yes / Not yet, or answer by voice.
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Mic } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Loading, LoadFailed } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { turnOnReminders } from "@/components/phone-reminders";
import { useLang } from "@/lib/i18n";
import { afterMark, FOOD_NAME, SLOT_NAME, SLOTS, type Med, type Slot } from "@/lib/medicine-times";
import { timeLabel } from "@/lib/push-plan";
import { blank, EARLIER, QUICK_TIMES, qrUi as u, savedSay, summary, toRow, WEEKDAY, type Draft, type Saved } from "@/lib/quick-reminder";
import { batchRow, matchSaved, nice, parseBatch, type Parsed } from "@/lib/reminder-batch";
import { indiaToday } from "@/lib/voice-answers";
import { deskUi, saidNo, saidYes } from "@/lib/voice-journeys";

const db = () => supabase as unknown as SupabaseClient;
const COLS = "id, name, dose, times, food, prescriber, start_on, end_on, take_at, remind_at, repeat, weekday, remind_note";
export type RMed = Med & Saved;
const big = "min-h-14 rounded-xl px-3 text-lg font-bold";
const chip = (on: boolean) => `min-h-12 rounded-xl border-2 px-3 font-bold ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary/30 bg-background"}`;

export function useReminderMeds() {
  return useQuery({
    queryKey: ["reminder-meds"],
    queryFn: async () => {
      const { data, error } = await db().from("patient_medicines").select(COLS).order("name");
      if (error) throw error;
      return ((data ?? []) as RMed[]).map((m) => ({ ...m, times: m.times ?? [] }));
    },
  });
}

// ---------- speech (same one-time online-speech choice as the other voice screens) ----------
const ONLINE_KEY = "rxf-voice-online";
const readOnline = () => { try { return localStorage.getItem(ONLINE_KEY); } catch { return null; } };
type Rec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start(): void; abort(): void };
function useListen(l: "en" | "te", onHeard: (s: string) => void, long = false) {
  const [listening, setListening] = useState(false);
  const [askOnline, setAskOnline] = useState(false);
  const [noMic, setNoMic] = useState(false);
  const rec = useRef<Rec | null>(null);
  useEffect(() => () => rec.current?.abort(), []);
  function listen() {
    if (readOnline() !== "yes") { setAskOnline(true); return; }
    const w = window as Window & { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) { setNoMic(true); return; }
    rec.current?.abort();
    const r = new C(); rec.current = r;
    r.lang = l === "te" ? "te-IN" : "en-IN"; r.continuous = long; r.interimResults = false;
    r.onresult = (e) => {
      if (!long) setListening(false);
      const all = Array.from(e.results as ArrayLike<ArrayLike<{ transcript: string }>>).map((x) => x[0]?.transcript ?? "").join(", ");
      onHeard((long ? all : e.results[0]?.[0]?.transcript ?? "").trim());
    };
    r.onerror = () => setListening(false); r.onend = () => setListening(false);
    try { r.start(); setListening(true); } catch { setListening(false); }
  }
  function stop() { rec.current?.abort(); setListening(false); }
  function allow(v: "yes" | "no") { try { localStorage.setItem(ONLINE_KEY, v); } catch { /* private mode */ } setAskOnline(false); if (v === "yes") listen(); }
  return { listen, stop, listening, askOnline, allow, noMic };
}
function OnlineAsk({ v }: { v: ReturnType<typeof useListen> }) {
  const { t } = useLang();
  if (v.noMic) return <p className="text-sm">{t(deskUi.noMic)}</p>;
  if (!v.askOnline) return null;
  return (
    <div className="space-y-2 rounded-xl border-2 p-2">
      <p className="text-sm font-semibold">{t(deskUi.onlineAsk)}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => v.allow("yes")} className="min-h-12 rounded-lg bg-primary font-bold text-primary-foreground">{t(deskUi.onlineYes)}</button>
        <button type="button" onClick={() => v.allow("no")} className="min-h-12 rounded-lg border-2 font-bold">{t(deskUi.onlineNo)}</button>
      </div>
    </div>
  );
}

/** Time chips + "Other time". */
function TimePick({ value, onPick }: { value: string; onPick: (t: string) => void }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const quick = QUICK_TIMES.some((q) => q.time === value);
  const [other, setOther] = useState(!!value && !quick);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {QUICK_TIMES.map((q) => (
          <button key={q.time} type="button" aria-pressed={value === q.time} onClick={() => { setOther(false); onPick(q.time); }} className={chip(value === q.time)}>
            {q.icon} {timeLabel(q.time, l)}
          </button>
        ))}
      </div>
      {other ? (
        <input type="time" value={value} onChange={(e) => onPick(e.target.value)} aria-label={t(u.other)} className="min-h-14 w-full rounded-xl border-2 border-primary bg-background px-3 text-2xl font-bold" />
      ) : (
        <button type="button" onClick={() => setOther(true)} className={`${chip(false)} w-full`}>⏰ {t(u.other)}</button>
      )}
    </div>
  );
}

function useSaveReminder(onSaved?: () => void) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const qc = useQueryClient();
  const [flash, setFlash] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: async (v: { id?: string; draft: Draft }) => {
      const row = toRow(v.draft, l);
      if (!row) throw new Error("no_time");
      // Changing an existing medicine keeps its name unless a new one was typed.
      const { name, ...rest } = row;
      const q = v.id
        ? db().from("patient_medicines").update(v.draft.name.trim() ? row : rest).eq("id", v.id)
        : db().from("patient_medicines").insert({ ...row, every_days: 30 });
      const { error } = await q;
      if (error) throw error;
      // The same tap switches reminders on for this phone (asks once). A refusal still keeps the saved time.
      await turnOnReminders(l).catch(() => "off");
      return { ...row, name: v.id && !v.draft.name.trim() ? name : row.name };
    },
    onSuccess: (row) => {
      setFlash(t(u.saved)); speakNow(savedSay(row as NonNullable<ReturnType<typeof toRow>>, l), l);
      void qc.invalidateQueries({ queryKey: ["reminder-meds"] }); void qc.invalidateQueries({ queryKey: ["med-times"] });
      onSaved?.();
    },
    onError: () => setFlash(t(u.failed)),
  });
  return { save, flash, setFlash };
}

/** The main card: name (optional) → time → Save. */
export function QuickReminder({ onSaved }: { onSaved?: () => void }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const [d, setD] = useState<Draft>(blank());
  const [more, setMore] = useState(false);
  const { save, flash, setFlash } = useSaveReminder(() => { setD(blank()); setMore(false); onSaved?.(); });
  const v = useListen(l, (said) => said && setD((x) => ({ ...x, name: said.slice(0, 120) })));
  const set = (x: Partial<Draft>) => { setFlash(null); setD((o) => ({ ...o, ...x })); };
  return (
    <section className="space-y-3 rounded-2xl border-2 border-primary bg-card p-3">
      <h2 className="text-2xl font-bold text-primary">{t(u.add)}</h2>
      <div className="flex gap-2">
        <input value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder={t(u.name)} aria-label={t(u.name)} maxLength={120} className="min-h-14 w-full min-w-0 rounded-xl border-2 border-input bg-background px-3 text-xl" />
        <button type="button" onClick={v.listen} aria-label="🎤" className={`min-h-14 min-w-14 rounded-xl border-2 border-primary ${v.listening ? "bg-primary text-primary-foreground" : "text-primary"}`}><Mic aria-hidden className="mx-auto h-6 w-6" /></button>
      </div>
      <OnlineAsk v={v} />
      <TimePick value={d.time} onPick={(time) => set({ time })} />
      <button type="button" onClick={() => setMore((m) => !m)} className="min-h-11 font-semibold text-primary underline">{t(more ? u.less : u.more)}</button>
      {more && (
        <div className="space-y-3 rounded-xl border-2 border-dashed p-2">
          <div className="grid grid-cols-3 gap-2">
            {EARLIER.map((m) => (
              <button key={m} type="button" aria-pressed={d.earlier === m} onClick={() => set({ earlier: m })} className={chip(d.earlier === m)}>
                🔔 {m ? `${m} ${t(u.before)}` : t(u.atTime)}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" aria-pressed={d.weekday === null} onClick={() => set({ weekday: null })} className={chip(d.weekday === null)}>{t(u.daily)}</button>
            <button type="button" aria-pressed={d.weekday !== null} onClick={() => set({ weekday: d.weekday ?? Number(new Date().getDay()) })} className={chip(d.weekday !== null)}>{t(u.weekly)}</button>
          </div>
          {d.weekday !== null && (
            <div className="grid grid-cols-4 gap-2">
              {WEEKDAY.map((w, i) => <button key={i} type="button" aria-pressed={d.weekday === i} onClick={() => set({ weekday: i })} className={chip(d.weekday === i)}>{t(w)}</button>)}
            </div>
          )}
          <input value={d.note} onChange={(e) => set({ note: e.target.value })} placeholder={t(u.note)} aria-label={t(u.note)} maxLength={160} className="min-h-12 w-full rounded-xl border-2 border-input bg-background px-3 text-lg" />
        </div>
      )}
      <button type="button" disabled={!d.time || save.isPending} onClick={() => save.mutate({ draft: d })} className={`${big} w-full bg-primary text-primary-foreground disabled:opacity-50`}>
        {d.time ? t(u.save) : t(u.pickTime)}
      </button>
      {flash && <p role="status" className="text-lg font-bold text-primary">{flash}</p>}
    </section>
  );
}

/** Every saved medicine with its reminder. A medicine without one gets the time chips straight away. */
export function MyReminders() {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const q = useReminderMeds();
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const { save, flash, setFlash } = useSaveReminder(() => setOpen(null));
  const stop = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().from("patient_medicines").update({ take_at: null, remind_at: null, repeat: "daily", weekday: null, remind_note: null, times: [] }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { setFlash(t(u.stopped)); void qc.invalidateQueries({ queryKey: ["reminder-meds"] }); void qc.invalidateQueries({ queryKey: ["med-times"] }); },
    onError: () => setFlash(t(u.failed)),
  });
  if (q.isLoading) return <Loading />;
  if (q.error) return <LoadFailed onRetry={() => void q.refetch()} />;
  const meds = q.data ?? [];
  if (!meds.length) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-bold">{t(u.mine)}</h2>
      {flash && <p role="status" className="font-bold text-primary">{flash}</p>}
      <ul className="space-y-2">
        {meds.map((m) => {
          const s = summary(m, l);
          const editing = open === m.id || !s;
          return (
            <li key={m.id} className="space-y-2 rounded-xl border-2 bg-card p-3">
              <p className="text-lg font-semibold break-words">💊 {m.dose ? `${m.name} · ${m.dose}` : m.name}</p>
              <p className="text-sm text-muted-foreground">{s ?? t(u.noTime)}{m.remind_note ? ` · “${m.remind_note}”` : ""}</p>
              {editing ? (
                <>
                  <TimePick value={(m.take_at || m.remind_at || "").slice(0, 5)} onPick={(time) => save.mutate({ id: m.id, draft: { ...blank(), time } })} />
                  {s && <button type="button" onClick={() => setOpen(null)} className="min-h-11 rounded-lg border px-3 font-semibold">{t(u.cancel)}</button>}
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { setFlash(null); setOpen(m.id); }} className="min-h-12 rounded-xl border-2 border-primary font-bold text-primary">⏰ {t(u.change)}</button>
                  <button type="button" disabled={stop.isPending} onClick={() => stop.mutate(m.id)} className="min-h-12 rounded-xl border-2 font-bold">🔕 {t(u.stop)}</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Opened from a reminder: "Did you take Acitrom?" — Yes / Not yet, or say it. */
export function AskTaken({ medicineId, slot, onDone }: { medicineId: string; slot: string; onDone: () => void }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const qc = useQueryClient();
  const q = useReminderMeds();
  const med = q.data?.find((m) => m.id === medicineId);
  const sl = (SLOTS as readonly string[]).includes(slot) ? (slot as Slot) : null;
  const [said, setSaid] = useState<string | null>(null);
  const mark = useMutation({
    // "Not yet" records nothing: the next reminder comes on its own (at most 3).
    mutationFn: async (status: "taken" | "later") => {
      if (status === "later") return status;
      const { error } = await db().from("patient_dose_log").upsert({ medicine_id: medicineId, day: indiaToday(), slot: sl, status }, { onConflict: "medicine_id,day,slot" });
      if (error) throw error;
      return status;
    },
    onSuccess: (status) => {
      if (med && sl) speakNow(status === "taken" ? afterMark(med, sl, "taken", l) : t(u.later), l);
      void qc.invalidateQueries({ queryKey: ["med-times"] });
      onDone();
    },
  });
  const v = useListen(l, (s) => { setSaid(s); if (saidYes(s)) mark.mutate("taken"); else if (saidNo(s) || /లేదు|not yet|later|తర్వాత/i.test(s)) mark.mutate("later"); });
  const question = med ? `${med.name}. ${t(u.ask)}` : "";
  useEffect(() => { if (question) speakNow(question, l); }, [question, l]);
  if (!sl || q.isLoading || !med) return null;
  return (
    <section className="space-y-3 rounded-2xl border-4 border-primary bg-secondary p-4">
      <p className="text-2xl font-bold">💊 {med.dose ? `${med.name} · ${med.dose}` : med.name}</p>
      <p className="text-xl font-semibold">{t(u.ask)}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={mark.isPending} onClick={() => mark.mutate("taken")} className={`${big} bg-primary text-primary-foreground`}>{t(u.yes)}</button>
        <button type="button" disabled={mark.isPending} onClick={() => mark.mutate("later")} className={`${big} border-2`}>{t(u.notYet)}</button>
      </div>
      <button type="button" onClick={v.listen} className={`${big} w-full border-2 border-primary ${v.listening ? "bg-primary text-primary-foreground" : "text-primary"}`}>{t(u.speak)}</button>
      <OnlineAsk v={v} />
      {said && <p className="text-sm text-muted-foreground">“{said}”</p>}
      {mark.isError && <p role="alert" className="text-destructive">{t(u.failed)}</p>}
    </section>
  );
}

/** All medicines in one go: say or type "Dolo morning, Telma afternoon, Acitrom 9 pm" → check the list → Save all. */
export function SayAllReminders({ onSaved }: { onSaved?: () => void }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const qc = useQueryClient();
  const saved = useReminderMeds();
  const [text, setText] = useState("");
  const [list, setList] = useState<Parsed[] | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const v = useListen(l, (said) => { if (said) { setText(said); setList(parseBatch(said)); setFlash(null); } }, true);
  const line = (p: Parsed) => [p.time ? timeLabel(p.time, l) : p.slots.map((x) => t(SLOT_NAME[x])).join(", ") || t(u.noTime), p.food ? t(FOOD_NAME[p.food]) : ""].filter(Boolean).join(" · ");
  const save = useMutation({
    mutationFn: async (items: Parsed[]) => {
      for (const p of items) {
        const row = batchRow(p), old = matchSaved(p, saved.data ?? []);
        const { name, ...rest } = row;
        const { error } = old
          ? await db().from("patient_medicines").update(rest).eq("id", old.id)
          : await db().from("patient_medicines").insert({ ...rest, name });
        if (error) throw error;
      }
      await turnOnReminders(l).catch(() => "off");
      return items.length;
    },
    onSuccess: (n) => {
      const msg = l === "te" ? `${n} మందులకు రిమైండర్లు పెట్టాను ✅` : `Reminders set for ${n} medicines ✅`;
      setFlash(msg); speakNow(msg, l); setList(null); setText("");
      void qc.invalidateQueries({ queryKey: ["reminder-meds"] }); void qc.invalidateQueries({ queryKey: ["med-times"] });
      onSaved?.();
    },
    onError: () => setFlash(t(u.failed)),
  });
  return (
    <section className="space-y-3 rounded-2xl border-2 border-primary bg-card p-3">
      <h2 className="text-2xl font-bold text-primary">{t(u.sayAll)}</h2>
      <button type="button" onClick={v.listening ? v.stop : v.listen} className={`${big} w-full border-2 border-primary ${v.listening ? "bg-primary text-primary-foreground" : "text-primary"}`}>
        {v.listening ? t(u.stopListening) : t(u.speakAll)}
      </button>
      <OnlineAsk v={v} />
      <textarea value={text} onChange={(e) => { setText(e.target.value); setFlash(null); }} rows={2} placeholder={t(u.allExample)} aria-label={t(u.sayAll)} maxLength={1000} className="w-full rounded-xl border-2 border-input bg-background p-3 text-lg" />
      {!list && text.trim() && <button type="button" onClick={() => setList(parseBatch(text))} className={`${big} w-full border-2`}>{t(u.check)}</button>}
      {list && (
        list.length ? (
          <>
            <ul className="space-y-2">
              {list.map((p, i) => (
                <li key={i} className="flex items-center gap-2 rounded-xl border-2 p-2">
                  <div className="min-w-0 flex-1"><p className="text-lg font-bold break-words">💊 {nice(p.name)}</p><p className="text-sm">{line(p)}</p></div>
                  <button type="button" aria-label={t(u.cancel)} onClick={() => setList(list.filter((_, j) => j !== i))} className="min-h-11 min-w-11 rounded-lg border-2 font-bold">✕</button>
                </li>
              ))}
            </ul>
            <button type="button" disabled={save.isPending} onClick={() => save.mutate(list)} className={`${big} w-full bg-primary text-primary-foreground disabled:opacity-50`}>{t(u.saveAll)} ({list.length})</button>
          </>
        ) : <p className="font-semibold">{t(u.notUnderstood)}</p>
      )}
      {flash && <p role="status" className="text-lg font-bold text-primary">{flash}</p>}
    </section>
  );
}
