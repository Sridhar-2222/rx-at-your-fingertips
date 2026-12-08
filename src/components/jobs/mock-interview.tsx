// Mock interview screen (roadmap A3.1). Everything happens here: pick a sector, answer 5 questions by typing or
// speaking, see the score. No WhatsApp step after the first link; answers stay on this phone (nothing saved/sent).
import { useState } from "react";
import { OTHER_SECTOR, questions, result, scoreAnswer, SECTORS } from "@/lib/mock-interview";
import { useListen, OnlineAsk } from "@/components/speech-input";

const big = "min-h-14 w-full rounded-2xl border-2 border-[#d7e7e3] bg-white px-4 text-left text-lg font-bold";
type St = { g: number | null; i: number; pts: number[]; ans: string[] };
const START: St = { g: null, i: 0, pts: [], ans: [] };

export function MockInterview() {
  const [s, setS] = useState<St>(START);
  const [text, setText] = useState("");
  const v = useListen("te", (heard) => setText((t) => (t ? `${t} ${heard}` : heard)), true);
  if (s.g === null) return (
    <div className="space-y-2">
      <p className="text-lg font-black">మీ రంగం ఏది? · Which sector?</p>
      {SECTORS.map((x, g) => <button key={g} type="button" className={big} onClick={() => setS({ ...START, g })}>{x.emoji} {x.te} · {x.en}</button>)}
      <button type="button" className={big} onClick={() => setS({ ...START, g: OTHER_SECTOR })}>✍️ ఇతర · Other</button>
    </div>
  );
  if (s.i >= 5) {
    const r = result(s.pts, s.ans);
    return (
      <div className="space-y-3 rounded-[20px] border border-[#d7e7e3] bg-white p-4">
        <p className="text-3xl font-black">{r.total}/15</p>
        <p className="font-bold">✅ {r.good.te}<br /><span className="text-sm opacity-80">{r.good.en}</span></p>
        <p className="font-bold">🔧 {r.better.te}<br /><span className="text-sm opacity-80">{r.better.en}</span></p>
        <p className="font-bold">🗣️ వృత్తిపరమైన మాట · Professional speech: {r.speech.pts}/5
          {!r.speech.polite && <><br /><span className="text-sm">“అండి/గారు/ధన్యవాదాలు” వాడండి · use “sir/madam/thank you”</span></>}
          {!r.speech.sentences && <><br /><span className="text-sm">పూర్తి వాక్యాలలో చెప్పండి · answer in full sentences</span></>}
          {r.speech.slang && <><br /><span className="text-sm">యాస పదాలు వద్దు · avoid slang</span></>}</p>
        <button type="button" className="min-h-14 w-full rounded-2xl bg-[#2f55c9] text-lg font-black text-white" onClick={() => setS(START)}>🔁 మళ్లీ చేయండి · Try again</button>
      </div>
    );
  }
  const q = questions(s.g)[s.i]!;
  const next = () => {
    const a = text.trim(); if (!a) return;
    setS({ ...s, i: s.i + 1, pts: [...s.pts, scoreAnswer(a).pts], ans: [...s.ans, a.slice(0, 600)] });
    setText(""); v.stop();
  };
  return (
    <div className="space-y-3 rounded-[20px] border border-[#d7e7e3] bg-white p-4">
      <p className="text-sm font-bold">ప్రశ్న {s.i + 1}/5 · Question {s.i + 1}/5</p>
      <p className="text-xl font-black">{q.te}</p>
      <p className="text-sm opacity-80">{q.en}</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className="w-full rounded-xl border-2 p-3 text-lg" placeholder="జవాబు టైప్ చేయండి లేదా 🎤 · Type or speak" />
      <OnlineAsk v={v} />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={v.listening ? v.stop : v.listen} className="min-h-14 rounded-2xl border-2 text-lg font-black">{v.listening ? "⏹ ఆపు · Stop" : "🎤 మాట్లాడండి · Speak"}</button>
        <button type="button" onClick={next} disabled={!text.trim()} className="min-h-14 rounded-2xl bg-[#2f55c9] text-lg font-black text-white disabled:opacity-40">తర్వాత · Next ›</button>
      </div>
    </div>
  );
}
