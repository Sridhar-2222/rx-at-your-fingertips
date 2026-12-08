// Shared "tap and speak" input (browser speech recognition, same one-time online-speech choice as the other
// voice screens). Nothing is recorded or kept; only the recognised words come back.
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { deskUi } from "@/lib/voice-journeys";
import { hasNativeSpeech, nativeListen, nativeStop } from "@/lib/native-speech";

// ---------- speech (same one-time online-speech choice as the other voice screens) ----------
const ONLINE_KEY = "rxf-voice-online";
const readOnline = () => { try { return localStorage.getItem(ONLINE_KEY); } catch { return null; } };
type Rec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start(): void; abort(): void };
export function useListen(l: "en" | "te", onHeard: (s: string) => void, long = false) {
  const [listening, setListening] = useState(false);
  const [askOnline, setAskOnline] = useState(false);
  const [noMic, setNoMic] = useState(false);
  const rec = useRef<Rec | null>(null);
  useEffect(() => () => rec.current?.abort(), []);
  function listen() {
    if (readOnline() !== "yes") { setAskOnline(true); return; }
    if (hasNativeSpeech()) { // Android app: the phone's own recogniser (the web view has no speech API)
      setListening(true);
      void nativeListen(l).then((heard) => { setListening(false); if (heard === null) setNoMic(true); else if (heard) onHeard(heard); });
      return;
    }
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
  function stop() { rec.current?.abort(); void nativeStop(); setListening(false); }
  function allow(v: "yes" | "no") { try { localStorage.setItem(ONLINE_KEY, v); } catch { /* private mode */ } setAskOnline(false); if (v === "yes") listen(); }
  return { listen, stop, listening, askOnline, allow, noMic };
}
export function OnlineAsk({ v }: { v: ReturnType<typeof useListen> }) {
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

