// Record my sugar and BP (owner, 19 Nov 2026, Patient Fingertip step 3). Rules: lib/readings.ts.
// One question → type or say the number → when → read-back → Save. Vital Check consent is asked once first.
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Mic, Square } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { loadVitalPreferences, saveVitalPreferences } from "@/lib/vital-api";
import { vitalUi } from "@/lib/vital-content";
import { deskUi } from "@/lib/voice-journeys";
import { bpIn, CONTEXT_NAME, CONTEXTS, problem, rdUi as u, readBack, rowText, sugarIn, toRow, unusual, type Context, type Draft, type Kind, type Row, type Unit } from "@/lib/readings";

export const Route = createFileRoute("/_authenticated/my-readings")({
  head: () => ({ meta: [{ title: "Record my sugar and BP" }, { name: "robots", content: "noindex" }] }),
  component: ReadingsPage,
});

const db = () => supabase as unknown as SupabaseClient;
const ONLINE_KEY = "rxf-voice-online";
const readOnline = () => { try { return localStorage.getItem(ONLINE_KEY); } catch { return null; } };
const big = "min-h-14 rounded-xl px-4 text-lg font-bold";
const localNow = () => { const d = new Date(); d.setSeconds(0, 0); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
type Rec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start(): void; abort(): void };

