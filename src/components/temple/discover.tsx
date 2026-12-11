// Temple discovery, slice 1 (supervisor job #TEMPLE-DISCOVERY-20261212): Jyotirlingas and Pancharamas as a Telugu-first list.
// One button, one feature: pick a list (or type/say a word) -> list of temples with state and district -> tap one -> photo on tap,
// map, route, lists it belongs to. Back and Home always work. STAGED data: the screen says so and claims no photo, coordinate or route.
import { useMemo, useState } from "react";
import { PALETTES } from "@/lib/sanatana";
import { DISCOVERY_PARENT } from "./discover-closed";
import { Card, Empty, GO, SOFT, FIELD, vars } from "./space/space-ui";
import {
  DISCOVERY_NAME, discoveryCounts, groupsInOrder, groupsOfTemple, hasDirections, isListVariant, mapUrl, samePlaceAs, photoSearchUrl, routeUrl, searchTemples, templeById, MA_GUDI_NAME,
} from "@/lib/temple-discovery";

const KIND_TE = { traditional: "సంప్రదాయ జాబితా", regional: "ప్రాంతీయ", curated: "ఎంపిక చేసినది" } as const;

export function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [photo, setPhoto] = useState(false);
  const found = useMemo(() => searchTemples(query, group), [query, group]);
  const open = openId ? templeById(openId) : undefined;
  const counts = discoveryCounts();
  const back = () => { if (open) { setOpenId(null); setPhoto(false); } else window.location.assign(DISCOVERY_PARENT); }; // deterministic parent, also on direct entry

  return (
    <div lang="te" style={vars(PALETTES.home)} className="min-h-screen bg-[var(--bg)] pb-10 text-[var(--text)]">
      <div className="mx-auto max-w-xl">
        <header className="bg-[var(--band)] px-4 pb-4 pt-3 text-[var(--band-text)] shadow">
          <div className="flex gap-2">
            <button className="min-h-11 rounded-full border border-current/30 px-4 text-sm font-semibold" onClick={back}>← వెనుకకు</button>
            <a className="inline-flex min-h-11 items-center rounded-full border border-current/30 px-4 text-sm font-semibold" href={DISCOVERY_PARENT}>🏠 Temple Circles</a>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold">{DISCOVERY_NAME}</h1>
          <p className="mt-1 text-sm opacity-90">జ్యోతిర్లింగాలు · పంచారామాలు · శక్తి పీఠాలు</p>
        </header>
        <main className="space-y-4 px-4 py-4">
          <div data-draft-banner className="rounded-xl border border-dashed border-[var(--line)] px-3 py-2 text-sm">
            సమీక్షలో ఉన్న ప్రాథమిక జాబితా. ఇంకా ఏ వివరమూ ధృవీకరించలేదు ({counts.staged} దేవాలయాలు). ఫోటోలు, దూరాలు ఇవ్వలేదు. · Draft list under review; nothing verified yet.
          </div>
          {open ? (
            <Detail id={open.id} photo={photo} onPhoto={() => setPhoto(true)} onOpen={(i) => { setPhoto(false); setOpenId(i); }} />
          ) : (
            <>
              <input
                className={FIELD} value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="దేవాలయం, రాష్ట్రం, జిల్లా · temple, state, district" aria-label="వెతకండి"
              />
              <div className="flex flex-wrap gap-2" role="group" aria-label="జాబితాలు">
                <button className={group === null ? GO : SOFT} onClick={() => setGroup(null)}>అన్నీ ({counts.temples})</button>
                {groupsInOrder().map((g) => (
                  <button key={g.id} className={group === g.id ? GO : SOFT} onClick={() => setGroup(g.id)} title={KIND_TE[g.kind]}>
                    {g.te} ({g.members.length})
                  </button>
                ))}
              </div>
              {found.length === 0 ? <Empty t="ఏదీ దొరకలేదు. వేరే పదం ప్రయత్నించండి." /> : (
                <ul className="space-y-2">
                  {found.map((t) => (
                    <li key={t.id}>
                      <button className="block w-full rounded-2xl border border-[var(--line)] bg-[var(--card)] p-3 text-left" onClick={() => setOpenId(t.id)}>
                        <span className="block text-lg font-bold">{t.te}</span>
                        <span className="block text-sm opacity-80">{t.en}</span>
                        <span className="block text-sm">{[t.state, t.district].filter(Boolean).join(" · ")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          <p className="text-center text-xs opacity-70">{MA_GUDI_NAME}</p>
        </main>
      </div>
    </div>
  );
}

function Detail({ id, photo, onPhoto, onOpen }: { id: string; photo: boolean; onPhoto: () => void; onOpen: (id: string) => void }) {
  const t = templeById(id)!;
  const lists = groupsOfTemple(id);
  return (
    <Card className="space-y-3">
      <h2 className="text-2xl font-bold">{t.te}</h2>
      <p className="text-sm opacity-80">{t.en} · {t.deity}</p>
      <p>{[t.state, t.district, t.locality].filter(Boolean).join(" · ")}</p>
      {isListVariant(t) && (
        <div data-list-variant className="rounded-xl border border-[var(--line)] p-3 text-sm">ఈ పీఠం ఉన్న స్థలం జాబితాను బట్టి మారుతుంది. ఇది ఖచ్చితమని చెప్పడం లేదు.</div>
      )}
      {samePlaceAs(t).length > 0 && (
        <div className="text-sm">
          <span className="font-semibold">ఇదే క్షేత్రంలో: </span>
          {samePlaceAs(t).map((o) => <button key={o.id} className="underline" onClick={() => onOpen(o.id)}>{o.te}</button>)}
        </div>
      )}
      {photo ? (
        (
          <div className="rounded-xl border border-dashed border-[var(--line)] p-4 text-center text-sm">
            <p>ఈ దేవాలయానికి లైసెన్స్ ఉన్న ఫోటో ఇంకా లేదు. తప్పు ఫోటో చూపము.</p>
            <a className="mt-2 inline-block underline" href={photoSearchUrl(t)} target="_blank" rel="noreferrer">Wikimedia Commons లో వెతకండి</a>
          </div>
        )
      ) : (
        <button className={SOFT} onClick={onPhoto}>📷 ఫోటో చూడండి</button>
      )}
      {hasDirections(t) ? (
        <div className="grid grid-cols-2 gap-2">
          <a className={SOFT} href={mapUrl(t)} target="_blank" rel="noreferrer">🗺️ మ్యాప్</a>
          <a className={GO} href={routeUrl(t)} target="_blank" rel="noreferrer">➡️ దారి</a>
        </div>
      ) : (
        <div data-no-directions className="text-sm">స్థలం ఖచ్చితం కాకపోవడం వల్ల మ్యాప్, దారి ఇంకా ఇవ్వడం లేదు.</div>
      )}
      <div>
        <p className="text-sm font-semibold">ఈ జాబితాలలో ఉంది</p>
        <ul className="list-disc pl-5 text-sm">{lists.map((g) => <li key={g.id}>{g.te}</li>)}</ul>
      </div>
      <p className="text-xs opacity-70">వివరాలు సమీక్షలో ఉన్నాయి ({t.review}). దూరం, సమయం ఇవ్వడం లేదు, మ్యాప్ లో చూడండి.</p>
    </Card>
  );
}
