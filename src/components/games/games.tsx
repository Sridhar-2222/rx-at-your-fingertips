// Games hub: tic-tac-toe (two players on one phone), memory match with Telugu letters, Telugu word quiz and a
// Telangana quiz, plus "invite a friend" (shares this page's link from the person's own phone). No server, no money.
import { useState } from "react";
import { LOCAL_QUIZ, MEMORY_SYMBOLS, TELUGU_QUIZ, memoryDeck, quizRound, tttWinner, type Cell, type Q } from "@/lib/games";

type Game = "menu" | "ttt" | "memory" | "telugu" | "local";
const card = "flex min-h-[110px] flex-col items-start justify-end gap-1 rounded-3xl p-4 text-left text-white shadow-sm active:scale-[0.98]";

export function GamesHub({ accent = "#ffc812", accentText = "#1c1d20" }: { accent?: string; accentText?: string }) {
  const [g, setG] = useState<Game>("menu");
  const [note, setNote] = useState<string | null>(null);
  const invite = async () => {
    const url = window.location.href.split("?")[0]!;
    const text = `నాతో ఆట ఆడండి · Play with me: ${url}`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); setNote("లింక్ కాపీ అయింది · Link copied");
    } catch { /* cancelled */ }
  };
  if (g === "ttt") return <Wrap onBack={() => setG("menu")}><TicTacToe accent={accent} /></Wrap>;
  if (g === "memory") return <Wrap onBack={() => setG("menu")}><Memory accent={accent} /></Wrap>;
  if (g === "telugu") return <Wrap onBack={() => setG("menu")}><Quiz bank={TELUGU_QUIZ} title="తెలుగు పదాలు · Telugu words" accent={accent} /></Wrap>;
  if (g === "local") return <Wrap onBack={() => setG("menu")}><Quiz bank={LOCAL_QUIZ} title="మన తెలంగాణ · Know Telangana" accent={accent} /></Wrap>;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className={card} style={{ background: "#e2554b" }} onClick={() => setG("ttt")}><b className="text-3xl">X O</b><b className="text-lg">టిక్ టాక్ టో</b><span className="text-sm opacity-90">Tic-tac-toe · 2 players</span></button>
        <button type="button" className={card} style={{ background: "#2f7bd8" }} onClick={() => setG("memory")}><b className="text-3xl">అ ఆ</b><b className="text-lg">జ్ఞాపకం ఆట</b><span className="text-sm opacity-90">Memory match</span></button>
        <button type="button" className={card} style={{ background: "#22a06b" }} onClick={() => setG("telugu")}><b className="text-3xl">తె</b><b className="text-lg">తెలుగు క్విజ్</b><span className="text-sm opacity-90">Telugu quiz</span></button>
        <button type="button" className={card} style={{ background: "#8b5cf6" }} onClick={() => setG("local")}><b className="text-3xl">?</b><b className="text-lg">మన ఊరు క్విజ్</b><span className="text-sm opacity-90">Local knowledge</span></button>
      </div>
      <button type="button" onClick={() => void invite()} className="min-h-14 w-full rounded-2xl text-lg font-bold" style={{ background: accent, color: accentText }}>స్నేహితుడిని పిలవండి · Invite a friend</button>
      {note && <p role="status" className="text-center font-semibold">{note}</p>}
      <p className="text-center text-sm opacity-70">డబ్బు ఆటలు లేవు · No money, no betting</p>
    </div>
  );
}

function Wrap({ children, onBack }: { children: React.ReactNode; onBack: () => void }) {
  return <div className="space-y-3"><button type="button" onClick={onBack} className="min-h-11 rounded-full bg-white px-4 font-bold shadow-sm">‹ ఆటలు · Games</button>{children}</div>;
}

