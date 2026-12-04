// Kids' Corner games on the screen: riddle, counting, drawing idea, music pads + freeze dance, today's real-world thing.
// Children tap, they never type. Words come from lib/kids-corner.ts; sounds are made on the phone (lib/kids-sound.ts).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import { cheerOf, DRAW, kidsUi as u, mathChoices, mathOf, RIDDLES, riddleChoices, thingOf, type Two } from "@/lib/kids-corner";
import { audio, beatFor, FREEZE_ROUNDS, hush, PADS, say } from "@/lib/kids-sound";

export const bigBtn = "flex min-h-16 items-center justify-center gap-2 rounded-3xl px-4 text-xl font-extrabold shadow-sm active:scale-95 transition-transform";
const card = "rounded-3xl border-4 border-white p-5 shadow-md";

export function Listen({ text }: { text: string }) {
  const { t, lang } = useLang();
  return (
    <button type="button" onClick={() => say(text, lang)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-4 text-lg font-bold text-sky-700 shadow-sm active:scale-95">
      <span aria-hidden>🔊</span> {t(u.listen)}
    </button>
  );
}

function Cheer({ k, children }: { k: number; children?: ReactNode }) {
  const { t } = useLang();
  return (
    <div role="status" className="kids-pop space-y-2 rounded-3xl bg-emerald-100 p-5 text-center">
      <p className="text-5xl" aria-hidden>🎉🌈🎉</p>
      <p className="text-3xl font-extrabold text-emerald-800">{t(cheerOf(k))}</p>
      {children}
    </div>
  );
}

function NextRow({ onNext, onHome, label }: { onNext: () => void; onHome: () => void; label?: Two }) {
  const { t } = useLang();
  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={onNext} className={`${bigBtn} bg-fuchsia-300 text-fuchsia-950`}>➕ {t(label ?? u.next)}</button>
      <button type="button" onClick={onHome} className={`${bigBtn} bg-white text-slate-800`}>🏠 {t(u.home)}</button>
    </div>
  );
}

/** One riddle: three answers to tap; a hint after one wrong tap, the answer after two (same as the bot). */
export function RiddleGame({ i, onNext, onHome }: { i: number; onNext: () => void; onHome: () => void }) {
  const { t, lang } = useLang();
  const r = RIDDLES[i % RIDDLES.length]!;
  const { right, options } = riddleChoices(i);
  const [wrong, setWrong] = useState<number[]>([]);
  const [won, setWon] = useState(false);
  useEffect(() => { setWrong([]); setWon(false); return hush; }, [i]);
  const text = lang === "te" ? r.te : r.en;
  const answer = lang === "te" ? r.say_te : r.say_en;
  const shown = won || wrong.length >= 2;
  return (
    <div className="space-y-4">
      <div className={`${card} space-y-3 bg-fuchsia-100`}>
        <p className="text-5xl" aria-hidden>🧩</p>
        <p className="text-2xl font-extrabold leading-snug text-fuchsia-950">{text}</p>
        <Listen text={text} />
      </div>
      {won ? (
        <Cheer k={i}><p className="text-xl font-bold">{t(u.answerIs)}: {answer}</p></Cheer>
      ) : shown ? (
        <p role="status" className="kids-pop rounded-3xl bg-sky-100 p-5 text-center text-2xl font-extrabold text-sky-900">{t(u.answerIs)}: {answer}</p>
      ) : (
        <>
          {wrong.length > 0 && (
            <p role="status" className="rounded-2xl bg-white p-3 text-lg font-bold text-rose-700">
              {t(u.tryAgain)} <span className="text-slate-700">💡 {lang === "te" ? r.hint_te : r.hint_en}</span>
            </p>
          )}
          <div className="grid gap-3">
            {options.map((o, n) => (
              <button key={o.en} type="button" disabled={wrong.includes(n)}
                onClick={() => (n === right ? setWon(true) : setWrong((w) => [...w, n]))}
                className={`${bigBtn} bg-white text-slate-900 disabled:opacity-40`}>
                {lang === "te" ? o.te : o.en}
              </button>
            ))}
          </div>
        </>
      )}
      {shown && <NextRow onNext={onNext} onHome={onHome} />}
    </div>
  );
}

