// Patient Companion page: 8 benefit buttons → spoken answer → next option → result. Rules: lib/companion.ts.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Home, RotateCcw, Square, Volume2, VolumeX, ArrowLeft, Sparkles } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { MedicineToday } from "@/components/medicine-today";
import { TomorrowAppointments } from "@/components/appointments-panel";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { postGemma } from "@/lib/gemma-content";
import { sortMeds, type CardMed } from "@/lib/med-card";
import { pfUi } from "@/lib/patient-profile";
import { pdUi } from "@/lib/patient-day";
import { cgUi } from "@/lib/caregivers";
import { compUi as u, TOPICS, type Option, type Topic } from "@/lib/companion";

export const Route = createFileRoute("/_authenticated/companion")({
  head: () => ({ meta: [{ title: "My daily companion" }, { name: "robots", content: "noindex" }] }),
  component: CompanionPage,
});

const MUTE_KEY = "rxf-companion-mute";
const readMute = () => { try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; } };
const saveMute = (v: boolean) => { try { localStorage.setItem(MUTE_KEY, v ? "1" : "0"); } catch { /* private mode */ } };
function voiceFor(lang: string): boolean | null {
  if (typeof window === "undefined" || !window.speechSynthesis?.getVoices) return null;
  const all = window.speechSynthesis.getVoices();
  if (!all.length) return null;
  return all.some((v) => v.lang.toLowerCase().replace("_", "-").startsWith(lang));
}
const big = "min-h-14 rounded-xl px-4 text-lg font-bold";

