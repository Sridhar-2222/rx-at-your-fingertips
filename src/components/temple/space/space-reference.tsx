// జీవనం: life lessons only (owner, 8 Dec 2026: "life lessons should live there"). Temple information is under
// పుణ్యక్షేత్రాలు, scriptures under జ్ఞానం. Content: lib/sanatana-content.ts.
import { CONTENT_NOTE, DINACHARYA, FESTIVALS, JEEVANA, REFS_NOTE, type Ref, FUN_ACTIVITIES, PRACTICES, PRACTICE_NOTE, type Section } from "@/lib/sanatana-content";
import { CHINTANA_DAYS, CHINTANA_KEY, DAYS, dayNow, readProgress, toggleDone, type Progress } from "@/lib/chintana";
import { useEffect, useState } from "react";
import { NityaBhakti } from "../nitya-bhakti";
import { Sadhana } from "./space-sadhana";
import { Card, GO, SOFT } from "./space-ui";

export function RefLinks({ title, list }: { title: string; list: Ref[] }) {
  return (
    <section className="space-y-2" data-testid="ref-links">
      <h2 className="text-lg font-bold text-[var(--text)]">{title}</h2>
      {list.map((r) => (
        <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="block">
          <Card className="flex gap-3 !p-3">
            <span aria-hidden className="text-2xl leading-none">
              {r.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{r.te} ↗</p>
              <p className="text-sm opacity-85">{r.note}</p>
            </div>
          </Card>
        </a>
      ))}
      <p className="text-xs opacity-70">{REFS_NOTE}</p>
    </section>
  );
}

export function Sections({ list }: { list: Section[] }) {
  return (
    <>
      {list.map((s) => (
        <section key={s.title} className="space-y-2">
          <h2 className="text-lg font-bold text-[var(--text)]">{s.title}</h2>
          {s.intro && <p className="text-sm opacity-80">{s.intro}</p>}
          {s.items.map((i) => (
            <Card key={i.te} className="flex gap-3 !p-3">
              <span aria-hidden className="text-2xl leading-none">
                {i.icon}
              </span>
              <div>
                <p className="font-semibold">{i.te}</p>
                <p className="text-sm opacity-85">{i.note}</p>
              </div>
            </Card>
          ))}
        </section>
      ))}
      <p className="text-xs opacity-70">{CONTENT_NOTE}</p>
    </>
  );
}

const ICONS = ["😄", "🎈", "🤗", "💃", "🎶", "🌼", "🤝", "😂"];

/** No titles: only fun things everyone enjoys. */
function Chintana() {
  const [p, setP] = useState<Progress | null>(null);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(1);
  useEffect(() => {
    try {
      setP(readProgress(localStorage.getItem(CHINTANA_KEY)));
    } catch {
      /* private mode: runs without saving */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (p) setShown(Math.min(dayNow(p.start), CHINTANA_DAYS));
  }, [p]);
  const save = (n: Progress | null) => {
    setP(n);
    try {
      if (n) localStorage.setItem(CHINTANA_KEY, JSON.stringify(n));
      else localStorage.removeItem(CHINTANA_KEY);
    } catch {
      /* ignore */
    }
  };
  if (!ready) return null;
  if (!p)
    return (
      <Card className="!p-4 text-center">
        <p className="font-display text-xl font-bold">🪔 నిత్య చింతన</p>
        <p className="text-sm opacity-85">{CHINTANA_DAYS} రోజులు, రోజుకొక చిన్న చింతన</p>
        <button className={`${GO} mt-3 w-full`} onClick={() => save({ start: new Date().toISOString(), done: [] })}>
          ఈ రోజు నుండి మొదలుపెట్టండి
        </button>
      </Card>
    );
  const today = dayNow(p.start);
  const finished = today > CHINTANA_DAYS;
  const last = Math.min(today, CHINTANA_DAYS);
  const d = DAYS[shown - 1]!;
  return (
    <Card className="!p-4">
      <p className="text-xs font-semibold opacity-70">
        🪔 నిత్య చింతన · {shown}వ రోజు / {CHINTANA_DAYS}
      </p>
      <p className="font-display text-xl font-bold">{d.title}</p>
      <p className="mt-1">{d.thought}</p>
      <p className="mt-2 text-sm font-semibold">ఈ రోజు చేయండి: <span className="font-normal">{d.practice}</span></p>
      <button className={`${p.done.includes(shown) ? SOFT : GO} mt-3 w-full`} onClick={() => save(toggleDone(p, shown))}>
        {p.done.includes(shown) ? "✓ చేశాను (మార్చడానికి నొక్కండి)" : "ఈ రోజు చేశాను"}
      </button>
      <div className="mt-2 flex gap-2">
        <button className={`${SOFT} flex-1`} disabled={shown <= 1} onClick={() => setShown(shown - 1)}>
          ‹ ముందు రోజు
        </button>
        <button className={`${SOFT} flex-1`} disabled={shown >= last} onClick={() => setShown(shown + 1)}>
          తరువాత రోజు ›
        </button>
      </div>
      <p className="mt-2 text-xs opacity-70">పూర్తయినవి: {p.done.length} / {CHINTANA_DAYS}. మీ ఫోన్‌లో మాత్రమే నిల్వ అవుతుంది.</p>
      {finished && (
        <div className="mt-2">
          <p className="text-sm font-semibold">🌸 {CHINTANA_DAYS} రోజులు పూర్తయ్యాయి. అభినందనలు!</p>
          <button className={`${SOFT} mt-1 w-full`} onClick={() => save({ start: new Date().toISOString(), done: [] })}>
            మళ్ళీ మొదలుపెట్టండి
          </button>
        </div>
      )}
    </Card>
  );
}

export function JeevanaView() {
  return (
    <div className="space-y-2">
      <Chintana />
      <NityaBhakti />
      <Sadhana />
      <Sections list={JEEVANA} />
      <Sections list={DINACHARYA} />
      <Sections list={FESTIVALS} />
      <a href="/ananda" className="block">
        <Card className="!p-4 text-center">
          <p className="font-display text-xl font-bold">🎨 ఆనంద వేదిక</p>
          <p className="text-sm opacity-85">100 ఆటలు · కళలు · వినోదం</p>
          <p className="text-xs opacity-70">చిత్రలేఖనం, కుటుంబ ఆటలు, స్నేహితుల పోటీలు, సృజనాత్మక కార్యక్రమాలు</p>
        </Card>
      </a>
      {PRACTICES.map((x) => (
        <Card key={x.te} className="flex gap-3 !p-3">
          <span aria-hidden className="text-2xl leading-none">
            {x.icon}
          </span>
          <div>
            <p className="font-semibold">{x.te}</p>
            <p className="text-sm opacity-85">{x.how}</p>
            <p className="text-xs font-semibold opacity-70">ఎవరికి: {x.who}</p>
          </div>
        </Card>
      ))}
      <p className="text-xs opacity-70">{PRACTICE_NOTE}</p>
      {FUN_ACTIVITIES.map((t, n) => (
        <Card key={t} className="flex items-center gap-3 !p-3">
          <span aria-hidden className="text-2xl leading-none">
            {ICONS[n % ICONS.length]}
          </span>
          <p className="font-semibold">{t}</p>
        </Card>
      ))}
    </div>
  );
}
