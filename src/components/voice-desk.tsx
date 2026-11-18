// Talk to Fingertip screen: one question at a time, spoken aloud; the answer by voice, typing or a tap;
// a read-back; then ONE tap does the work (lib/voice-journey-run.ts). Rules: lib/voice-journeys.ts.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, Mic, RotateCcw, Square, Volume2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { answer, deskUi as u, journeysFor, nextStep, pickChoice, PLACES, SEXES, type Choice, type Draft, type Journey, type Role } from "@/lib/voice-journeys";
import { runJourney, shopChoices } from "@/lib/voice-journey-run";
import type { MyShop } from "@/hooks/use-my-shops";

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start(): void; abort(): void;
};
type Voice = "te-IN" | "en-IN" | "hi-IN";
const WAIT_MS = 9000;

function recognizer(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

// Browser speech on Android may send the voice to Google to turn it into words (not on-device), so listening starts
// only after the person chooses it once; typing and tap choices always work. Choice kept on this phone.
const ONLINE_KEY = "rxf-voice-online";
type Online = "ask" | "yes" | "no";
function readOnline(): Online { try { const v = localStorage.getItem(ONLINE_KEY); return v === "yes" || v === "no" ? v : "ask"; } catch { return "ask"; } }
function saveOnline(v: Online) { try { localStorage.setItem(ONLINE_KEY, v); } catch { /* private mode */ } }
/** Does this phone have a speaking voice for the language? (Telugu is often missing.) */
function hasVoice(lang: string): boolean | null {
  if (typeof window === "undefined" || !window.speechSynthesis?.getVoices) return null;
  const all = window.speechSynthesis.getVoices();
  if (!all.length) return null; // not loaded yet: unknown
  const code = lang.slice(0, 2).toLowerCase();
  return all.some((v) => v.lang.toLowerCase().replace("_", "-").startsWith(code));
}

const big = "min-h-14 rounded-xl px-4 text-lg font-bold disabled:opacity-50";

export function VoiceDesk({ roles, mine }: { roles: Role[]; mine: MyShop[] }) {
  const { t, lang } = useLang();
  const journeys = journeysFor(roles);
  const [voice, setVoice] = useState<Voice>(lang === "te" ? "te-IN" : "en-IN");
  const [speakOn, setSpeakOn] = useState(true);
  const [j, setJ] = useState<Journey | null>(null);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({});
  const [history, setHistory] = useState<{ step: number; draft: Draft }[]>([]);
  const [shops, setShops] = useState<Choice[]>([]);
  const [typed, setTyped] = useState("");
  const [heard, setHeard] = useState("");
  const [note, setNote] = useState("");
  const [listening, setListening] = useState(false);
  const [tick, setTick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ say: string; share?: string; open?: string } | null>(null);
  const [online, setOnline] = useState<Online>("ask");
  const [voiceOk, setVoiceOk] = useState<boolean | null>(null);
  const rec = useRef<Recognition | null>(null);
  const epoch = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const l = lang === "te" ? "te" : "en";
  // Speech callbacks run after later renders: they read the current state from here, never from an old closure.
  const live = useRef({ j, step, draft, shops, voice, speakOn, online, voiceOk });
  live.current = { j, step, draft, shops, voice, speakOn, online, voiceOk };

  function stopListening() {
    epoch.current++;
    if (timer.current) clearTimeout(timer.current);
    const r = rec.current; rec.current = null;
    if (r) { r.onresult = null; r.onerror = null; r.onend = null; try { r.abort(); } catch { /* ended */ } }
    setListening(false);
  }
  function stopAll() { stopListening(); if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }
  useEffect(() => { setVoice(lang === "te" ? "te-IN" : "en-IN"); }, [lang]);
  useEffect(() => { setOnline(readOnline()); }, []);
  useEffect(() => {
    const check = () => setVoiceOk(hasVoice(voice));
    check();
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    synth?.addEventListener?.("voiceschanged", check);
    return () => synth?.removeEventListener?.("voiceschanged", check);
  }, [voice]);
  useEffect(() => {
    const hide = () => { if (document.hidden) stopAll(); };
    document.addEventListener("visibilitychange", hide);
    return () => { stopAll(); document.removeEventListener("visibilitychange", hide); };
  }, []);

  /** Say it aloud (when on), then optionally start listening when the voice finishes. */
  function say(text: string, thenListen: boolean) {
    setNote(text);
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const { speakOn: on, voice: v, voiceOk: ok, online: may } = live.current;
    const autoListen = thenListen && may === "yes";
    // No speaking voice for this language on this phone: show the words only (an English voice would garble Telugu).
    if (!on || !synth || !text || ok === false) { if (autoListen) listen(); return; }
    synth.cancel();
    const s = new SpeechSynthesisUtterance(text);
    s.lang = v;
    const mine = epoch.current;
    s.onend = () => { if (autoListen && mine === epoch.current) listen(); };
    synth.speak(s);
  }

  function allowOnline(v: Online) { setOnline(v); live.current.online = v; saveOnline(v); if (v === "yes") listen(); }

  function listen() {
    stopListening();
    if (live.current.online !== "yes") { if (live.current.online === "ask") setOnline("ask"); return; }
    const Ctor = recognizer();
    if (!Ctor) { setNote(t(u.noMic)); return; }
    const mine = epoch.current;
    let got = false;
    const r = new Ctor(); rec.current = r;
    r.lang = live.current.voice; r.continuous = false; r.interimResults = false;
    const quiet = () => { if (mine === epoch.current) stopListening(); };
    r.onresult = (e) => {
      if (mine !== epoch.current) return;
      const said = e.results[0]?.[0]?.transcript?.trim() ?? "";
      if (!said) return;
      got = true; stopListening(); setHeard(said); give(said);
    };
    r.onerror = quiet;
    r.onend = () => { if (!got) quiet(); };
    try { r.start(); setListening(true); timer.current = setTimeout(quiet, WAIT_MS); } catch { quiet(); }
  }

  function choicesFor(jj: Journey, i: number): Choice[] {
    const c = jj.steps[i]?.choices;
    return c === "shops" ? live.current.shops : c === "places" ? [...PLACES] : c === "sex" ? [...SEXES] : [];
  }

  function askStep(jj: Journey, i: number, d: Draft) {
    live.current.step = i; live.current.draft = d;
    setStep(i); setTyped(""); setTick(false);
    if (i < 0) { say(`${t(u.check)} ${jj.review(d, l).join(". ")}`, false); return; }
    const s = jj.steps[i]!;
    say(t(s.ask), true);
  }

  async function begin(jj: Journey) {
    stopAll(); setDone(null); setHeard(""); setHistory([]);
    let d: Draft = {};
    if (jj.steps.some((s) => s.choices === "shops")) {
      try {
        const list = await shopChoices(jj.id, mine);
        setShops(list); live.current.shops = list;
        if (!list.length) { setJ(null); say(t(u.noShops), false); return; }
        if (list.length === 1 && list[0]) d = { shop: list[0] };
      } catch { say(t(u.failed), false); return; }
    }
    setJ(jj); setDraft(d); live.current.j = jj; live.current.draft = d;
    askStep(jj, nextStep(jj, d, 0), d);
  }

  function give(said: string, picked?: Choice) {
    const { j, step, draft } = live.current;
    if (!j || step < 0) return;
    const options = choicesFor(j, step);
    const chosen = picked ?? (options.length ? pickChoice(said, options) ?? undefined : undefined);
    const r = answer(j, step, draft, said, chosen);
    if ("again" in r) { say(t(r.again), true); return; }
    setHistory((h) => [...h, { step, draft }]);
    setDraft(r.draft);
    askStep(j, r.next, r.draft);
  }

  function skip() {
    const { j, step, draft } = live.current;
    if (!j || step < 0) return;
    setHistory((h) => [...h, { step, draft }]);
    askStep(j, nextStep(j, draft, step + 1), draft);
  }
  function back() {
    const last = history[history.length - 1];
    if (!j || !last) return;
    setHistory((h) => h.slice(0, -1)); setDraft(last.draft);
    askStep(j, last.step, last.draft);
  }

  async function doIt() {
    if (!j || busy || (j.tick && !tick)) return;
    stopAll(); setBusy(true);
    try {
      const out = await runJourney(j.id, draft, l);
      setDone(out);
      say(out.say, false);
      if (out.open) window.open(out.open, "_blank", "noopener");
    } catch {
      say(t(u.failed), false);
    } finally { setBusy(false); }
  }

  async function share(text: string) {
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  const cur = j && step >= 0 ? j.steps[step] : null;
  const options = j && step >= 0 ? choicesFor(j, step) : [];

  return (
    <div className="space-y-4" data-voice-assistant>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm font-semibold">
          {t(u.languageLabel)}
          <select value={voice} onChange={(e) => { stopAll(); setVoice(e.target.value as Voice); }} className="min-h-11 rounded-lg border-2 border-input bg-background px-2">
            <option value="te-IN">తెలుగు</option><option value="en-IN">English</option><option value="hi-IN">हिन्दी</option>
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={speakOn} onChange={(e) => { setSpeakOn(e.target.checked); if (!e.target.checked) window.speechSynthesis?.cancel(); }} className="h-5 w-5" />
          {t(u.voiceOn)}
        </label>
      </div>

      {online === "ask" && recognizer() && (
        <section className="space-y-2 rounded-xl border-2 border-primary/40 bg-secondary p-3">
          <p className="font-semibold">{t(u.onlineAsk)}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => allowOnline("yes")} className={`${big} bg-primary text-base text-primary-foreground`}>{t(u.onlineYes)}</button>
            <button type="button" onClick={() => allowOnline("no")} className={`${big} border-2 text-base`}>{t(u.onlineNo)}</button>
          </div>
        </section>
      )}
      {speakOn && voiceOk === false && <p role="status" className="rounded-lg bg-secondary p-3 text-sm">{t(u.noVoice)}</p>}
      {!j ? (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{t(u.pick)}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {journeys.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => void begin(x)} className="flex min-h-20 w-full items-center gap-3 rounded-2xl border-2 border-primary/30 bg-card p-4 text-left">
                  <Mic aria-hidden className="h-7 w-7 shrink-0 text-primary" />
                  <span><span className="block text-lg font-bold">{t(x.title)}</span><span className="block text-sm text-muted-foreground">{t(x.benefit)}</span></span>
                </button>
              </li>
            ))}
          </ul>
          {note && <p role="status" className="font-semibold">{note}</p>}
        </section>
      ) : done ? (
        <section className="space-y-3 rounded-2xl border-2 border-primary bg-card p-4">
          <h2 className="flex items-center gap-2 text-xl font-bold text-primary"><Check aria-hidden />{t(u.done)}</h2>
          <p role="status" className="whitespace-pre-wrap text-lg">{done.say}</p>
          {done.share && (
            <>
              <pre className="whitespace-pre-wrap rounded-lg bg-secondary p-3 font-sans">{done.share}</pre>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => void share(done.share!)} className={`${big} bg-[#25D366] text-white`}>WhatsApp</button>
                <button type="button" onClick={() => void navigator.clipboard?.writeText(done.share!)} className={`${big} flex items-center justify-center gap-2 border-2`}><Copy aria-hidden className="h-5 w-5" />Copy</button>
              </div>
            </>
          )}
          {done.open && <a href={done.open} target="_blank" rel="noopener" className="block underline">{done.open.startsWith("https://wa.me") ? "WhatsApp" : "Map"} →</a>}
          <button type="button" onClick={() => { stopAll(); setJ(null); setDone(null); setNote(""); }} className={`${big} w-full bg-primary text-primary-foreground`}>{t(u.another)}</button>
        </section>
      ) : (
        <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-primary">{t(j.title)}</h2>
            <span className="text-sm text-muted-foreground">{step >= 0 ? `${step + 1} / ${j.steps.length}` : "✓"}</span>
          </div>

          {cur ? (
            <>
              <p className="text-2xl font-bold">{t(cur.ask)}</p>
              {cur.hint && <p className="text-sm text-muted-foreground">{t(cur.hint)}</p>}
              <button type="button" onClick={listening ? stopListening : online === "yes" ? listen : () => setOnline("ask")} className={`${big} flex w-full items-center justify-center gap-2 ${listening ? "bg-destructive text-white" : "bg-primary text-primary-foreground"}`}>
                {listening ? <Square aria-hidden /> : <Mic aria-hidden />}{t(listening ? u.stop : u.speak)}
              </button>
              {listening && <p role="status" className="font-semibold">{t(u.listening)}</p>}
              {options.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {options.map((o) => <button key={o.id} type="button" onClick={() => { stopAll(); give(o.label, o); }} className={`${big} border-2 border-primary/40 text-base`}>{o.label}</button>)}
                </div>
              )}
              <form onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { stopAll(); setHeard(typed); give(typed); } }} className="flex gap-2">
                <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={300} placeholder={t(u.typeHere)} aria-label={t(u.typeHere)} autoComplete="off" className="min-h-14 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3" />
                <button disabled={!typed.trim()} className={`${big} shrink-0 border-2 border-primary text-primary`}>{t(u.next)}</button>
              </form>
              {heard && <p className="text-sm"><span className="text-muted-foreground">{t(u.heard)}</span> “{heard}”</p>}
              {note && note !== t(cur.ask) && <p role="status" className="font-semibold text-destructive">{note}</p>}
              <div className="flex flex-wrap gap-2">
                {history.length > 0 && <button type="button" onClick={() => { stopAll(); back(); }} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><ArrowLeft aria-hidden className="h-4 w-4" />{t(u.back)}</button>}
                {cur.optional && <button type="button" onClick={() => { stopAll(); skip(); }} className="min-h-11 rounded-lg border px-3 font-semibold">{t(u.skip)}</button>}
                <button type="button" onClick={() => void begin(j)} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><RotateCcw aria-hidden className="h-4 w-4" />{t(u.startOver)}</button>
                <button type="button" onClick={() => { stopAll(); setJ(null); setNote(""); }} className="min-h-11 rounded-lg border px-3 font-semibold">{t(u.close)}</button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xl font-bold">{t(u.check)}</p>
              <ul className="space-y-1 rounded-lg bg-secondary p-3 text-lg">
                {j.review(draft, l).filter(Boolean).map((line, k) => <li key={k} className="break-words">{line}</li>)}
              </ul>
              <button type="button" onClick={() => say(j.review(draft, l).join(". "), false)} className="flex min-h-11 items-center gap-2 rounded-lg border px-3 font-semibold"><Volume2 aria-hidden className="h-5 w-5" />{t(u.readAloud)}</button>
              {j.tick && (
                <label className="flex items-start gap-3 rounded-lg border-2 border-primary/30 p-3 font-semibold">
                  <input type="checkbox" checked={tick} onChange={(e) => setTick(e.target.checked)} className="mt-1 h-6 w-6 shrink-0" />{t(j.tick)}
                </label>
              )}
              <button type="button" disabled={busy || (!!j.tick && !tick)} onClick={() => void doIt()} className={`${big} w-full bg-primary text-primary-foreground`}>{t(j.doIt)}</button>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { stopAll(); back(); }} disabled={!history.length} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold disabled:opacity-50"><ArrowLeft aria-hidden className="h-4 w-4" />{t(u.change)}</button>
                <button type="button" onClick={() => void begin(j)} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><RotateCcw aria-hidden className="h-4 w-4" />{t(u.startOver)}</button>
              </div>
              {note && note.startsWith(t(u.failed)) && <p role="alert" className="font-semibold text-destructive">{note}</p>}
            </>
          )}
        </section>
      )}
      <p className="text-xs text-muted-foreground">{t(u.privacy)}</p>
    </div>
  );
}