function TicTacToe({ accent }: { accent: string }) {
  const [b, setB] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<"X" | "O">("X");
  const w = tttWinner(b);
  const play = (i: number) => { if (b[i] || w) return; const n = [...b]; n[i] = turn; setB(n); setTurn(turn === "X" ? "O" : "X"); };
  return (
    <section className="space-y-3 rounded-3xl bg-white p-4">
      <p className="text-center text-xl font-bold" role="status">{w === "draw" ? "సమం · Draw" : w ? `${w} గెలిచారు! · ${w} wins!` : `${turn} వంతు · ${turn}'s turn`}</p>
      <div className="grid grid-cols-3 gap-2">
        {b.map((c, i) => (
          <button key={i} type="button" onClick={() => play(i)} aria-label={`Box ${i + 1}${c ? `: ${c}` : ""}`}
            className="flex aspect-square items-center justify-center rounded-2xl text-5xl font-bold" style={{ background: c ? (c === "X" ? "#ffe1dc" : "#dceafe") : "#f3f3f0", color: c === "X" ? "#c2410c" : "#1d4ed8" }}>{c}</button>
        ))}
      </div>
      <button type="button" onClick={() => { setB(Array(9).fill(null)); setTurn("X"); }} className="min-h-12 w-full rounded-2xl font-bold" style={{ background: accent }}>మళ్ళీ · Play again</button>
    </section>
  );
}

function Memory({ accent }: { accent: string }) {
  const [deck, setDeck] = useState(() => memoryDeck(MEMORY_SYMBOLS));
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const flip = (i: number) => {
    if (open.includes(i) || done.includes(i) || open.length === 2) return;
    const o = [...open, i]; setOpen(o);
    if (o.length === 2) {
      setMoves((m) => m + 1);
      if (deck[o[0]!] === deck[o[1]!]) { setDone((d) => [...d, ...o]); setOpen([]); }
      else window.setTimeout(() => setOpen([]), 800);
    }
  };
  const won = done.length === deck.length;
  return (
    <section className="space-y-3 rounded-3xl bg-white p-4">
      <p className="text-center text-xl font-bold" role="status">{won ? `బాగుంది! ${moves} ప్రయత్నాల్లో · Done in ${moves} moves` : `జతలు కనుక్కోండి · Find the pairs (${moves})`}</p>
      <div className="grid grid-cols-4 gap-2">
        {deck.map((s, i) => {
          const show = open.includes(i) || done.includes(i);
          return <button key={i} type="button" onClick={() => flip(i)} aria-label={show ? s : `Card ${i + 1}`}
            className="flex aspect-square items-center justify-center rounded-2xl text-3xl font-bold" style={{ background: done.includes(i) ? "#d9f5e5" : show ? "#fff6c2" : "#2f7bd8", color: "#1c1d20" }}>{show ? s : ""}</button>;
        })}
      </div>
      <button type="button" onClick={() => { setDeck(memoryDeck(MEMORY_SYMBOLS)); setOpen([]); setDone([]); setMoves(0); }} className="min-h-12 w-full rounded-2xl font-bold" style={{ background: accent }}>కొత్త ఆట · New game</button>
    </section>
  );
}

function Quiz({ bank, title, accent }: { bank: Q[]; title: string; accent: string }) {
  const [round, setRound] = useState(() => quizRound(bank));
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = round[i];
  if (!q) {
    return (
      <section className="space-y-3 rounded-3xl bg-white p-5 text-center">
        <p className="text-2xl font-bold">{score} / {round.length}</p>
        <p className="text-lg">{score === round.length ? "అద్భుతం! · Perfect!" : "బాగా ఆడారు · Well played"}</p>
        <button type="button" onClick={() => { setRound(quizRound(bank)); setI(0); setScore(0); setPicked(null); }} className="min-h-12 w-full rounded-2xl font-bold" style={{ background: accent }}>మళ్ళీ · Play again</button>
      </section>
    );
  }
  return (
    <section className="space-y-3 rounded-3xl bg-white p-4">
      <p className="text-sm font-bold opacity-70">{title} · {i + 1}/{round.length}</p>
      <p className="text-xl font-bold leading-snug">{q.q}</p>
      {q.options.map((o, k) => {
        const right = picked !== null && k === q.answer; const wrong = picked === k && k !== q.answer;
        return <button key={o} type="button" disabled={picked !== null} onClick={() => { setPicked(k); if (k === q.answer) setScore((s) => s + 1); }}
          className="min-h-14 w-full rounded-2xl border-2 px-4 text-left text-lg font-semibold" style={{ borderColor: right ? "#22a06b" : wrong ? "#e2554b" : "#e5e5e0", background: right ? "#e3f6ec" : wrong ? "#fff1ef" : "#fff" }}>{o}</button>;
      })}
      {picked !== null && <button type="button" onClick={() => { setI(i + 1); setPicked(null); }} className="min-h-12 w-full rounded-2xl font-bold" style={{ background: accent }}>తర్వాత · Next</button>}
    </section>
  );
}
