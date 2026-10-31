import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mic, Search } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { googleSearchUrl, isVoiceLang, speechLang, VERTICALS, VOICE_LANGS, wsUi, type Vertical, type VoiceLang } from "@/lib/web-search";

type Recognition = {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start: () => void; stop: () => void;
};
function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Home-page search: type or speak (Telugu/English), pick a vertical, results open on Google in a new tab. */
export function WebSearch() {
  const { t, lang } = useLang();
  const [q, setQ] = useState("");
  const [vertical, setVertical] = useState<Vertical>("all");
  const [listening, setListening] = useState(false);
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  const rec = useRef<Recognition | null>(null);
  // Mic language: last choice on this phone, else the app language.
  const [voice, setVoice] = useState<VoiceLang>(() => speechLang(lang === "te" ? "te" : "en"));
  useEffect(() => {
    try {
      const v = localStorage.getItem("rxf-voice-lang");
      if (isVoiceLang(v)) setVoice(v);
    } catch {
      // storage blocked
    }
  }, []);
  function pickVoice(v: VoiceLang) {
    setVoice(v);
    try {
      localStorage.setItem("rxf-voice-lang", v);
    } catch {
      // storage blocked
    }
  }
  useEffect(() => () => rec.current?.stop(), []);

  // Typed search (a tap) opens a new tab. After speaking there is no tap, and phones block new tabs then,
  // so voice results open in the same tab; the back button returns to Fingertip.
  function go(text: string, sameTab = false) {
    const url = googleSearchUrl(text, vertical);
    if (!url) return;
    if (sameTab) window.location.assign(url);
    else window.open(url, "_blank", "noopener,noreferrer");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    go(q);
  }
  function listen() {
    const R = getRecognition();
    if (!R) return setMsg(wsUi.noVoice);
    if (listening) return rec.current?.stop();
    const r = new R();
    r.lang = voice;
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript ?? "";
      setQ(text);
      if (text.trim()) go(text, true);
    };
    r.onerror = () => setMsg(wsUi.voiceFailed);
    r.onend = () => setListening(false);
    rec.current = r;
    setMsg(null);
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
      setMsg(wsUi.voiceFailed);
    }
  }

  return (
    <form role="search" onSubmit={submit} className="mt-6 max-w-2xl space-y-2">
      <label className="sr-only" htmlFor="web-search">{t(wsUi.label)}</label>
      <div className="flex items-center gap-2 rounded-xl bg-background p-1.5 text-foreground">
        <Search className="ml-2 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
        <input
          id="web-search" type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={t(wsUi.placeholder)} className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none"
        />
        <button type="button" onClick={listen} aria-label={t(wsUi.mic)} aria-pressed={listening}
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg ${listening ? "animate-pulse bg-destructive text-destructive-foreground" : "bg-secondary text-primary"}`}>
          <Mic className="h-6 w-6" aria-hidden />
        </button>
        <button type="submit" className="min-h-12 shrink-0 rounded-lg bg-accent px-4 font-bold text-accent-foreground">{t(wsUi.search)}</button>
      </div>
      <p className="text-sm font-semibold">🎙️ {t(wsUi.voiceLang)}</p>
      <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label={t(wsUi.voiceLang)}>
        {VOICE_LANGS.map((l) => (
          <button key={l.code} type="button" aria-pressed={voice === l.code} onClick={() => pickVoice(l.code)}
            className={`min-h-10 shrink-0 rounded-full border-2 px-3 text-sm font-semibold ${voice === l.code ? "border-accent bg-accent text-accent-foreground" : "border-primary-foreground/40"}`}>
            {l.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t(wsUi.label)}>
        {VERTICALS.map((v) => (
          <button key={v.id} type="button" aria-pressed={vertical === v.id} onClick={() => setVertical(v.id)}
            className={`min-h-10 shrink-0 rounded-full border-2 px-3 text-sm font-semibold ${vertical === v.id ? "border-accent bg-accent text-accent-foreground" : "border-primary-foreground/40"}`}>
            {t(v.label)}
          </button>
        ))}
      </div>
      {listening && <p role="status" className="text-sm font-semibold text-accent">🎙️ {t(wsUi.listening)}</p>}
      {msg && <p role="alert" className="text-sm font-semibold">{t(msg)}</p>}
      <p className="text-xs opacity-80">{t(wsUi.note)}</p>
    </form>
  );
}
