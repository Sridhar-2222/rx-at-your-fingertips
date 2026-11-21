// "Say the whole list" (owner, 21 Nov 2026: chemist features in one sentence, like the patient reminders).
// Tap 🎤 and say (or type) "Dolo 650 10 strips, Pan 40 5 strips" → the list is shown with − / + and ✕ →
// one tap on the action button. Rules: lib/spoken-list.ts (no AI). The caller decides what the tap does.
import { useState } from "react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { speakNow } from "@/components/medicine-today";
import { useLang } from "@/lib/i18n";
import { parseSpokenList, type SpokenLine } from "@/lib/spoken-list";

const p = (en: string, te: string) => ({ en, te });
export const slUi = {
  speak: p("🎤 Tap and say the whole list", "🎤 నొక్కి లిస్ట్ మొత్తం చెప్పండి"),
  stop: p("⏹ Done speaking", "⏹ చెప్పడం అయిపోయింది"),
  example: p("Dolo 650 10 strips, Pan 40 5 strips", "డోలో 650 పది స్ట్రిప్స్, పాన్ 40 ఐదు స్ట్రిప్స్"),
  check: p("Check", "చూడు"),
  none: p("Couldn't find any medicine. Say the name, then the quantity.", "మందు దొరకలేదు. ముందు పేరు, తర్వాత ఎన్ని అని చెప్పండి."),
};
const big = "min-h-14 rounded-xl px-3 text-lg font-bold";

export function SayList({ title, action, busy, onAction }: {
  title: { en: string; te: string }; action: { en: string; te: string }; busy?: boolean;
  onAction: (lines: SpokenLine[]) => Promise<boolean> | boolean;
}) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const [text, setText] = useState("");
  const [list, setList] = useState<SpokenLine[] | null>(null);
  const read = (s: string) => { const xs = parseSpokenList(s); setList(xs); speakNow(xs.length ? `${xs.length}` + (l === "te" ? " మందులు" : " medicines") : t(slUi.none), l); };
  const v = useListen(l, (said) => { if (said) { setText(said); read(said); } }, true);
  const qty = (i: number, d: number) => setList((xs) => xs && xs.map((x, j) => (j === i ? { ...x, qty: Math.max(1, x.qty + d) } : x)));
  async function act() {
    if (!list?.length) return;
    if (await onAction(list)) { setList(null); setText(""); }
  }
  return (
    <section className="space-y-3 rounded-2xl border-2 border-primary bg-card p-3">
      <h2 className="text-xl font-bold text-primary">{t(title)}</h2>
      <button type="button" onClick={v.listening ? v.stop : v.listen} className={`${big} w-full border-2 border-primary ${v.listening ? "bg-primary text-primary-foreground" : "text-primary"}`}>
        {v.listening ? t(slUi.stop) : t(slUi.speak)}
      </button>
      <OnlineAsk v={v} />
      <textarea value={text} onChange={(e) => { setText(e.target.value); setList(null); }} rows={2} maxLength={2000} placeholder={t(slUi.example)} aria-label={t(title)} className="w-full rounded-xl border-2 border-input bg-background p-3 text-lg" />
      {!list && text.trim() && <button type="button" onClick={() => read(text)} className={`${big} w-full border-2`}>{t(slUi.check)}</button>}
      {list && (list.length ? (
        <>
          <ul className="space-y-2">
            {list.map((x, i) => (
              <li key={i} className="flex items-center gap-2 rounded-xl border-2 p-2">
                <span className="min-w-0 flex-1 text-lg font-bold break-words">{x.name}</span>
                <button type="button" aria-label="−" onClick={() => qty(i, -1)} className="min-h-11 min-w-11 rounded-lg border-2 text-xl font-bold">−</button>
                <span className="w-10 text-center text-xl font-bold">{x.qty}</span>
                <button type="button" aria-label="+" onClick={() => qty(i, 1)} className="min-h-11 min-w-11 rounded-lg border-2 text-xl font-bold">+</button>
                <button type="button" aria-label="✕" onClick={() => setList(list.filter((_, j) => j !== i))} className="min-h-11 min-w-11 rounded-lg border-2 font-bold">✕</button>
              </li>
            ))}
          </ul>
          <button type="button" disabled={busy} onClick={() => void act()} className={`${big} w-full bg-primary text-primary-foreground disabled:opacity-50`}>{t(action)} ({list.length})</button>
        </>
      ) : <p className="font-semibold">{t(slUi.none)}</p>)}
    </section>
  );
}
