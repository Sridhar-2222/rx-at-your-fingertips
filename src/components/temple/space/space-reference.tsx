// Kratuvulu, Pandugalu, Acharalu and Jeevana Vidhanam: separate reference screens (owner, 3 Dec 2026). Content: lib/sanatana-content.ts.
import type { View } from "@/lib/sanatana";
import {
  ACHARALU,
  CONTENT_NOTE,
  JEEVANA,
  KRATUVULU,
  upcomingFestivals,
  type Section,
} from "@/lib/sanatana-content";
import { Card, Row } from "./space-ui";

const dayText = (iso: string) =>
  new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("te-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    weekday: "short",
    timeZone: "Asia/Kolkata",
  });

function Sections({ list }: { list: Section[] }) {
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
    </>
  );
}

const Note = () => <p className="text-xs opacity-70">{CONTENT_NOTE}</p>;

export function KratuvuluView({ go }: { go: (v: View) => void }) {
  return (
    <div className="space-y-4">
      <Sections list={KRATUVULU} />
      <Row icon="📢" label="మీ ఆలయ ప్రకటనలు, ప్రత్యేక కార్యక్రమాలు" onClick={() => go("special")} />
      <Note />
    </div>
  );
}

export function PandugaluView({ now = new Date() }: { now?: Date }) {
  const list = upcomingFestivals(now);
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold">రాబోయే పండుగలు</h2>
      {list.length === 0 && <p className="opacity-75">ఈ జాబితాలో ఇక పండుగలు లేవు.</p>}
      {list.map((f) => (
        <Card key={f.iso + f.te} className="!p-3">
          <p className="text-sm font-semibold opacity-80">
            {dayText(f.iso)}
            {f.alt ? ` (కొన్ని పంచాంగాల్లో ${dayText(f.alt)})` : ""}
          </p>
          <p className="text-lg font-bold">{f.te}</p>
          <p className="text-sm opacity-85">{f.note}</p>
        </Card>
      ))}
      <p className="text-xs opacity-70">తిథులను బట్టి తేదీ ఒక రోజు మారవచ్చు. పంచాంగం చూడండి. {CONTENT_NOTE}</p>
    </div>
  );
}

export function AcharaluView() {
  return (
    <div className="space-y-4">
      <Sections list={ACHARALU} />
      <Note />
    </div>
  );
}

export function JeevanaView({ go }: { go: (v: View) => void }) {
  return (
    <div className="space-y-4">
      <Sections list={JEEVANA} />
      <Row icon="🌿" label="కుటుంబ వేదిక" onClick={() => go("family")} />
      <Note />
    </div>
  );
}
