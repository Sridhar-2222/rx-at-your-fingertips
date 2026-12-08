// Kids creative playground screens: Make & do home, mission flow (choose → do → capture or paint → explain → share),
// gallery with private family appreciation, and challenges set by grown-ups. Everything stays on this phone.
// Grown-up check (a small sum) guards: outdoor / camera / experiment / stage missions, every share, family appreciation,
// setting challenges and deleting. No points or timers.
import { useEffect, useMemo, useRef, useState } from "react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import { dayNo, KIDS_SHELF } from "@/lib/kids-corner";
import {
  ACTIVITIES, activityOf, addChallenge, addHeart, addReply, CHALLENGES_KEY, dropMeta, explainProblem, FAMILY, finishChallenge, GALLERY_KEY, gateOk, gateSum,
  HEARTS, KIDS_CREATIONS, missionById, missionOf, readChallenges, readGallery, SUP_TEXT, withMeta, type Activity, type ActivityId, type Challenge, type Gallery, type Mission, type Sup,
} from "@/lib/kids-create";
import { addPapers, getPaper, kindOf, listPapers, removePaper, type PaperInfo } from "@/lib/phone-papers";
import { bigBtn } from "./kids-games";
import { PaintStudio } from "./paint-studio";

void KIDS_SHELF;
const read = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { window.localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const card = "rounded-3xl border-4 border-white p-4 shadow-md";

// ---------- helpers ----------
function useRecorder() {
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [err, setErr] = useState(false);
  const chunks = useRef<Blob[]>([]);
  const done = useRef<((b: Blob | null) => void) | null>(null);
  const timer = useRef<number | null>(null);
  const start = async () => {
    setErr(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream); chunks.current = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((x) => x.stop()); if (timer.current) window.clearTimeout(timer.current);
        const type = (r.mimeType || "audio/webm").split(";")[0]!;
        setRec(null); done.current?.(chunks.current.length ? new Blob(chunks.current, { type: type.startsWith("audio/") ? type : "audio/webm" }) : null);
      };
      r.start(); setRec(r);
      timer.current = window.setTimeout(() => { if (r.state === "recording") r.stop(); }, 60_000);
    } catch { setErr(true); }
  };
  const stop = () => new Promise<Blob | null>((ok) => { if (!rec) { ok(null); return; } done.current = ok; rec.stop(); });
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  return { recording: !!rec, start, stop, err };
}
const audioFile = (b: Blob, name: string) => new File([b], `${name}.${b.type.includes("mp4") ? "m4a" : b.type.includes("ogg") ? "ogg" : "webm"}`, { type: b.type });

function useUrl(blob: Blob | null | undefined, type?: string) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { if (!blob) { setUrl(null); return; } const u = URL.createObjectURL(type ? new Blob([blob], { type }) : blob); setUrl(u); return () => URL.revokeObjectURL(u); }, [blob, type]);
  return url;
}

/** The grown-up check: a small sum; a wrong answer gives a new sum. */
export function ParentGate({ reason, onOk, onCancel }: { reason: string; onOk: () => void; onCancel: () => void }) {
  const { t } = useLang();
  const [seed, setSeed] = useState(() => 1 + Math.floor(Math.random() * 40));
  const [typed, setTyped] = useState("");
  const [bad, setBad] = useState(false);
  const s = gateSum(seed);
  return (
    <form className={`${card} space-y-3 bg-violet-100`} onSubmit={(e) => { e.preventDefault(); if (gateOk(typed, seed)) onOk(); else { setBad(true); setTyped(""); setSeed((x) => x + 7); } }}>
      <p className="text-xl font-extrabold text-violet-950">👨‍👩‍👧 {t({ te: "ఇది పెద్దవాళ్ల కోసం", en: "This one is for a grown-up" })}</p>
      <p className="text-base font-bold text-violet-900">{reason}</p>
      <label className="block font-extrabold text-violet-950">{s.a} + {s.b} × {s.c} = ?
        <input inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, 4))} className="mt-1 min-h-14 w-full rounded-2xl border-2 border-violet-300 bg-white px-3 text-center text-2xl" aria-label="answer" />
      </label>
      {bad && <p role="alert" className="font-bold text-rose-700">{t({ te: "మళ్ళీ చూడండి", en: "Try the new sum" })}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="submit" className="min-h-12 rounded-2xl bg-violet-600 text-lg font-extrabold text-white">{t({ te: "సరే", en: "OK" })}</button>
        <button type="button" onClick={onCancel} className="min-h-12 rounded-2xl bg-white text-lg font-extrabold text-violet-900">{t({ te: "వద్దు", en: "Cancel" })}</button>
      </div>
    </form>
  );
}

