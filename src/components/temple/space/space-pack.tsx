// SEC-16 Kshetra Packages on the temple page and the pilgrimage-list page (owner, 17 Dec 2026).
// Telugu headings; the stored details are English for now (said once). Each part folds, so the page stays short.
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ENGLISH_NOTE_TE,
  STORED_NOTE_TE,
  callNumbers,
  linksIn,
  liveRouteUrl,
  packRead,
  phraseColumns,
  segmentRouteUrl,
  type GroupPack,
  type PackService,
  type PlacePack,
} from "@/lib/temple-pack";
import { Card, GO, SOFT } from "./space-ui";

function Part({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <details className="rounded-xl border border-[var(--line)] p-3">
      <summary className="min-h-11 cursor-pointer text-lg font-bold">
        {icon} {title}
      </summary>
      <div className="mt-2 space-y-2 leading-relaxed">{children}</div>
    </details>
  );
}
const Line = ({ k, v }: { k: string; v: ReactNode | null | undefined }) =>
  v === null || v === undefined || v === "" ? null : (
    <p>
      <b>{k}:</b> {v}
    </p>
  );
const NONE = <p className="text-sm opacity-80">ఈ వివరం ఇంకా సేకరించలేదు.</p>;

function Services({ list }: { list: PackService[] }) {
  if (!list.length) return NONE;
  return (
    <>
      {list.map((s) => (
        <div key={s.service_id} className="rounded-lg border border-[var(--line)] p-2">
          <p className="font-semibold">{s.provider_name}</p>
          <Line k="సేవ" v={s.category} />
          <Line k="వివరాలు" v={s.details} />
          <Line k="ఫోన్" v={s.contact_phone} />
          {[
            ...new Set([
              ...(s.official_url ? [s.official_url] : []),
              ...linksIn(s.booking_portals),
            ]),
          ].map((u) => (
            <a key={u} className="block underline" href={u} target="_blank" rel="noreferrer">
              🔗 {u.replace(/^https:\/\//, "").replace(/\/$/, "")}
            </a>
          ))}
        </div>
      ))}
    </>
  );
}

function Emergency({ numbers }: { numbers: string[] }) {
  const list = numbers.length ? numbers : ["112", "108"];
  return (
    <div className="grid grid-cols-2 gap-2">
      {list.map((n) => (
        <a key={n} className={`${GO} text-center`} href={`tel:${n}`}>
          📞 {n}
        </a>
      ))}
    </div>
  );
}

export function PlacePackView({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["kb-pack-place", id],
    queryFn: () => packRead<PlacePack>("place", id),
    retry: false,
  });
  if (!q.data || !q.data.found) return null;
  const { travel: t, circuits, waters, rituals, services, phrases } = q.data;
  const food = services.map((s) => s.food_water_guidance).filter(Boolean) as string[];
  const cols = phraseColumns(t.local_languages);
  return (
    <Card className="space-y-3">
      <h3 className="text-xl font-bold">🧳 క్షేత్ర యాత్ర సమాచారం</h3>
      <p className="text-sm">
        {STORED_NOTE_TE} {ENGLISH_NOTE_TE}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <a className={GO} href={liveRouteUrl(t)} target="_blank" rel="noreferrer">
          🧭 Google Maps దారి
        </a>
        {t.official_url ? (
          <a className={SOFT} href={t.official_url} target="_blank" rel="noreferrer">
            🌐 అధికారిక సైట్
          </a>
        ) : (
          <span />
        )}
      </div>
      <Part icon="🚆" title="ఎలా చేరాలి">
        <Line k="విమానాశ్రయం" v={t.nearest_airport} />
        <Line k="రైల్వే స్టేషన్" v={t.nearest_railway} />
        <Line k="బస్సు" v={t.bus_hub} />
        <Line k="నడక / ట్రెక్" v={t.trek_required} />
        <Line k="ఎత్తు" v={t.altitude_m !== null ? `${t.altitude_m} మీ.` : null} />
        <Line k="దగ్గరి పుణ్య స్థలాలు" v={t.nearby_sacred_places} />
      </Part>
      <Part icon="🕐" title="వేళలు · దుస్తులు · నియమాలు">
        <Line k="దర్శన వేళలు" v={t.timings_general} />
        <Line k="దుస్తులు" v={t.dress_code} />
        <Line k="ఫొటోలు" v={t.photography_rule} />
        <Line k="మర్యాద" v={t.etiquette_note} />
        {circuits.map((c) => (
          <Line key={c.circuit_id} k={`తప్పనిసరి (${c.name_en})`} v={c.mandatory_rules} />
        ))}
      </Part>
      <Part icon="💧" title="పవిత్ర జలం">
        {waters.length
          ? waters.map((w) => (
              <div key={w.water_id}>
                <p className="font-semibold">
                  {w.name}
                  {w.type ? ` · ${w.type}` : ""}
                </p>
                <Line k="ఎలా తీసుకోవాలి" v={w.collection_rule} />
                <Line k="జాగ్రత్త" v={w.safety_note} />
              </div>
            ))
          : NONE}
      </Part>
      <Part icon="🙏" title="పూజా విధానం">
        {rituals.length
          ? rituals.map((r) => (
              <div key={r.ritual_id}>
                <p className="font-semibold">{r.puja_name}</p>
                <Line k="మంత్రం / సంకల్పం" v={r.mantra_or_sankalpa} />
                <Line k="క్రమం" v={r.sequence} />
                <Line k="తప్పనిసరి / సంప్రదాయం" v={r.mandatory_vs_tradition} />
              </div>
            ))
          : NONE}
      </Part>
      <Part icon="🍛" title="భోజనం · అన్నదానం">
        {food.length ? food.map((f) => <p key={f}>{f}</p>) : NONE}
      </Part>
      <Part icon="⚕️" title="ఆరోగ్యం · వాతావరణం">
        <Line k="జాగ్రత్తలు" v={t.medical_weather_note} />
        {circuits.map((c) => (
          <Line key={c.circuit_id} k={`మంచి కాలం (${c.name_en})`} v={c.best_season} />
        ))}
        {!t.medical_weather_note && !circuits.length && NONE}
      </Part>
      <Part icon="👴" title="వృద్ధులు · దివ్యాంగుల సహాయం">
        {t.senior_disabled_assist ? <p>{t.senior_disabled_assist}</p> : NONE}
      </Part>
      <Part icon="🏨" title="వసతి · రవాణా · బుకింగ్">
        <Services list={services} />
      </Part>
      <Part icon="🚨" title="అత్యవసరం">
        <Emergency
          numbers={[...new Set(services.flatMap((s) => callNumbers(s.emergency_numbers)))]}
        />
      </Part>
      <Part icon="🗣" title="భాషా సహాయం">
        <Line k="స్థానిక భాషలు" v={t.local_languages} />
        {phrases.map((p) => (
          <div key={p.phrase_id} className="rounded-lg border border-[var(--line)] p-2">
            <p className="text-sm font-semibold opacity-80">{p.intent}</p>
            {cols.map((c) =>
              p[c.key] ? (
                <p key={c.key}>
                  <b>{c.te}:</b> {p[c.key]}
                </p>
              ) : null,
            )}
          </div>
        ))}
      </Part>
    </Card>
  );
}

export function GroupPackView({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["kb-pack-group", id],
    queryFn: () => packRead<GroupPack>("group", id),
    retry: false,
  });
  if (!q.data || !q.data.found) return null;
  const { circuit: c, plans, segments, services } = q.data;
  return (
    <Card className="space-y-3">
      <h3 className="text-xl font-bold">🧳 యాత్ర ప్రణాళిక</h3>
      <p className="text-sm">
        {STORED_NOTE_TE} {ENGLISH_NOTE_TE}
      </p>
      <Line k="మంచి కాలం" v={c.best_season} />
      <Line k="తప్పనిసరి నియమాలు" v={c.mandatory_rules} />
      {c.official_url && (
        <a className={SOFT} href={c.official_url} target="_blank" rel="noreferrer">
          🌐 అధికారిక సైట్
        </a>
      )}
      <Part icon="📍" title="మీ ప్రాంతం నుంచి ప్రారంభం">
        {plans.length
          ? plans.map((p) => (
              <div key={p.plan_id} className="rounded-lg border border-[var(--line)] p-2">
                <p className="font-semibold">{p.origin_region}</p>
                <Line k="బయలుదేరే నగరాలు" v={p.starting_hubs} />
                <Line k="ప్రవేశ ద్వారం" v={p.entry_gateway} />
                <Line k="మార్గం" v={p.route_sequence} />
                <Line k="రోజులు" v={p.recommended_days} />
                <Line k="రాత్రి బస" v={p.overnight_stops} />
                <Line k="మరో మార్గం" v={p.alternative_routes} />
              </div>
            ))
          : NONE}
      </Part>
      <Part icon="🛣" title="రోడ్డు మార్గాలు">
        {segments.length
          ? segments.map((s) => (
              <div key={s.segment_id} className="rounded-lg border border-[var(--line)] p-2">
                <p className="font-semibold">
                  {s.from_point} → {s.to_point}
                </p>
                <Line k="దూరం" v={s.distance_km !== null ? `${s.distance_km} కి.మీ.` : null} />
                <Line k="సమయం" v={s.est_duration} />
                <Line k="ఎలా" v={s.mode} />
                <Line k="నడక" v={s.trek_km ? `${s.trek_km} కి.మీ.` : null} />
                <Line k="మధ్యలో ఊర్లు" v={s.intermediate_towns} />
                <Line k="గమనిక" v={s.notes} />
                <a className="underline" href={segmentRouteUrl(s)} target="_blank" rel="noreferrer">
                  🧭 ఈ దారి Google Maps లో (ప్రస్తుత రోడ్డు పరిస్థితి)
                </a>
              </div>
            ))
          : NONE}
      </Part>
      <Part icon="🏨" title="వసతి · రవాణా · బుకింగ్">
        <Services list={services} />
      </Part>
      <Part icon="🚨" title="అత్యవసరం">
        <Emergency
          numbers={[...new Set(services.flatMap((s) => callNumbers(s.emergency_numbers)))]}
        />
      </Part>
    </Card>
  );
}
