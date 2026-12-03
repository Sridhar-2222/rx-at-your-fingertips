// Reusable Ananda Vedika engines (one phone, pass and play). No server, no money, no ranking, no recording.
import { useRef, useState, type ReactNode } from "react";
import { APPRECIATION, PLAYER_COLORS, turnOf, type Prompt } from "@/lib/ananda";

export const BIG = "min-h-14 w-full rounded-2xl px-4 text-lg font-bold shadow-sm focus-visible:outline focus-visible:outline-4";
const bi = (p: Prompt) => (
  <>
    <span className="block text-2xl font-bold leading-snug">{p.te}</span>
    <span className="mt-1 block text-base opacity-80">{p.en}</span>
  </>
);

export function Names({ color, min, onDone }: { color: string; min: number; onDone: (n: string[]) => void }) {
  const [list, setList] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem("ananda-names") ?? "[]") as unknown;
      if (Array.isArray(v) && v.length >= 2) return v.filter((x): x is string => typeof x === "string").slice(0, 8);
    } catch { /* private mode: start empty */ }
    return ["", ""];
  });
  const names = list.map((x) => x.trim()).filter(Boolean);
  return (
    <div className="space-y-2">
      <p className="text-lg font-bold">ఎవరెవరు ఆడుతున్నారు? · Who is playing?</p>
      {list.map((v, i) => (
        <input
          key={i}
          value={v}
          maxLength={20}
          placeholder={`పేరు ${i + 1} · Name ${i + 1}`}
          onChange={(e) => setList(list.map((x, j) => (j === i ? e.target.value : x)))}
          className="min-h-12 w-full rounded-xl border-2 bg-white px-3 text-lg"
          style={{ borderColor: PLAYER_COLORS[i % PLAYER_COLORS.length] }}
        />
      ))}
      {list.length < 8 && (
        <button type="button" className="min-h-11 rounded-full bg-white px-4 font-bold shadow-sm" onClick={() => setList([...list, ""])}>
          ➕ మరొకరు · Add
        </button>
      )}
      <button type="button" disabled={names.length < min} className={`${BIG} text-white disabled:opacity-40`} style={{ background: color }} onClick={() => { try { localStorage.setItem("ananda-names", JSON.stringify(names)); } catch { /* ignore */ } onDone(names); }}>
        ▶ ఆట మొదలుపెట్టు · Start
      </button>
      {names.length < min && <p className="text-sm opacity-70">కనీసం {min} మంది · At least {min}</p>}
    </div>
  );
}

function Done({ onEnd }: { onEnd: () => void }) {
  return (
    <div className="space-y-3 text-center">
      <p className="text-5xl" aria-hidden>🌼</p>
      <p className="text-xl font-bold">{APPRECIATION.te}</p>
      <p className="opacity-80">{APPRECIATION.en}</p>
      <button type="button" className={`${BIG} bg-white`} onClick={onEnd}>🏠 ఆటల వేదికకు · Back</button>
    </div>
  );
}

/** Prompt cards handed round the players. Covers guided conversation, turn-based and performance games. */
export function PromptTurns({ color, deck, players, rounds = 2, onEnd }: { color: string; deck: Prompt[]; players: string[]; rounds?: number; onEnd: () => void }) {
  const [step, setStep] = useState(0);
  const [finished, setFinished] = useState(false);
  const total = players.length * rounds;
  if (finished || step >= total) return <Done onEnd={onEnd} />;
  const who = turnOf(players, step);
  const card = deck[step % deck.length]!;
  return (
    <div className="space-y-3">
      <p className="rounded-2xl p-3 text-center text-xl font-bold text-white" style={{ background: PLAYER_COLORS[step % players.length % PLAYER_COLORS.length] }}>
        {who} వంతు · {who}'s turn
      </p>
      <div className="rounded-3xl bg-white p-5 shadow">{bi(card)}</div>
      <button type="button" className={`${BIG} text-white`} style={{ background: color }} onClick={() => setStep(step + 1)}>
        ➡ తర్వాత · Next
      </button>
      <button type="button" className={`${BIG} bg-white`} onClick={() => setStep(step + 1)}>
        🙏 వదిలేస్తా · Pass
      </button>
      <button type="button" className="min-h-11 w-full font-semibold underline" onClick={() => setFinished(true)}>
        ముగించు · Finish
      </button>
    </div>
  );
}

