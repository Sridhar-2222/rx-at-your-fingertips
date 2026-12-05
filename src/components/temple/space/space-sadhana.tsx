// ఆధ్యాత్మిక సాధన (owner, 4 Dec 2026): japa counter, silence and meditation timers inside జీవన విధానం.
// Logic and storage rules: lib/sadhana.ts (this phone only). No mantra or sloka text is supplied here.
import {
  KIND_TE,
  MALAS,
  MINUTES,
  SADHANA_KEY,
  clock,
  finish,
  readState,
  resetCount,
  secondsLeft,
  setMala,
  summary,
  tap,
  type Kind,
  type State,
} from "@/lib/sadhana";
import { useEffect, useRef, useState } from "react";
import { Card, FIELD, GO, SOFT } from "./space-ui";

const buzz = (ms: number | number[]) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported: silent */
  }
};

function Sitting({ kind, onDone }: { kind: Kind; onDone: (minutes: number) => void }) {
  const [run, setRun] = useState<{ start: number; minutes: number } | null>(null);
  const [left, setLeft] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!run) return;
    const tick = () => {
      const s = secondsLeft(run.start, run.minutes);
      setLeft(s);
      if (s === 0) {
        buzz([300, 150, 300]);
        done.current(run.minutes);
        setRun(null);
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [run]);
  const icon = kind === "mauna" ? "🤫" : "🧘";
  return (
    <Card className="!p-4 text-center">
      <p className="font-display text-xl font-bold">
        {icon} {KIND_TE[kind]}
      </p>
      {run ? (
        <>
          <p className="my-2 font-display text-5xl font-bold tabular-nums" aria-live="off">
            {clock(left)}
          </p>
          <p className="text-sm opacity-85">
            {kind === "mauna" ? "మాటలు, ఫోన్ పక్కన పెట్టండి." : "కళ్ళు మూసి శ్వాసను గమనించండి."}
          </p>
          <button className={`${SOFT} mt-3 w-full`} onClick={() => setRun(null)}>
            ఆపండి
          </button>
        </>
      ) : (
        <>
          <p className="text-sm opacity-85">ఎంత సేపు?</p>
          <div className="mt-2 flex gap-2">
            {MINUTES[kind].map((m) => (
              <button
                key={m}
                className={`${GO} flex-1 !px-2`}
                onClick={() => setRun({ start: Date.now(), minutes: m })}
              >
                {m} ని.
              </button>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

export function Sadhana() {
  const [s, setS] = useState<State | null>(null);
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(SADHANA_KEY);
    } catch {
      /* private mode: runs without saving */
    }
    setS(readState(raw));
  }, []);
  const save = (n: State) => {
    setS(n);
    try {
      localStorage.setItem(SADHANA_KEY, JSON.stringify(n));
    } catch {
      /* ignore */
    }
  };
  if (!s) return null;
  const sum = summary(s);
  const bead = () => {
    const n = tap(s);
    buzz(n.malas > s.malas ? [200, 100, 200] : 15);
    save(n);
  };
  return (
    <section className="space-y-2" aria-label="ఆధ్యాత్మిక సాధన">
      <h2 className="text-lg font-bold text-[var(--text)]">🕉️ ఆధ్యాత్మిక సాధన</h2>
      <Card className="!p-4 text-center">
        <p className="font-display text-xl font-bold">📿 జపం</p>
        <input
          className={`${FIELD} mt-2 text-center`}
          value={s.nama}
          maxLength={60}
          placeholder="మీరు జపించే నామం (ఐచ్ఛికం)"
          aria-label="మీరు జపించే నామం"
          onChange={(e) => save({ ...s, nama: e.target.value })}
        />
        <button
          className="mx-auto mt-3 grid h-40 w-40 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-text)] shadow-md active:scale-95"
          onClick={bead}
          aria-label={`జపం లెక్క ${s.count}, నొక్కండి`}
        >
          <span className="font-display text-5xl font-bold tabular-nums">{s.count}</span>
          <span className="-mt-6 text-sm font-semibold">/ {s.mala}</span>
        </button>
        <p className="mt-2 font-semibold">ఈ రోజు మాలలు: {s.malas}</p>
        <div className="mt-2 flex gap-2">
          {MALAS.map((m) => (
            <button
              key={m}
              className={`${m === s.mala ? GO : SOFT} flex-1 !px-2`}
              onClick={() => save(setMala(s, m))}
            >
              {m}
            </button>
          ))}
          <button className={`${SOFT} flex-1 !px-2`} onClick={() => save(resetCount(s))}>
            ↺ 0
          </button>
        </div>
      </Card>
      <Sitting kind="mauna" onDone={(m) => save(finish(s, "mauna", m))} />
      <Sitting kind="dhyana" onDone={(m) => save(finish(s, "dhyana", m))} />
      <Card className="!p-3 text-center">
        <p className="font-semibold">
          ఈ రోజు: {sum.todayMalas} మాలలు · {sum.todayMinutes} నిమిషాలు
        </p>
        <p className="text-sm opacity-85">వరుసగా {sum.streak} రోజులు</p>
        <p className="mt-1 text-xs opacity-70">
          మీ ఫోన్‌లో మాత్రమే నిల్వ అవుతుంది. శ్లోకాలు పండితుల పరిశీలన తర్వాత ఇక్కడ వస్తాయి.
        </p>
      </Card>
    </section>
  );
}