/** One counting puzzle, shown with pictures to count; three numbers to tap. */
export function MathsGame({ k, onNext, onHome }: { k: number; onNext: () => void; onHome: () => void }) {
  const { t, lang } = useLang();
  const m = mathOf(k);
  const choices = mathChoices(m.ans, k);
  const [wrong, setWrong] = useState<number[]>([]);
  const [won, setWon] = useState(false);
  useEffect(() => { setWrong([]); setWon(false); return hush; }, [k]);
  const text = lang === "te" ? m.te : m.en;
  const row = (n: number, faded = 0) => Array.from({ length: n }, (_, x) => (
    <span key={x} className={x >= n - faded ? "opacity-25" : ""}>{m.emoji}</span>
  ));
  return (
    <div className="space-y-4">
      <div className={`${card} space-y-3 bg-sky-100`}>
        <p className="text-2xl font-extrabold leading-snug text-sky-950">{text}</p>
        <p className="flex flex-wrap items-center gap-1 text-3xl" aria-hidden>
          {m.add ? <>{row(m.a)}<span className="mx-2 font-extrabold text-sky-700">+</span>{row(m.b)}</> : row(m.a, m.b)}
        </p>
        <Listen text={text} />
      </div>
      {won ? (
        <Cheer k={k}><p className="text-4xl font-extrabold">{m.ans}</p></Cheer>
      ) : (
        <>
          {wrong.length > 0 && <p role="status" className="rounded-2xl bg-white p-3 text-lg font-bold text-rose-700">{t(u.tryAgain)}</p>}
          <div className="grid grid-cols-3 gap-3">
            {choices.map((n) => (
              <button key={n} type="button" disabled={wrong.includes(n)}
                onClick={() => (n === m.ans ? setWon(true) : setWrong((w) => [...w, n]))}
                className={`${bigBtn} min-h-20 bg-white text-4xl text-slate-900 disabled:opacity-40`}>
                {n}
              </button>
            ))}
          </div>
        </>
      )}
      {won && <NextRow onNext={onNext} onHome={onHome} />}
    </div>
  );
}

/** A drawing idea for paper and colours (the drawing is made in the real world, not on the phone). */
export function DrawIdea({ i, onNext, onHome }: { i: number; onNext: () => void; onHome: () => void }) {
  const { t, lang } = useLang();
  const [te, en] = DRAW[i % DRAW.length]!;
  const idea = lang === "te" ? te : en;
  useEffect(() => hush, []);
  return (
    <div className="space-y-4">
      <div className={`${card} space-y-3 bg-rose-100 text-center`}>
        <p className="text-6xl" aria-hidden>🎨🖍️</p>
        <p className="text-xl font-bold text-rose-900">{t(u.drawThis)}</p>
        <p key={i} className="kids-pop text-3xl font-extrabold text-rose-950">{idea}</p>
        <Listen text={`${t(u.drawThis)} ${idea}`} />
        <p className="text-lg font-bold text-rose-900">{t(u.drawShow)}</p>
      </div>
      <NextRow onNext={onNext} onHome={onHome} label={u.drawAnother} />
    </div>
  );
}

