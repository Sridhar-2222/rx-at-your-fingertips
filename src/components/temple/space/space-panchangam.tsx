// పంచాంగం subject page: pick a town and a date, see the five limbs with their end times. Loaded only when opened, because
// the astronomy library is large. Nothing is saved or sent.
import { useEffect, useMemo, useState } from "react";
import { istDay, panchangamOf, shiftDay, type Limb, type Part } from "@/lib/panchangam";
import { TOWNS, istClock, istDate, type Town } from "@/lib/sky";
import { Card, FIELD, SOFT } from "./space-ui";

const LIMBS: { id: Limb; te: string; what: string }[] = [
  { id: "tithi", te: "తిథి", what: "సూర్యుడికి, చంద్రుడికి మధ్య ఉన్న కోణం" },
  { id: "nakshatra", te: "నక్షత్రం", what: "చంద్రుడు ఉన్న ఆకాశ భాగం" },
  { id: "yoga", te: "యోగం", what: "సూర్య, చంద్ర స్థానాల మొత్తం (యోగాసనం కాదు)" },
  { id: "karana", te: "కరణం", what: "తిథిలో సగం" },
];
const SOURCE = "https://packolkata.imd.gov.in/panchang/en/preface";

/** End time to the nearest minute, as printed panchangams give it; the date is added when it falls on another day. */
function until(end: Date, day: string): string {
  const t = new Date(Math.round(end.getTime() / 60000) * 60000);
  return istDay(t) === day ? istClock(t) : `${istDate(t).split(",")[0]}, ${istClock(t)}`;
}

export default function PanchangamView() {
  const [today, setToday] = useState("");
  const [day, setDay] = useState("");
  const [town, setTown] = useState<Town>(TOWNS[0]!);
  useEffect(() => {
    const d = istDay(new Date());
    setToday(d);
    setDay(d);
  }, []);
  const p = useMemo(() => (day ? panchangamOf(day, town.lat, town.lng) : null), [day, town]);
  const noon = new Date(`${day}T12:00:00+05:30`);

  return (
    <div className="space-y-3" data-testid="topic-panchangam">
      <Card>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            ఊరు
            <select
              className={FIELD}
              value={town.id}
              onChange={(e) => setTown(TOWNS.find((t) => t.id === e.target.value) ?? TOWNS[0]!)}
            >
              {TOWNS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.te}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            తేదీ
            <input
              type="date"
              className={FIELD}
              min="1950-01-01"
              max="2100-12-31"
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          </label>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button
            type="button"
            className={SOFT}
            disabled={!p}
            onClick={() => setDay(shiftDay(day, -1))}
          >
            ← ముందు రోజు
          </button>
          <button type="button" className={SOFT} onClick={() => setDay(today)}>
            ఈ రోజు
          </button>
          <button
            type="button"
            className={SOFT}
            disabled={!p}
            onClick={() => setDay(shiftDay(day, 1))}
          >
            తర్వాత రోజు →
          </button>
        </div>
      </Card>
      {!p ? (
        <Card>
          <p>{today && "తేదీ ఎంచుకోండి"}</p>
        </Card>
      ) : (
        <>
          <Card>
            <h2 className="text-xl font-bold" data-testid="pan-date">
              {istDate(noon).replace(",", ` ${day.slice(0, 4)},`)}
            </h2>
            <p className="mt-1">
              🌅 సూర్యోదయం <b>{until(p.rise, day)}</b>
            </p>
            <p>
              🌇 సూర్యాస్తమయం <b>{until(p.set, day)}</b>
            </p>
          </Card>
          {LIMBS.map((l) => (
            <Card key={l.id}>
              <h2 className="text-sm font-semibold opacity-80">{l.te}</h2>
              <div data-testid={`pan-${l.id}`}>
                {p[l.id].map((x: Part) => (
                  <p key={x.end.getTime()} className="mt-1">
                    <b className="text-lg">{x.name}</b>{" "}
                    <span className="whitespace-nowrap">· {until(x.end, day)} వరకు</span>
                  </p>
                ))}
              </div>
              <p className="mt-1 text-xs opacity-70">{l.what}</p>
            </Card>
          ))}
        </>
      )}
      <Card>
        <p className="font-semibold">⚠️ పండితులు ఇంకా సరిచూడలేదు</p>
        <p className="mt-1 text-sm">
          ఇది లాహిరి అయనాంశంతో చేసిన లెక్క. సూర్యోదయం నుంచి మరుసటి సూర్యోదయం వరకు చూపిస్తుంది. మీ
          ఊరి పంచాంగంతో తేడా ఉండవచ్చు; పండుగ, వ్రతం, ముహూర్తం కోసం మీ పూజారిని లేదా పంచాంగాన్ని
          అడగండి.
        </p>
        <a
          className="mt-2 inline-flex min-h-11 items-center text-sm underline"
          href={SOURCE}
          target="_blank"
          rel="noreferrer"
        >
          భారత ప్రభుత్వ రాష్ట్రీయ పంచాంగం ↗
        </a>
      </Card>
    </div>
  );
}