async function shareCreation(files: File[], text: string): Promise<string> {
  try {
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.share && nav.canShare?.({ files })) { await nav.share({ files, text }); return "shared"; }
    if (nav.share) { await nav.share({ text }); return "shared-text"; }
  } catch { return "cancelled"; }
  for (const f of files) { const u = URL.createObjectURL(f); const a = document.createElement("a"); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  return "downloaded";
}

// ---------- Make & do home ----------
export type CreateTarget = { s: "paint" } | { s: "mission"; id: string; challenge?: string } | { s: "gallery" };
export function CreateHome({ onOpen, onHome }: { onOpen: (t: CreateTarget) => void; onHome: () => void }) {
  const { t } = useLang();
  const today = missionOf(dayNo());
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [gate, setGate] = useState(false);
  const [adding, setAdding] = useState(false);
  useEffect(() => setChallenges(readChallenges(read(CHALLENGES_KEY))), []);
  const open = challenges.filter((c) => !c.done);
  const tile = "flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl p-3 text-center text-lg font-extrabold text-white shadow-md active:scale-[0.98]";
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => onOpen({ s: "mission", id: today.m.id })} className={`${card} block w-full text-left`} style={{ background: `linear-gradient(135deg, ${today.act.color}, #d946ef)`, color: "#fff" }}>
        <span className="text-sm font-bold opacity-90">{t({ te: "ఈ రోజు మిషన్", en: "Today's mission" })}</span>
        <span className="mt-1 flex items-center gap-3"><span className="text-5xl" aria-hidden>{today.act.icon}</span><span className="text-xl font-extrabold leading-snug">{t(today.m.text)}</span></span>
      </button>
      {open.map((c) => (
        <button key={c.id} type="button" onClick={() => onOpen({ s: "mission", id: "pnt-1", challenge: c.id })} className={`${card} block w-full bg-rose-100 text-left text-rose-950`}>
          <span className="text-sm font-bold">💌 {t(FAMILY[c.who]!)} {t({ te: "ఇచ్చిన సవాలు", en: "set you a challenge" })}</span>
          <span className="mt-1 block text-lg font-extrabold">{c.text}</span>
        </button>
      ))}
      <div className="grid grid-cols-2 gap-3">
        {ACTIVITIES.map((a) => (
          <button key={a.id} type="button" className={tile} style={{ background: a.color }} onClick={() => onOpen(a.id === "paint" ? { s: "paint" } : { s: "mission", id: a.missions[Math.abs(dayNo()) % a.missions.length]!.id })}>
            <span className="text-5xl" aria-hidden>{a.icon}</span><span>{t(a.name)}</span>
          </button>
        ))}
        <button type="button" className={`${tile} col-span-2`} style={{ background: "linear-gradient(135deg,#10b981,#2563ff)" }} onClick={() => onOpen({ s: "gallery" })}><span className="text-5xl" aria-hidden>🖼️</span><span>{t({ te: "నా గ్యాలరీ", en: "My gallery" })}</span></button>
      </div>
      {!gate && !adding && <button type="button" onClick={() => setGate(true)} className="mx-auto block min-h-12 rounded-full bg-white px-5 font-bold text-violet-900 shadow-sm">👨‍👩‍👧 {t({ te: "పెద్దలు సవాలు ఇవ్వండి", en: "Grown-ups: set a challenge" })}</button>}
      {gate && <ParentGate reason={t({ te: "కుటుంబ సవాలు ఇవ్వడానికి", en: "To set a family challenge" })} onOk={() => { setGate(false); setAdding(true); }} onCancel={() => setGate(false)} />}
      {adding && <ChallengeForm onDone={(list) => { setChallenges(list); setAdding(false); }} />}
      <button type="button" onClick={onHome} className="mx-auto block min-h-11 px-4 font-bold text-slate-600 underline">{t({ te: "హోమ్", en: "Home" })}</button>
    </div>
  );
}