function ReadingsPage() {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const qc = useQueryClient();
  const prefs = useQuery({ queryKey: ["vital-prefs", uid], enabled: !!uid, queryFn: () => loadVitalPreferences(uid) });
  const recent = useQuery({
    queryKey: ["my-readings", uid], enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await db().from("vital_readings").select("id, metric, value, value_secondary, unit, meal_context, observed_at, source")
        .in("metric", ["glucose", "bp"]).gte("observed_at", new Date(Date.now() - 14 * 86_400_000).toISOString()).order("observed_at", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  const [kind, setKind] = useState<Kind>("glucose");
  const [text, setText] = useState("");
  const [low, setLow] = useState("");
  const [unit, setUnit] = useState<Unit>("mg/dL");
  const [context, setContext] = useState<Context | "">("");
  const [earlier, setEarlier] = useState(false);
  const [at, setAt] = useState(localNow());
  const [review, setReview] = useState<Draft | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [askOnline, setAskOnline] = useState(false);
  const rec = useRef<Rec | null>(null);
  useEffect(() => () => { rec.current?.abort(); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { speakNow(t(kind === "glucose" ? u.sugarAsk : u.bpAsk), l); setReview(null); setMsg(null); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const agree = useMutation({
    mutationFn: () => saveVitalPreferences(uid, { enabled: true, share_workflow: prefs.data?.share_workflow ?? false, whatsapp_daily: prefs.data?.whatsapp_daily ?? false }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["vital-prefs", uid] }),
  });
  const save = useMutation({
    mutationFn: async (d: Draft) => { const { error } = await db().from("vital_readings").insert(toRow(d, uid) as Record<string, unknown>); if (error) throw error; },
    onSuccess: () => { setReview(null); setText(""); setLow(""); setContext(""); setHeard(""); setMsg(t(u.saved)); speakNow(t(u.saved), l); void qc.invalidateQueries({ queryKey: ["my-readings", uid] }); },
    onError: () => setMsg(t(u.failed)),
  });

  function draft(): Draft {
    if (kind === "glucose") return { kind, value: sugarIn(text), low: null, unit, context, at: earlier ? new Date(at).toISOString() : new Date().toISOString() };
    const both = bpIn(`${text} ${low ? `/ ${low}` : ""}`.trim()) ?? (low ? null : bpIn(text));
    const hi = both?.high ?? sugarIn(text), lo = both?.low ?? (low ? sugarIn(low) : null);
    return { kind, value: hi, low: lo, unit, context: "", at: earlier ? new Date(at).toISOString() : new Date().toISOString() };
  }
  function check() {
    const d = draft(); const p = problem(d);
    if (p) { setMsg(t(u[p])); speakNow(t(u[p]), l); return; }
    setMsg(null); setReview(d); speakNow(readBack(d, l) + (unusual(d) ? " " + t(u.unusual) : ""), l);
  }
  function listen() {
    if (readOnline() !== "yes") { setAskOnline(true); return; }
    const w = window as Window & { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) { setMsg(t(deskUi.noMic)); return; }
    rec.current?.abort();
    const r = new C(); rec.current = r;
    r.lang = l === "te" ? "te-IN" : "en-IN"; r.continuous = false; r.interimResults = false;
    r.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript?.trim() ?? "";
      setHeard(said); setListening(false);
      if (kind === "bp") { const b = bpIn(said); if (b) { setText(String(b.high)); setLow(String(b.low)); return; } }
      const n = sugarIn(said); if (n !== null) setText(String(n));
    };
    r.onerror = () => setListening(false); r.onend = () => setListening(false);
    try { r.start(); setListening(true); } catch { setListening(false); }
  }

  if (!uid || prefs.isLoading) return <SiteShell><main className="mx-auto max-w-2xl px-4 py-6"><Loading /></main></SiteShell>;
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        {prefs.error ? <LoadFailed onRetry={() => void prefs.refetch()} /> : !prefs.data?.enabled ? (
          <section className="space-y-3 rounded-2xl border-2 border-primary/40 bg-secondary p-4">
            <h2 className="text-xl font-bold">{t(u.consentTitle)}</h2>
            <p>{t(vitalUi.consent)}</p>
            <button type="button" disabled={agree.isPending} onClick={() => agree.mutate()} className={`${big} w-full bg-primary text-primary-foreground`}>{t(u.agree)}</button>
          </section>
        ) : (
          <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
            <div className="grid grid-cols-2 gap-2">
              {(["glucose", "bp"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`${big} border-2 ${kind === k ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>{t(k === "glucose" ? u.sugar : u.bp)}</button>)}
            </div>
            <p className="text-xl font-semibold">{t(kind === "glucose" ? u.sugarAsk : u.bpAsk)}</p>
            <div className="flex gap-2">
              <input inputMode="decimal" value={text} onChange={(e) => { setText(e.target.value); setReview(null); }} aria-label={t(kind === "glucose" ? u.sugar : u.top)} placeholder={t(kind === "glucose" ? u.sugar : u.top)} className="min-h-14 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 text-2xl font-bold" />
              {kind === "bp" && <input inputMode="numeric" value={low} onChange={(e) => { setLow(e.target.value); setReview(null); }} aria-label={t(u.bottom)} placeholder={t(u.bottom)} className="min-h-14 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 text-2xl font-bold" />}
              {kind === "glucose" && <select value={unit} onChange={(e) => { setUnit(e.target.value as Unit); setReview(null); }} aria-label="unit" className="min-h-14 shrink-0 rounded-lg border-2 border-input bg-background px-2"><option>mg/dL</option><option>mmol/L</option></select>}
            </div>
            <button type="button" onClick={listening ? () => { rec.current?.abort(); setListening(false); } : listen} className={`${big} flex w-full items-center justify-center gap-2 border-2 border-primary text-primary`}>{listening ? <Square aria-hidden /> : <Mic aria-hidden />}{t(listening ? u.listening : u.speak)}</button>
            {askOnline && (
              <div className="space-y-2 rounded-lg bg-secondary p-3">
                <p className="text-sm font-semibold">{t(deskUi.onlineAsk)}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { try { localStorage.setItem(ONLINE_KEY, "yes"); } catch { /* private */ } setAskOnline(false); listen(); }} className="min-h-12 rounded-lg bg-primary font-bold text-primary-foreground">{t(deskUi.onlineYes)}</button>
                  <button type="button" onClick={() => { try { localStorage.setItem(ONLINE_KEY, "no"); } catch { /* private */ } setAskOnline(false); }} className="min-h-12 rounded-lg border-2 font-bold">{t(deskUi.onlineNo)}</button>
                </div>
              </div>
            )}
            {heard && <p className="text-sm"><span className="text-muted-foreground">{t(u.heard)}</span> “{heard}”</p>}
            {kind === "glucose" && (
              <>
                <p className="font-semibold">{t(u.context)}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CONTEXTS.map((c) => <button key={c} type="button" aria-pressed={context === c} onClick={() => { setContext(context === c ? "" : c); setReview(null); }} className={`min-h-12 rounded-lg border-2 px-2 text-left font-semibold ${context === c ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>{t(CONTEXT_NAME[c])}</button>)}
                </div>
              </>
            )}
            <p className="font-semibold">{t(u.when)}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" aria-pressed={!earlier} onClick={() => { setEarlier(false); setReview(null); }} className={`min-h-12 rounded-lg border-2 font-semibold ${!earlier ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>{t(u.now)}</button>
              <button type="button" aria-pressed={earlier} onClick={() => { setEarlier(true); setReview(null); }} className={`min-h-12 rounded-lg border-2 font-semibold ${earlier ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>{t(u.earlier)}</button>
            </div>
            {earlier && <input type="datetime-local" value={at} max={localNow()} onChange={(e) => { setAt(e.target.value); setReview(null); }} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-2" />}
            {!review ? (
              <button type="button" onClick={check} className={`${big} w-full bg-primary text-primary-foreground`}>{t(u.next)}</button>
            ) : (
              <div className="space-y-2 rounded-lg bg-secondary p-3">
                <p className="text-xl font-semibold">{readBack(review, l)}</p>
                {unusual(review) && <><p role="alert" className="font-semibold text-destructive">{t(u.unusual)}</p><a href="tel:108" className={`${big} flex items-center justify-center bg-destructive text-white`}>📞 108</a></>}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={save.isPending} onClick={() => save.mutate(review)} className={`${big} bg-primary text-primary-foreground`}>{t(u.save)}</button>
                  <button type="button" onClick={() => setReview(null)} className={`${big} border-2`}>{t(u.change)}</button>
                </div>
              </div>
            )}
            {msg && <p role="status" className="font-semibold">{msg}</p>}
            <p className="text-sm text-muted-foreground">{t(u.rule)}</p>
          </section>
        )}
        <section className="space-y-2">
          <h2 className="text-xl font-bold">{t(u.recent)}</h2>
          {recent.isLoading ? <Loading /> : recent.error ? <LoadFailed onRetry={() => void recent.refetch()} /> : !recent.data!.length ? <p className="text-muted-foreground">{t(u.none)}</p> : (
            <ul className="divide-y rounded-xl border">
              {recent.data!.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <span className="font-semibold">{rowText(r, l)}</span>
                  <span className="shrink-0 text-right text-xs text-muted-foreground">{new Date(r.observed_at).toLocaleString(l === "te" ? "te-IN" : "en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}<br />{t(r.source === "meter_entry" ? u.typed : u.photo)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </SiteShell>
  );
}
