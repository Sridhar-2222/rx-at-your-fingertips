import { createFileRoute } from "@tanstack/react-router";
// Bedtime stories (Life → Grandparents): big readable text, Telugu + English, read aloud by the phone's own voice.
// Nothing is saved, recorded or sent.
import { useEffect, useRef, useState } from "react";
import { RoleShell } from "@/components/role/role-shell";
import { STORIES, speakText, type Story } from "@/lib/stories";

export const Route = createFileRoute("/life_/stories")({
  head: () => ({ meta: [{ title: "నిద్ర కథలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});

function Page() {
  const [open, setOpen] = useState<Story | null>(null);
  const [big, setBig] = useState(false);
  const [playing, setPlaying] = useState<"te" | "en" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const live = useRef(0);
  const stop = () => { live.current++; try { window.speechSynthesis?.cancel(); } catch { /* none */ } setPlaying(null); };
  useEffect(() => stop, []);
  const play = (lang: "te" | "en") => {
    const s = window.speechSynthesis;
    if (!open || !s) { setNote("ఈ ఫోన్‌లో చదివే వాయిస్ లేదు · No voice on this phone — read it yourself"); return; }
    stop(); setNote(null);
    const id = ++live.current;
    const v = s.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang));
    if (!v && lang === "te") setNote("తెలుగు వాయిస్ లేదు. ఫోన్ సెట్టింగ్స్‌లో తెలుగు వాయిస్ ఉంచుకోండి · No Telugu voice on this phone");
    const u = new SpeechSynthesisUtterance(speakText(open, lang));
    if (v) u.voice = v; u.lang = v?.lang ?? (lang === "te" ? "te-IN" : "en-IN"); u.rate = 0.85;
    u.onend = () => { if (live.current === id) setPlaying(null); };
    s.speak(u); setPlaying(lang);
  };
  const btn = "min-h-14 w-full rounded-2xl text-lg font-bold";
  if (!open) {
    return (
      <RoleShell role="life" title={{ te: "నిద్ర కథలు", en: "Bedtime stories" }} guide="ఒక కథ ఎంచుకోండి. చదివి వినిపించండి లేదా ఫోన్ చదువుతుంది.">
        {STORIES.map((s) => (
          <button key={s.id} type="button" onClick={() => setOpen(s)} className="flex min-h-20 w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-sm">
            <span className="text-4xl" aria-hidden>{s.icon}</span>
            <span><b className="block text-xl leading-tight">{s.te}</b><span className="text-sm opacity-75">{s.en}</span></span>
          </button>
        ))}
        <p className="text-sm opacity-70">కథలు ఈ పేజీ కోసం రాసినవి · Original stories. Nothing is saved or sent.</p>
      </RoleShell>
    );
  }
  return (
    <RoleShell role="life" title={{ te: open.te, en: open.en }} guide={speakText(open, "te")}>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => (playing === "te" ? stop() : play("te"))} className={btn} style={{ background: "#f4a261", color: "#2f1420" }}>{playing === "te" ? "ఆపు · Stop" : "చదువు · Telugu"}</button>
        <button type="button" onClick={() => (playing === "en" ? stop() : play("en"))} className={btn} style={{ background: "#fff", border: "2px solid #f4a261" }}>{playing === "en" ? "ఆపు · Stop" : "English"}</button>
      </div>
      {note && <p role="status" className="rounded-2xl bg-white p-3 font-semibold">{note}</p>}
      <article className="space-y-4 rounded-3xl bg-white p-5" style={{ fontSize: big ? 26 : 20, lineHeight: 1.5 }}>
        {open.lines.map((l, i) => (<p key={i}><b>{l.te}</b><br /><span className="opacity-70" style={{ fontSize: "0.8em" }}>{l.en}</span></p>))}
        <p className="text-center text-2xl" aria-hidden>🌙 శుభ రాత్రి · Good night</p>
      </article>
      <button type="button" onClick={() => setBig(!big)} aria-pressed={big} className={`${btn} border-2 bg-white`}>{big ? "చిన్న అక్షరాలు · Smaller text" : "పెద్ద అక్షరాలు · Bigger text"}</button>
      <button type="button" onClick={() => { stop(); setOpen(null); }} className={`${btn} bg-white shadow-sm`}>‹ మరో కథ · Another story</button>
    </RoleShell>
  );
}