function ChallengeForm({ onDone }: { onDone: (l: Challenge[]) => void }) {
  const { t } = useLang();
  const [who, setWho] = useState(2);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const save = () => {
    const r = addChallenge(readChallenges(read(CHALLENGES_KEY)), who, text);
    if (r.error) { setErr(r.error); return; }
    write(CHALLENGES_KEY, JSON.stringify(r.list)); onDone(r.list);
  };
  return (
    <div className={`${card} space-y-3 bg-white`}>
      <p className="text-lg font-extrabold">{t({ te: "ఎవరు ఇస్తున్నారు?", en: "Who is setting it?" })}</p>
      <div className="flex flex-wrap gap-2">{FAMILY.map((f, i) => <button key={i} type="button" aria-pressed={who === i} onClick={() => setWho(i)} className={`min-h-11 rounded-full px-4 font-bold ${who === i ? "bg-violet-600 text-white" : "bg-violet-100 text-violet-900"}`}>{t(f)}</button>)}</div>
      <label className="block font-bold">{t({ te: "సవాలు (ఉదా: చెట్టు బొమ్మ గీసి చూపించు)", en: "The challenge (e.g. paint a tree and show us)" })}
        <textarea value={text} maxLength={160} rows={2} onChange={(e) => setText(e.target.value)} className="mt-1 w-full rounded-2xl border-2 border-violet-200 p-3 text-lg" />
      </label>
      {err && <p role="alert" className="font-bold text-rose-700">{err === "private" ? t({ te: "ఫోన్ నంబర్లు, లింకులు వద్దు", en: "No phone numbers or links" }) : err === "many" ? t({ te: "5 సవాళ్లు వేచి ఉన్నాయి", en: "5 challenges are waiting" }) : t({ te: "ఒక చిన్న సవాలు రాయండి", en: "Write a short challenge" })}</p>}
      <button type="button" onClick={save} className="min-h-12 w-full rounded-2xl bg-emerald-500 text-lg font-extrabold text-white">{t({ te: "పంపండి", en: "Give it" })}</button>
    </div>
  );
}

// ---------- Paint (standalone) ----------
export function PaintScreen({ onSaved, onHome }: { onSaved: () => void; onHome: () => void }) {
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(false);
  const save = async (blob: Blob) => {
    setSaving(true); setErr(false);
    try {
      const r = await addPapers(KIDS_CREATIONS, [new File([blob], `paint-${Date.now()}.png`, { type: "image/png" })], { category: "paint" });
      const id = r.ids[0]; if (!id) throw new Error("full");
      write(GALLERY_KEY, JSON.stringify(withMeta(readGallery(read(GALLERY_KEY)), id, { act: "paint", hearts: [], replies: [], at: Date.now() })));
      onSaved();
    } catch { setErr(true); } finally { setSaving(false); }
  };
  const { t } = useLang();
  return (<div className="space-y-3"><PaintStudio onSave={(b) => void save(b)} saving={saving} onHome={onHome} />{err && <p role="alert" className="text-center font-bold text-rose-700">{t({ te: "ఫోన్‌లో చోటు లేదు", en: "No room on this phone" })}</p>}</div>);
}

// ---------- Mission flow ----------
type Step = "read" | "do" | "capture" | "explain" | "done";
const STEPS: { id: Step; icon: string; te: string; en: string }[] = [
  { id: "read", icon: "🎯", te: "ఎంచుకో", en: "Choose" }, { id: "do", icon: "🏃", te: "చెయ్యి", en: "Do it" },
  { id: "capture", icon: "📷", te: "తీయి", en: "Capture" }, { id: "explain", icon: "🗣️", te: "చెప్పు", en: "Explain" }, { id: "done", icon: "💌", te: "చూపించు", en: "Share" },
];

