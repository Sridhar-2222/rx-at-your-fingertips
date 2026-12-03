// Jnanam teachings (Sections) and the Jeevana Vidhanam fun list (owner, 3 Dec 2026). Content: lib/sanatana-content.ts.
import { CONTENT_NOTE, FUN_ACTIVITIES, PRACTICES, PRACTICE_NOTE, type Section } from "@/lib/sanatana-content";
import { Card } from "./space-ui";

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
export function JeevanaView() {
  return (
    <div className="space-y-2">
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
