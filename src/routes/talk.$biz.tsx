// Talk to a business by voice, linked from the WhatsApp bot (owner, 25 Nov 2026). Public, no sign-in.
// Speech → text and text → speech run in the phone's browser (free). Answers come from talk-desk.ts only.
import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Mic, Square, Phone } from "lucide-react";
import { answer, DESKS, type Lang } from "@/lib/talk-desk";

export const Route = createFileRoute("/talk/$biz")({
  head: () => ({ meta: [{ title: "Talk — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: TalkPage,
});

type Rec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start(): void; abort(): void };
type Line = { who: "you" | "desk"; text: string };

function speak(text: string, lang: Lang, onEnd: () => void) {
  const s = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!s) { onEnd(); return; }
  s.cancel();
  setTimeout(() => {
    const u = new SpeechSynthesisUtterance(text);
    const code = lang === "te" ? "te-IN" : "en-IN";
    const v = s.getVoices().find((x) => x.lang?.toLowerCase().startsWith(code.slice(0, 2)));
    if (v) u.voice = v;
    u.lang = code; u.rate = 0.95;
    u.onend = onEnd; u.onerror = onEnd;
    s.speak(u);
  }, 120);
}

function TalkPage() {
  const { biz } = Route.useParams();
  const desk = DESKS[biz.toLowerCase()];
  const [lang, setLang] = useState<Lang>("te");
  const [lines, setLines] = useState<Line[]>([]);
  const [state, setState] = useState<"idle" | "listening" | "speaking">("idle");
  const [noMic, setNoMic] = useState(false);
  const rec = useRef<Rec | null>(null);
  const live = useRef(false);

  useEffect(() => () => { live.current = false; rec.current?.abort(); window.speechSynthesis?.cancel(); }, []);

  if (!desk) {
    return (
      <main className="mx-auto max-w-md p-6 text-center">
        <p className="text-lg">This business is not available yet.</p>
        <Link to="/" className="mt-4 inline-block underline">Rx Fingertip</Link>
      </main>
    );
  }

  const d = desk;
  const say = (text: string, then?: () => void) => {
    setLines((l) => [...l, { who: "desk", text }]);
    setState("speaking");
    speak(text, lang, () => { setState("idle"); if (then) then(); });
  };

  function listen() {
    const w = window as Window & { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) { setNoMic(true); return; }
    rec.current?.abort();
    const r = new C(); rec.current = r;
    r.lang = lang === "te" ? "te-IN" : "en-IN"; r.continuous = false; r.interimResults = false;
    let got = false;
    r.onresult = (e) => {
      got = true;
      const heard = (e.results[0]?.[0]?.transcript ?? "").trim();
      if (!heard) return;
      setLines((l) => [...l, { who: "you", text: heard }]);
      const t = answer(d, heard);
      const text = t ? t.say[lang] : d.fallback[lang];
      const end = t?.id === "bye";
      say(text, () => { if (live.current && !end) listen(); else live.current = false; });
    };
    r.onerror = () => setState("idle");
    r.onend = () => { if (!got) { setState("idle"); live.current = false; } };
    try { r.start(); setState("listening"); } catch { setState("idle"); }
  }

  function start() {
    live.current = true;
    if (!lines.length) say(d.hello[lang], () => { if (live.current) listen(); });
    else listen();
  }
  function stop() { live.current = false; rec.current?.abort(); window.speechSynthesis?.cancel(); setState("idle"); }

  const te = lang === "te";
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 bg-background p-4">
      <header className="text-center">
        <p className="text-sm text-muted-foreground">Rx Fingertip</p>
        <h1 className="text-xl font-semibold">{desk.name[lang]}</h1>
      </header>
      <div className="grid grid-cols-2 gap-2">
        {(["te", "en"] as const).map((l) => (
          <button key={l} type="button" onClick={() => { stop(); setLang(l); }} className={`min-h-12 rounded-xl border-2 text-lg ${lang === l ? "border-primary bg-primary/10 font-semibold" : ""}`}>
            {l === "te" ? "తెలుగు" : "English"}
          </button>
        ))}
      </div>
      <div className="flex flex-col items-center gap-3 py-4">
        {state === "idle" ? (
          <button type="button" onClick={start} aria-label={te ? "మాట్లాడండి" : "Talk"} className="flex h-40 w-40 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Mic className="h-16 w-16" />
          </button>
        ) : (
          <button type="button" onClick={stop} aria-label={te ? "ఆపండి" : "Stop"} className={`flex h-40 w-40 items-center justify-center rounded-full ${state === "listening" ? "animate-pulse bg-emerald-500" : "bg-sky-500"} text-white`}>
            <Square className="h-14 w-14" />
          </button>
        )}
        <p className="text-lg">
          {state === "listening" ? (te ? "వింటున్నాను… మాట్లాడండి" : "Listening… speak now") : state === "speaking" ? (te ? "చెబుతున్నాను…" : "Speaking…") : (te ? "నొక్కి మాట్లాడండి" : "Tap and talk")}
        </p>
        {noMic && <p className="text-sm text-muted-foreground">{te ? "ఈ ఫోన్‌లో మైక్ పనిచేయడం లేదు. Chrome లో తెరవండి." : "The microphone does not work in this browser. Open in Chrome."}</p>}
      </div>
      <ol className="space-y-2">
        {lines.map((l, i) => (
          <li key={i} className={`rounded-2xl p-3 text-base ${l.who === "you" ? "ml-8 bg-emerald-50" : "mr-8 bg-secondary"}`}>{l.text}</li>
        ))}
      </ol>
      <a href="tel:108" className="mt-auto flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-red-300 text-lg text-red-700">
        <Phone className="h-5 w-5" /> {te ? "ఎమర్జెన్సీ: 108" : "Emergency: 108"}
      </a>
      <p className="text-center text-xs text-muted-foreground">{te ? "మీ మాటలు దాచబడవు. ఇది డెమో." : "Nothing you say is saved. This is a demo."}</p>
    </main>
  );
}