export function MissionFlow({ missionId, challengeId, onGallery, onHome }: { missionId: string; challengeId?: string | undefined; onGallery: () => void; onHome: () => void }) {
  const { t } = useLang();
  const found = useMemo(() => missionById(missionId) ?? missionOf(0), [missionId]);
  const challenge = useMemo(() => (challengeId ? readChallenges(read(CHALLENGES_KEY)).find((c) => c.id === challengeId) ?? null : null), [challengeId]);
  const act: Activity = found.act, mission: Mission = found.m;
  const [step, setStep] = useState<Step>("read");
  const [gate, setGate] = useState<null | "start" | "share">(mission.sup ? "start" : null);
  const [file, setFile] = useState<File | null>(null);
  const [explain, setExplain] = useState("");
  const [narr, setNarr] = useState<Blob | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [painting, setPainting] = useState(false);
  const rec = useRecorder();
  const dict = useListen("te", (s) => setExplain((o) => (o ? `${o} ${s}` : s).slice(0, 300)));
  const preview = useUrl(file);
  const narrUrl = useUrl(narr);
  const started = !mission.sup || gate !== "start";

  const pick = (accept: string, cap: boolean) => { const i = document.createElement("input"); i.type = "file"; i.accept = accept; if (cap) i.setAttribute("capture", "environment"); i.onchange = () => { const f = i.files?.[0]; if (f) { setFile(f); setStep("explain"); } }; i.click(); };
  const stopNarr = async () => { const b = await rec.stop(); if (b) setNarr(b); };
  const save = async () => {
    if (!file) return; const bad = explainProblem(explain); if (bad) { setNote(bad === "long" ? t({ te: "కొంచెం చిన్నగా చెప్పు", en: "Make it shorter" }) : t({ te: "ఫోన్ నంబర్లు, లింకులు వద్దు", en: "No phone numbers or links" })); return; }
    setBusy(true); setNote(null);
    try {
      const r = await addPapers(KIDS_CREATIONS, [file], { category: act.id });
      const id = r.ids[0]; if (!id) throw new Error("refused");
      let nid: string | undefined;
      if (narr) { const n = await addPapers(KIDS_CREATIONS, [audioFile(narr, `narration-${id.slice(0, 6)}`)], { category: `n:${id}` }); nid = n.ids[0]; }
      const meta = { act: act.id as ActivityId, mission: mission.id, hearts: [], replies: [], at: Date.now(), ...(explain.trim() ? { explain: explain.trim() } : {}), ...(nid ? { narration: nid } : {}) };
      write(GALLERY_KEY, JSON.stringify(withMeta(readGallery(read(GALLERY_KEY)), id, meta)));
      if (challenge) write(CHALLENGES_KEY, JSON.stringify(finishChallenge(readChallenges(read(CHALLENGES_KEY)), challenge.id)));
      setSaved(id); setStep("done");
    } catch { setNote(t({ te: "ఫోన్‌లో దాచలేకపోయాం", en: "Could not keep it on this phone" })); } finally { setBusy(false); }
  };
  const doShare = async () => {
    if (!file) return; const files = [file]; if (narr) files.push(audioFile(narr, "narration"));
    const how = await shareCreation(files, `${t(act.name)} · ${explain || t(mission.text)}`);
    setNote(how === "downloaded" ? t({ te: "ఫైళ్లు ఫోన్‌లో దిగుమతి అయ్యాయి", en: "Files saved to this phone" }) : null); setGate(null);
  };
  const idx = STEPS.findIndex((x) => x.id === step);

  if (painting) return <PaintStudio saving={false} onHome={() => setPainting(false)} onSave={(b) => { setFile(new File([b], `paint-${Date.now()}.png`, { type: "image/png" })); setPainting(false); setStep("explain"); }} />;
  return (
    <div className="space-y-4">
      <ol className="flex items-center justify-between gap-1" aria-label="Steps">
        {STEPS.map((x, i) => <li key={x.id} aria-current={i === idx ? "step" : undefined} className={`flex flex-1 flex-col items-center rounded-2xl py-1 text-xs font-bold ${i === idx ? "bg-violet-600 text-white" : i < idx ? "bg-emerald-100 text-emerald-900" : "bg-white text-slate-500"}`}><span className="text-xl" aria-hidden>{x.icon}</span>{t({ te: x.te, en: x.en })}</li>)}
      </ol>
      <div className={`${card} bg-white`} style={{ borderColor: act.color }}>
        <p className="flex items-center gap-2 text-lg font-extrabold" style={{ color: act.color }}><span className="text-4xl" aria-hidden>{act.icon}</span>{t(act.name)}</p>
        <p className="mt-2 text-xl font-extrabold leading-snug text-slate-900">{challenge ? challenge.text : t(mission.text)}</p>
        {mission.sup && <p className="mt-2 rounded-2xl bg-violet-50 p-2 text-sm font-bold text-violet-900">👨‍👩‍👧 {t(SUP_TEXT[mission.sup as Sup])}</p>}
      </div>

      {gate === "start" && <ParentGate reason={t(SUP_TEXT[mission.sup as Sup])} onOk={() => setGate(null)} onCancel={onHome} />}
      {gate === "share" && <ParentGate reason={t({ te: "కుటుంబానికి పంపడానికి", en: "To send this to family" })} onOk={() => void doShare()} onCancel={() => setGate(null)} />}

      {started && step === "read" && <button type="button" onClick={() => setStep("do")} className={`${bigBtn} w-full bg-violet-600 text-white`}>🏃 {t({ te: "నేను చేస్తాను!", en: "I will do it!" })}</button>}
      {started && step === "do" && (
        <div className="space-y-3">
          <p className="text-center text-2xl font-extrabold text-violet-900">{t({ te: "ఇప్పుడు నిజంగా చెయ్యి! ఫోన్ పక్కన పెట్టు.", en: "Now really do it! Put the phone down." })}</p>
          <button type="button" onClick={() => setStep("capture")} className={`${bigBtn} w-full bg-emerald-500 text-white`}>✅ {t({ te: "చేశాను!", en: "I did it!" })}</button>
        </div>
      )}
      {started && step === "capture" && (
        <div className="grid grid-cols-1 gap-3">
          {mission.capture.includes("photo") && <button type="button" onClick={() => pick("image/*", true)} className={`${bigBtn} bg-blue-600 text-white`}>📷 {t({ te: "ఫోటో తీయి", en: "Take a photo" })}</button>}
          {mission.capture.includes("video") && <button type="button" onClick={() => pick("video/*", true)} className={`${bigBtn} bg-fuchsia-600 text-white`}>🎬 {t({ te: "వీడియో తీయి", en: "Record a video" })}</button>}
          {mission.capture.includes("paint") && <button type="button" onClick={() => setPainting(true)} className={`${bigBtn} bg-violet-600 text-white`}>🎨 {t({ te: "గీయి", en: "Paint it" })}</button>}
          <button type="button" onClick={() => pick("image/*", false)} className="min-h-11 text-center font-bold text-slate-600 underline">{t({ te: "గ్యాలరీ నుంచి ఎంచుకో", en: "Choose from the phone's photos" })}</button>
        </div>
      )}
      {started && (step === "explain" || step === "done") && preview && file && (file.type.startsWith("video/") ? <video src={preview} controls playsInline className="w-full rounded-3xl bg-black" /> : <img src={preview} alt="" className="w-full rounded-3xl border-4 border-white shadow-md" />)}
      {started && step === "explain" && (
        <div className={`${card} space-y-3 bg-white`}>
          <p className="text-xl font-extrabold">{t({ te: "నువ్వు ఏం చేశావో చెప్పు", en: "Tell us what you did" })}</p>
          {rec.recording
            ? <button type="button" onClick={() => void stopNarr()} className={`${bigBtn} w-full bg-rose-600 text-white`}>⏹️ {t({ te: "ఆపు", en: "Stop" })}</button>
            : <button type="button" onClick={() => void rec.start()} className={`${bigBtn} w-full bg-blue-600 text-white`}>🎙️ {t({ te: "గొంతుతో చెప్పు", en: "Say it with your voice" })}</button>}
          {rec.err && <p role="alert" className="font-bold text-rose-700">{t({ te: "మైక్ అనుమతి ఇవ్వండి", en: "Please allow the microphone" })}</p>}
          {narrUrl && <audio src={narrUrl} controls className="w-full" />}
          <textarea value={explain} maxLength={300} rows={2} onChange={(e) => setExplain(e.target.value)} placeholder={t({ te: "లేదా ఇక్కడ రాయి", en: "or write here" })} aria-label="explain" className="w-full rounded-2xl border-2 border-violet-200 p-3 text-lg" />
          <button type="button" onClick={() => (dict.listening ? dict.stop() : dict.listen())} className={`min-h-12 w-full rounded-2xl text-lg font-extrabold ${dict.listening ? "bg-fuchsia-600 text-white" : "bg-fuchsia-100 text-fuchsia-900"}`}>🎤 {t({ te: "తెలుగులో చెప్పి రాయి", en: "Speak to type" })}</button>
          <OnlineAsk v={dict} />
          {note && <p role="alert" className="font-bold text-rose-700">{note}</p>}
          <button type="button" disabled={busy} onClick={() => void save()} className={`${bigBtn} w-full bg-emerald-500 text-white disabled:opacity-50`}>💾 {t({ te: "నా గ్యాలరీలో దాచు", en: "Keep in my gallery" })}</button>
        </div>
      )}
      {started && step === "done" && (
        <div className={`${card} space-y-3 bg-emerald-100 text-center`}>
          <p className="text-5xl" aria-hidden>🎉</p>
          <p className="text-2xl font-extrabold text-emerald-900">{t({ te: "భలే! గ్యాలరీలో దాచాను", en: "Wonderful! Kept in your gallery" })}</p>
          {narrUrl && <audio src={narrUrl} controls className="w-full" />}
          {note && <p role="status" className="font-bold">{note}</p>}
          <button type="button" onClick={() => setGate("share")} className={`${bigBtn} w-full bg-fuchsia-600 text-white`}>💌 {t({ te: "కుటుంబానికి చూపించు", en: "Show my family" })}</button>
          <button type="button" onClick={onGallery} className={`${bigBtn} w-full bg-white text-emerald-900`}>🖼️ {t({ te: "నా గ్యాలరీ", en: "My gallery" })}</button>
        </div>
      )}
      {saved === null && <button type="button" onClick={onHome} className="mx-auto block min-h-11 px-4 font-bold text-slate-600 underline">{t({ te: "వెనక్కి", en: "Back" })}</button>}
    </div>
  );
}