export function Relay({ color, start, players, rounds = 2, onEnd }: { color: string; start: Prompt; players: string[]; rounds?: number; onEnd: () => void }) {
  const [lines, setLines] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [finished, setFinished] = useState(false);
  const step = lines.length;
  const story = (
    <div className="rounded-3xl bg-white p-4 shadow">
      <p className="font-bold">{start.te}</p>
      <p className="text-sm opacity-70">{start.en}</p>
      {lines.map((l, i) => (
        <p key={i} className="mt-1" style={{ color: PLAYER_COLORS[i % players.length % PLAYER_COLORS.length] }}>{l}</p>
      ))}
    </div>
  );
  if (finished || step >= players.length * rounds)
    return (
      <div className="space-y-3">
        {story}
        <p className="text-center font-semibold">ఒకరు గట్టిగా చదివి వినిపించండి · Read it aloud together</p>
        <Done onEnd={onEnd} />
      </div>
    );
  const who = turnOf(players, step);
  return (
    <div className="space-y-3">
      {story}
      <p className="text-center text-lg font-bold">{who} వంతు · {who}'s turn</p>
      <textarea value={text} maxLength={160} onChange={(e) => setText(e.target.value)} rows={2} placeholder="ఒక్క వాక్యం · One sentence" className="w-full rounded-xl border-2 bg-white p-3 text-lg" />
      <button type="button" disabled={text.trim().length < 2} className={`${BIG} text-white disabled:opacity-40`} style={{ background: color }} onClick={() => { setLines([...lines, text.trim()]); setText(""); }}>
        ✔ చేర్చు · Add
      </button>
      <button type="button" className="min-h-11 w-full font-semibold underline" onClick={() => setFinished(true)}>ముగించు · Finish</button>
    </div>
  );
}

type Pt = { x: number; y: number };
export function Draw({ color, players, rounds = 3, onEnd }: { color: string; players: string[]; rounds?: number; onEnd: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [inked, setInked] = useState(false);
  const [finished, setFinished] = useState(false);
  const last = useRef<Pt | null>(null);
  const done = finished || step >= players.length * rounds;
  const pos = (e: React.PointerEvent): Pt => {
    const r = cv.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 320, y: ((e.clientY - r.top) / r.height) * 320 };
  };
  const stroke = PLAYER_COLORS[step % players.length % PLAYER_COLORS.length]!;
  const canvas = (
    <canvas
      ref={cv}
      width={320}
      height={320}
      className="aspect-square w-full touch-none rounded-3xl border-2 bg-white"
      style={{ borderColor: stroke }}
      onPointerDown={(e) => { if (done) return; (e.target as Element).setPointerCapture(e.pointerId); setDrawing(true); last.current = pos(e); }}
      onPointerMove={(e) => {
        if (!drawing || !last.current) return;
        const c = cv.current!.getContext("2d")!; const p = pos(e);
        c.strokeStyle = stroke; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(last.current.x, last.current.y); c.lineTo(p.x, p.y); c.stroke();
        last.current = p; setInked(true);
      }}
      onPointerUp={() => { setDrawing(false); last.current = null; }}
    />
  );
  if (done)
    return (
      <div className="space-y-3">
        {canvas}
        <p className="text-center font-semibold">చిత్రానికి ఒక పేరు పెట్టండి · Give the picture a name</p>
        <Done onEnd={onEnd} />
      </div>
    );
  return (
    <div className="space-y-3">
      <p className="rounded-2xl p-3 text-center text-xl font-bold text-white" style={{ background: stroke }}>{turnOf(players, step)} వంతు: ఒక్క గీత · one line</p>
      {canvas}
      <button type="button" disabled={!inked} className={`${BIG} text-white disabled:opacity-40`} style={{ background: color }} onClick={() => { setStep(step + 1); setInked(false); }}>
        ✔ నా గీత అయింది · Done
      </button>
      <button type="button" className="min-h-11 w-full font-semibold underline" onClick={() => setFinished(true)}>ముగించు · Finish</button>
    </div>
  );
}

export function Checklist({ color, items, onEnd, footer }: { color: string; items: Prompt[]; onEnd: () => void; footer?: ReactNode }) {
  const [ticked, setTicked] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  if (finished) return <Done onEnd={onEnd} />;
  return (
    <div className="space-y-2">
      {items.map((p, i) => {
        const on = ticked.includes(i);
        return (
          <button key={i} type="button" aria-pressed={on} onClick={() => setTicked(on ? ticked.filter((x) => x !== i) : [...ticked, i])} className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm" style={{ outline: on ? `3px solid ${color}` : "none" }}>
            <span className="text-3xl" aria-hidden>{on ? "✅" : "⬜"}</span>
            <span>{bi(p)}</span>
          </button>
        );
      })}
      {footer}
      <button type="button" className={`${BIG} text-white`} style={{ background: color }} onClick={() => setFinished(true)}>🌼 పూర్తి · Finish</button>
    </div>
  );
}