/** Music pads (tap to play) and freeze dance: the drum plays, then stops — everyone freezes. */
export function Music({ onHome }: { onHome: () => void }) {
  const { t, lang } = useLang();
  const [hit, setHit] = useState<string | null>(null);
  const [phase, setPhase] = useState<"off" | "dance" | "freeze">("off");
  const timer = useRef<number | null>(null);
  const stop = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    void audio()?.suspend();
    hush();
    setPhase("off");
  };
  useEffect(() => stop, []);
  const round = (n: number) => {
    const ctx = audio();
    if (!ctx) return;
    const r = FREEZE_ROUNDS[n % FREEZE_ROUNDS.length]!;
    setPhase("dance");
    beatFor(ctx, r.dance);
    timer.current = window.setTimeout(() => {
      setPhase("freeze");
      say(t(u.freezeStop), lang);
      timer.current = window.setTimeout(() => round(n + 1), r.freeze * 1000);
    }, r.dance * 1000 + 100);
  };
  const tap = (id: string) => {
    const ctx = audio();
    const pad = PADS.find((x) => x.id === id);
    if (ctx && pad) pad.play(ctx, ctx.currentTime);
    setHit(id);
    window.setTimeout(() => setHit((h) => (h === id ? null : h)), 150);
  };
  if (phase !== "off")
    return (
      <div className="space-y-4">
        <div className={`${card} flex min-h-72 flex-col items-center justify-center gap-3 text-center ${phase === "dance" ? "bg-violet-200" : "bg-sky-200"}`}>
          <p className={`text-8xl ${phase === "dance" ? "kids-bob" : ""}`} aria-hidden>{phase === "dance" ? "💃🕺" : "🧊"}</p>
          <p role="status" className="text-5xl font-extrabold text-violet-950">{t(phase === "dance" ? u.freezeGo : u.freezeStop)}</p>
        </div>
        <button type="button" onClick={stop} className={`${bigBtn} w-full bg-white text-slate-900`}>⏹️ {t(u.stop)}</button>
      </div>
    );
  return (
    <div className="space-y-4">
      <div className={`${card} space-y-3 bg-violet-100`}>
        <p className="text-xl font-extrabold text-violet-950">{t(u.musicTap)}</p>
        <div className="grid grid-cols-4 gap-2">
          {PADS.map((pad) => (
            <button key={pad.id} type="button" onPointerDown={() => tap(pad.id)} aria-label={lang === "te" ? pad.te : pad.en}
              className={`flex aspect-square items-center justify-center rounded-2xl bg-white text-4xl shadow-sm transition-transform ${hit === pad.id ? "scale-90 bg-fuchsia-200" : ""}`}>
              <span aria-hidden>{pad.icon}</span>
            </button>
          ))}
        </div>
      </div>
      <button type="button" onClick={() => round(0)} className={`${bigBtn} w-full flex-col bg-violet-300 py-3 text-violet-950`}>
        <span>💃 {t(u.freeze)}</span>
        <span className="text-base font-bold">{t(u.freezeHow)}</span>
      </button>
      <button type="button" onClick={onHome} className={`${bigBtn} w-full bg-white text-slate-800`}>🏠 {t(u.home)}</button>
    </div>
  );
}

/** Today's one real thing to do. "I did it!" gets a thumbs-up and nothing more (no points, no streaks). */
export function TodayThing({ day, done, onDone, onHome }: { day: number; done: boolean; onDone: () => void; onHome: () => void }) {
  const { t } = useLang();
  const thing = t(thingOf(day));
  useEffect(() => hush, []);
  return (
    <div className="space-y-4">
      <div className={`${card} space-y-3 bg-emerald-100 text-center`}>
        <p className="text-6xl" aria-hidden>🌱</p>
        <p className="text-2xl font-extrabold leading-snug text-emerald-950">{thing}</p>
        <Listen text={thing} />
      </div>
      {done ? (
        <div role="status" className="kids-pop rounded-3xl bg-white p-5 text-center">
          <p className="text-6xl" aria-hidden>👍</p>
          <p className="text-lg font-bold text-slate-700">{t(u.thingTomorrow)}</p>
        </div>
      ) : (
        <button type="button" onClick={onDone} className={`${bigBtn} w-full bg-emerald-300 text-emerald-950`}>✅ {t(u.thingDone)}</button>
      )}
      <button type="button" onClick={onHome} className={`${bigBtn} w-full bg-white text-slate-800`}>🏠 {t(u.home)}</button>
    </div>
  );
}
