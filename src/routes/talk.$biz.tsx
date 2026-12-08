// Talk to a business by voice, linked from the WhatsApp bot (owner, 25 Nov 2026). Public, no sign-in.
// Speech → text and text → speech run in the phone's browser (free). Answers come from talk-desk.ts only.
import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Mic, Square, Phone } from "lucide-react";
import { answer, DESKS, type Desk, type Lang } from "@/lib/talk-desk";
import { supabase } from "@/integrations/supabase/client";
import { CALLBACK, checkCallback, deskFromKb, type BizRead } from "@/lib/talk-biz";
import { bizExecOn, liveWords } from "@/lib/biz-exec/flags";
import { LiveCall } from "@/components/biz-exec/live-call";

const ENV = import.meta.env as unknown as Record<string, unknown>;
// Live call button: shown when the business has live calls ON in the database (liveFlag). Before that field exists,
// only the words in VITE_LIVE_WORDS (the demo pages); a VITE_BIZ_EXEC=on build shows it everywhere (local checks).
const LIVE_ALL = bizExecOn(ENV);
const LIVE_WORDS = liveWords(ENV["VITE_LIVE_WORDS"]);

type Rpc = { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }> };
const rpc = () => supabase as unknown as Rpc;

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
  const word = biz.toLowerCase();
  const [desk, setDesk] = useState<Desk | null | undefined>(DESKS[word] ?? undefined);
  const [liveFlag, setLiveFlag] = useState<boolean | undefined>(undefined); // bz_businesses.live_voice
  useEffect(() => {
    if (DESKS[word]) return;
    let alive = true;
    rpc().rpc("biz_talk_read", { p_word: word }).then(({ data }) => {
      if (!alive) return;
      const r = data as BizRead | null;
      setDesk(r && r.name ? deskFromKb(word, r) : null);
      setLiveFlag(typeof r?.live === "boolean" ? r.live : undefined);
    }).catch(() => alive && setDesk(null));
    return () => { alive = false; };
  }, [word]);
  const [lang, setLang] = useState<Lang>("te");
  const [lines, setLines] = useState<Line[]>([]);
  const [state, setState] = useState<"idle" | "listening" | "speaking">("idle");
  const [noMic, setNoMic] = useState(false);
  const [showCb, setShowCb] = useState(false);
  const rec = useRef<Rec | null>(null);
  const live = useRef(false);

  useEffect(() => () => { live.current = false; rec.current?.abort(); window.speechSynthesis?.cancel(); }, []);

  if (desk === undefined) {
    return <main className="mx-auto max-w-md p-6 text-center"><p className="text-lg">…</p></main>;
  }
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
      const wantsCb = !t && CALLBACK.test(heard);
      if (wantsCb) setShowCb(true);
      const text = wantsCb ? (lang === "te" ? "దయచేసి కింద పేరు, నంబర్ నింపండి." : "Please fill your name and number below.") : t ? t.say[lang] : d.fallback[lang];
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
      {(LIVE_ALL || liveFlag === true || (liveFlag === undefined && LIVE_WORDS.has(word))) && word !== "hdemo" && <LiveCall word={word} te={te} onStart={stop} />}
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
      {word !== "hdemo" && <CallbackCard word={word} lang={lang} open={showCb} onOpen={() => setShowCb(true)} />}
      <a href="tel:108" className="mt-auto flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-red-300 text-lg text-red-700">
        <Phone className="h-5 w-5" /> {te ? "ఎమర్జెన్సీ: 108" : "Emergency: 108"}
      </a>
      <p className="text-center text-xs text-muted-foreground">{word === "hdemo" ? (te ? "మీ మాటలు దాచబడవు. ఇది డెమో." : "Nothing you say is saved. This is a demo.") : (te ? "మీ మాటలు దాచబడవు. కాల్ బ్యాక్ కోసం మీరు ఇచ్చిన పేరు, నంబర్ మాత్రమే ఈ వ్యాపారానికి వెళ్తాయి. ఆరోగ్య వివరాలు రాయవద్దు." : "Nothing you say is saved. Only the name and number you give for a callback go to this business. Please do not write health details.")}</p>
    </main>
  );
}

function CallbackCard({ word, lang, open, onOpen }: { word: string; lang: Lang; open: boolean; onOpen: () => void }) {
  const te = lang === "te";
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!open) {
    return <button type="button" onClick={onOpen} className="min-h-12 rounded-xl border-2 text-lg">{te ? "కాల్ బ్యాక్ కావాలి" : "Request a callback"}</button>;
  }
  if (done) return <p className="rounded-2xl bg-emerald-50 p-4 text-lg">{te ? "ధన్యవాదాలు. మేము మీకు కాల్ చేస్తాము." : "Thank you. We will call you back."}</p>;
  async function send() {
    const c = checkCallback(name, address, phone);
    if (!c.ok) {
      setMsg(c.why === "health" ? (te ? "ఆరోగ్య వివరాలు రాయవద్దు." : "Please do not write health details.") : c.why === "name" ? (te ? "పేరు రాయండి." : "Please write your name.") : (te ? "10 అంకెల నంబర్ రాయండి." : "Please write a 10-digit number."));
      return;
    }
    setBusy(true);
    const { data, error } = await rpc().rpc("biz_talk_callback", { p_word: word, p_name: c.name, p_address: c.address, p_phone: c.phone });
    setBusy(false);
    if (!error && (data as { ok?: boolean } | null)?.ok) { setDone(true); return; }
    setMsg(te ? "ఇప్పుడు పంపలేకపోయాం. కొంచెం తర్వాత ప్రయత్నించండి." : "Could not send now. Please try again later.");
  }
  const input = "min-h-12 w-full rounded-xl border-2 px-3 text-lg";
  return (
    <section className="space-y-2 rounded-2xl border-2 p-3">
      <h2 className="text-lg font-semibold">{te ? "కాల్ బ్యాక్ కోసం" : "For a callback"}</h2>
      <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={te ? "మీ పేరు" : "Your name"} maxLength={60} />
      <input className={input} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={te ? "చిరునామా (ఐచ్ఛికం)" : "Address (optional)"} maxLength={120} />
      <input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={te ? "కాల్ చేయాల్సిన నంబర్" : "Number to call"} inputMode="tel" maxLength={16} />
      {msg && <p className="text-base text-red-700">{msg}</p>}
      <button type="button" disabled={busy} onClick={send} className="min-h-12 w-full rounded-xl bg-primary text-lg text-primary-foreground disabled:opacity-60">{te ? "పంపండి" : "Send"}</button>
    </section>
  );
}