function CompanionPage() {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const [topic, setTopic] = useState<Topic | null>(null);
  const [opt, setOpt] = useState<Option | null>(null);
  const [said, setSaid] = useState("");
  const [muted, setMuted] = useState(false);
  const [voiceOk, setVoiceOk] = useState<boolean | null>(null);
  const [ai, setAi] = useState<{ state: "idle" | "wait" | "ok" | "busy" | "refused"; text?: string }>({ state: "idle" });
  const aiCall = useRef<AbortController | null>(null);
  const meds = useQuery({
    queryKey: ["companion-meds"], enabled: opt?.id === "list",
    queryFn: async () => { const { data, error } = await supabase.from("patient_medicines").select("name, dose, every_days, last_refill").order("name"); if (error) throw error; return sortMeds((data ?? []) as CardMed[]); },
  });

  useEffect(() => { setMuted(readMute()); }, []);
  useEffect(() => {
    const check = () => setVoiceOk(voiceFor(l));
    check();
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    synth?.addEventListener?.("voiceschanged", check);
    return () => { synth?.removeEventListener?.("voiceschanged", check); synth?.cancel(); aiCall.current?.abort(); };
  }, [l]);

  /** Always stops the previous speech first. Speaks only if not muted and a voice for the language exists. */
  function speak(text: string) {
    setSaid(text);
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    if (muted || voiceOk === false || !text) return;
    const s = new SpeechSynthesisUtterance(text);
    s.lang = l === "te" ? "te-IN" : "en-IN";
    s.rate = 0.9;
    synth.speak(s);
  }
  const stop = () => window.speechSynthesis?.cancel();
  function reset() { aiCall.current?.abort(); aiCall.current = null; setAi({ state: "idle" }); }

  function openTopic(x: Topic) { reset(); setTopic(x); setOpt(null); speak(t(x.first)); }
  function pick(o: Option) { reset(); setOpt(o); speak(t(o.answer)); }
  function back() { reset(); stop(); if (opt) { setOpt(null); if (topic) speak(t(topic.first)); } else { setTopic(null); setSaid(""); } }
  function home() { reset(); stop(); setTopic(null); setOpt(null); setSaid(""); }

  async function moreHelp() {
    if (!topic || !opt || ai.state === "wait") return;
    aiCall.current?.abort();
    const c = new AbortController(); aiCall.current = c;
    const timer = setTimeout(() => c.abort(), 30_000);
    setAi({ state: "wait" });
    const r = await postGemma<{ text: string }>("/api/companion", { topic: topic.id, option: opt.id, lang: l }, c.signal);
    clearTimeout(timer);
    if (aiCall.current !== c) return; // the person moved on (or tapped again): drop this answer
    aiCall.current = null;
    if (r.ok) { setAi({ state: "ok", text: r.data.text }); speak(r.data.text); }
    else setAi({ state: r.error === "blocked" ? "refused" : "busy" });
  }

  const medsText = (meds.data ?? []).map((m) => `${m.name}${m.dose ? ` — ${m.dose}` : ""}`);

  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <a href="tel:108" className="flex min-h-14 items-center justify-center rounded-xl bg-destructive px-4 text-lg font-bold text-white">{t(u.emergency)}</a>

        <div className="flex flex-wrap gap-2">
          {topic && <button type="button" onClick={home} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><Home aria-hidden className="h-4 w-4" />{t(u.home)}</button>}
          {topic && <button type="button" onClick={back} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><ArrowLeft aria-hidden className="h-4 w-4" />{t(u.back)}</button>}
          {said && <button type="button" onClick={() => speak(said)} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><RotateCcw aria-hidden className="h-4 w-4" />{t(u.replay)}</button>}
          {said && <button type="button" onClick={stop} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><Square aria-hidden className="h-4 w-4" />{t(u.stop)}</button>}
          <button type="button" aria-pressed={muted} onClick={() => { const m = !muted; setMuted(m); saveMute(m); if (m) stop(); }} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold">
            {muted ? <Volume2 aria-hidden className="h-4 w-4" /> : <VolumeX aria-hidden className="h-4 w-4" />}{t(muted ? u.unmute : u.mute)}
          </button>
        </div>
        {!muted && voiceOk === false && <p role="status" className="rounded-lg bg-secondary p-3 text-sm">{t(u.noVoice)}</p>}

        {!topic ? (
          <section className="space-y-3">
            <h2 className="text-xl font-bold">{t(u.pick)}</h2>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/my-day" className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-2 text-center font-bold text-primary-foreground">{t(pdUi.open)}</Link>
              <Link to="/my-profile" className="flex min-h-14 items-center justify-center rounded-xl border-2 border-primary px-2 text-center font-bold text-primary">{t(pfUi.open)}</Link>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/caregivers" className="flex min-h-12 items-center justify-center rounded-xl border-2 border-primary/40 px-2 text-center text-sm font-bold">{t(cgUi.open)}</Link>
              <Link to="/caregiver" className="flex min-h-12 items-center justify-center rounded-xl border-2 border-primary/40 px-2 text-center text-sm font-bold">🤲 {t(cgUi.caringFor)}</Link>
            </div>
            <ul className="grid grid-cols-2 gap-3">
              {TOPICS.map((x) => (
                <li key={x.id}><button type="button" onClick={() => openTopic(x)} className="flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/30 bg-card p-3 text-center font-bold">
                  <span aria-hidden className="text-3xl">{x.icon}</span><span>{t(x.title)}</span></button></li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
            <h2 className="text-xl font-bold text-primary"><span aria-hidden>{topic.icon}</span> {t(topic.title)}</h2>
            {!opt ? (
              <>
                <p className="text-2xl font-semibold">{t(topic.first)}</p>
                <div className="grid gap-2">
                  {topic.options.map((o) => <button key={o.id} type="button" onClick={() => pick(o)} className={`${big} border-2 border-primary/40 text-left ${o.danger ? "border-destructive/60" : ""}`}>{t(o.label)}</button>)}
                </div>
              </>
            ) : (
              <>
                <p className={`rounded-lg p-3 text-xl ${opt.danger ? "bg-destructive/10 font-semibold" : "bg-secondary"}`} role="status">{t(opt.answer)}</p>
                {opt.danger && <a href="tel:108" className={`${big} flex items-center justify-center bg-destructive text-white`}>📞 108</a>}
                {opt.id === "today" && <MedicineToday onSay={speak} />}
                {topic.id === "tomorrow" && opt.id === "doctor_visit" && <TomorrowAppointments onSay={speak} />}
                {opt.id === "list" && (
                  meds.isLoading ? <p>…</p> : !medsText.length ? (
                    <p>{t(u.noMeds)} <Link to="/my-medicines" className="font-semibold underline">{t(u.myMeds)}</Link></p>
                  ) : (
                    <div className="space-y-2">
                      <ul className="list-disc space-y-1 rounded-lg border p-3 pl-6 text-lg">{medsText.map((m) => <li key={m}>{m}</li>)}</ul>
                      <button type="button" onClick={() => speak(medsText.join(". "))} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><Volume2 aria-hidden className="h-4 w-4" />{t(u.replay)}</button>
                    </div>
                  )
                )}
                {opt.link && <Link to={opt.link.to as never} className={`${big} flex items-center justify-center border-2 border-primary text-primary`}>{t(opt.link.label)}</Link>}
                {topic.id === "doctor" && <a href={`https://wa.me/?text=${encodeURIComponent(t(opt.answer))}`} target="_blank" rel="noopener" className="block font-semibold underline">{t(u.share)}</a>}
                {!opt.danger && (
                  <div className="space-y-2 rounded-lg border border-dashed p-3">
                    <button type="button" disabled={ai.state === "wait"} onClick={() => void moreHelp()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-primary font-bold text-primary disabled:opacity-50"><Sparkles aria-hidden className="h-5 w-5" />{t(ai.state === "wait" ? u.thinking : u.more)}</button>
                    {ai.state === "ok" && <><p className="whitespace-pre-wrap text-lg">{ai.text}</p><p className="text-xs text-muted-foreground">{t(u.aiFrom)}</p></>}
                    {ai.state === "busy" && <p role="status" className="text-sm">{t(u.aiBusy)}</p>}
                    {ai.state === "refused" && <p role="status" className="text-sm">{t(u.aiRefused)}</p>}
                    <p className="text-xs text-muted-foreground">{t(u.moreNote)}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={back} className={`${big} border-2 text-base`}>{t(u.back)}</button>
                  <button type="button" onClick={home} className={`${big} bg-primary text-base text-primary-foreground`}>{t(u.home)}</button>
                </div>
              </>
            )}
          </section>
        )}
        <p className="text-xs text-muted-foreground">{t(u.boundary)}</p>
      </main>
    </SiteShell>
  );
}