// ---------- Gallery with private family appreciation ----------
export function GalleryScreen({ onHome }: { onHome: () => void }) {
  const { t } = useLang();
  const [items, setItems] = useState<PaperInfo[] | null>(null);
  const [gal, setGal] = useState<Gallery>({});
  const [open, setOpen] = useState<string | null>(null);
  const [v, setV] = useState(0);
  useEffect(() => { setGal(readGallery(read(GALLERY_KEY))); void listPapers(KIDS_CREATIONS).then((l) => setItems(l.filter((x) => !x.category?.startsWith("n:") && !x.category?.startsWith("r:")))).catch(() => setItems([])); }, [v]);
  const update = (g: Gallery) => { setGal(g); write(GALLERY_KEY, JSON.stringify(g)); };
  if (!items) return <div className="h-60 animate-pulse rounded-3xl bg-violet-100" aria-hidden />;
  if (open) return <GalleryItem id={open} meta={gal[open]} gal={gal} update={update} onBack={() => { setOpen(null); setV((x) => x + 1); }} />;
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-extrabold text-violet-900">🖼️ {t({ te: "నా గ్యాలరీ", en: "My gallery" })}</h2>
      {items.length === 0 && <p className={`${card} bg-white text-center text-lg font-bold`}>{t({ te: "ఇంకా ఏమీ లేవు. ఒక మిషన్ చేసి దాచు!", en: "Nothing here yet. Do a mission and keep it!" })}</p>}
      <ul className="grid grid-cols-2 gap-3">{items.map((x) => <Thumb key={x.id} item={x} meta={gal[x.id]} onOpen={() => setOpen(x.id)} />)}</ul>
      <button type="button" onClick={onHome} className="mx-auto block min-h-11 px-4 font-bold text-slate-600 underline">{t({ te: "వెనక్కి", en: "Back" })}</button>
    </div>
  );
}
function Thumb({ item, meta, onOpen }: { item: PaperInfo; meta: Gallery[string] | undefined; onOpen: () => void }) {
  const [blob, setBlob] = useState<Blob | null>(null);
  useEffect(() => { let live = true; void getPaper(item.id).then((p) => { if (live && p) setBlob(p.blob); }); return () => { live = false; }; }, [item.id]);
  const url = useUrl(blob, kindOf(item) === "photo" ? (item.type.startsWith("image/") ? item.type : "image/png") : undefined);
  const a = activityOf(meta?.act ?? "paint");
  return (
    <li>
      <button type="button" onClick={onOpen} aria-label={a?.name.en ?? "creation"} className="relative block aspect-square w-full overflow-hidden rounded-3xl border-4 border-white bg-white shadow-md">
        {url && (kindOf(item) === "video" ? <video src={url} muted playsInline className="h-full w-full object-cover" /> : <img src={url} alt="" className="h-full w-full object-cover" />)}
        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 text-xl" aria-hidden>{a?.icon}</span>
        {(meta?.hearts.length ?? 0) > 0 && <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 text-sm font-extrabold">{meta!.hearts.slice(0, 3).map((h) => h.e).join("")}</span>}
      </button>
    </li>
  );
}
function GalleryItem({ id, meta, gal, update, onBack }: { id: string; meta: Gallery[string] | undefined; gal: Gallery; update: (g: Gallery) => void; onBack: () => void }) {
  const { t } = useLang();
  const [paper, setPaper] = useState<{ blob: Blob; type: string; name: string } | null>(null);
  const [narr, setNarr] = useState<Blob | null>(null);
  const [replies, setReplies] = useState<Blob[]>([]);
  const [gate, setGate] = useState<null | "family" | "share" | "delete">(null);
  const [family, setFamily] = useState(false);
  const [who, setWho] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const rec = useRecorder();
  useEffect(() => {
    let live = true;
    void getPaper(id).then((p) => { if (live && p) setPaper({ blob: p.blob, type: p.type, name: p.name }); });
    if (meta?.narration) void getPaper(meta.narration).then((p) => { if (live && p) setNarr(p.blob); });
    void Promise.all((meta?.replies ?? []).map((r) => getPaper(r))).then((ps) => { if (live) setReplies(ps.filter((x): x is NonNullable<typeof x> => !!x).map((x) => x.blob)); });
    return () => { live = false; };
  }, [id, meta?.narration, meta?.replies]);
  const isVideo = paper ? kindOf({ type: paper.type, name: paper.name }) === "video" : false;
  const url = useUrl(paper?.blob ?? null, paper && !isVideo ? (paper.type.startsWith("image/") ? paper.type : "image/png") : undefined);
  const nurl = useUrl(narr);
  const a = activityOf(meta?.act ?? "paint");
  const stopReply = async () => {
    const b = await rec.stop(); if (!b) return;
    const r = await addPapers(KIDS_CREATIONS, [audioFile(b, `reply-${id.slice(0, 6)}`)], { category: `r:${id}` }); const rid = r.ids[0];
    if (rid) { update(addReply(gal, id, rid)); setNote(t({ te: "గొంతు జవాబు దాచాం", en: "Voice reply kept" })); }
  };
  const doShare = async () => { if (!paper) return; const f = new File([paper.blob], paper.name, { type: paper.type }); await shareCreation([f], `${a ? t(a.name) : ""} ${meta?.explain ?? ""}`.trim()); setGate(null); };
  const del = async () => {
    for (const pid of [id, meta?.narration, ...(meta?.replies ?? [])]) if (pid) await removePaper(pid).catch(() => undefined);
    update(dropMeta(gal, id)); onBack();
  };
  return (
    <div className="space-y-3">
      <button type="button" onClick={onBack} className="min-h-12 rounded-full bg-white px-5 text-lg font-extrabold text-violet-900 shadow-sm">⬅️ {t({ te: "గ్యాలరీ", en: "Gallery" })}</button>
      {url && (isVideo ? <video src={url} controls playsInline className="w-full rounded-3xl bg-black" /> : <img src={url} alt="" className="w-full rounded-3xl border-4 border-white shadow-md" />)}
      <div className={`${card} space-y-2 bg-white`}>
        <p className="flex items-center gap-2 text-lg font-extrabold" style={{ color: a?.color }}><span className="text-3xl" aria-hidden>{a?.icon}</span>{a ? t(a.name) : ""}</p>
        {meta?.explain && <p className="text-xl font-bold">{meta.explain}</p>}
        {nurl && <audio src={nurl} controls className="w-full" />}
      </div>
      <div className={`${card} space-y-3 bg-rose-50`}>
        <p className="text-lg font-extrabold text-rose-900">💞 {t({ te: "కుటుంబ ప్రశంస", en: "Family appreciation" })}</p>
        {(meta?.hearts.length ?? 0) > 0 && <p className="flex flex-wrap gap-2 text-lg font-bold">{meta!.hearts.map((h, i) => <span key={i} className="rounded-full bg-white px-3 py-1">{h.e} {t(FAMILY[h.who]!)}</span>)}</p>}
        {replies.map((b, i) => <ReplyAudio key={i} blob={b} />)}
        {!family && gate !== "family" && <button type="button" onClick={() => setGate("family")} className="min-h-12 w-full rounded-2xl bg-white text-lg font-extrabold text-rose-800">👨‍👩‍👧 {t({ te: "కుటుంబ సభ్యులు: ప్రశంసించండి", en: "Family: send appreciation" })}</button>}
        {gate === "family" && <ParentGate reason={t({ te: "కుటుంబ ప్రశంస కోసం", en: "For family appreciation" })} onOk={() => { setFamily(true); setGate(null); }} onCancel={() => setGate(null)} />}
        {family && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">{FAMILY.map((f, i) => <button key={i} type="button" aria-pressed={who === i} onClick={() => setWho(i)} className={`min-h-11 rounded-full px-4 font-bold ${who === i ? "bg-rose-600 text-white" : "bg-white text-rose-900"}`}>{t(f)}</button>)}</div>
            <div className="flex flex-wrap gap-2">{HEARTS.map((e) => <button key={e} type="button" aria-label={e} onClick={() => update(addHeart(gal, id, who, e))} className="h-12 w-12 rounded-full bg-white text-2xl shadow-sm">{e}</button>)}</div>
            {rec.recording
              ? <button type="button" onClick={() => void stopReply()} className="min-h-12 w-full rounded-2xl bg-rose-600 text-lg font-extrabold text-white">⏹️ {t({ te: "ఆపు", en: "Stop" })}</button>
              : <button type="button" onClick={() => void rec.start()} className="min-h-12 w-full rounded-2xl bg-white text-lg font-extrabold text-rose-800">🎙️ {t({ te: "గొంతుతో జవాబు", en: "Reply with your voice" })}</button>}
            {rec.err && <p role="alert" className="font-bold text-rose-700">{t({ te: "మైక్ అనుమతి ఇవ్వండి", en: "Please allow the microphone" })}</p>}
          </div>
        )}
        {note && <p role="status" className="font-bold">{note}</p>}
        <p className="text-xs font-semibold text-slate-600">{t({ te: "ఇవన్నీ ఈ ఫోన్‌లోనే ఉంటాయి. ఎవరికీ పంపబడవు.", en: "All of this stays on this phone. Nothing is sent." })}</p>
      </div>
      {gate === "share" && <ParentGate reason={t({ te: "కుటుంబానికి పంపడానికి", en: "To send this to family" })} onOk={() => void doShare()} onCancel={() => setGate(null)} />}
      {gate === "delete" && <ParentGate reason={t({ te: "ఇది తీసివేయడానికి", en: "To delete this" })} onOk={() => void del()} onCancel={() => setGate(null)} />}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setGate("share")} className="min-h-12 rounded-2xl bg-fuchsia-600 text-lg font-extrabold text-white">💌 {t({ te: "పంపు", en: "Share" })}</button>
        <button type="button" onClick={() => setGate("delete")} className="min-h-12 rounded-2xl bg-white text-lg font-extrabold text-rose-700">🗑️</button>
      </div>
    </div>
  );
}
function ReplyAudio({ blob }: { blob: Blob }) { const u = useUrl(blob); return u ? <audio src={u} controls className="w-full" /> : null; }
