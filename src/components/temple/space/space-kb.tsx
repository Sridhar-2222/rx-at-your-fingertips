// క్షేత్ర సముదాయాలు · మార్గాలు (Temple Knowledge DB, CLAUDE 12 Dec 2026). Lists (Jyotirlingas, Shakti Peethas, district
// circuits …) → one list → one place, with Google Maps, a road route in legs and a Wikimedia Commons photo search. Visitors see
// only what a central editor checked against a source and published; editors (temple_space_editors) can switch to "all
// drafts", check a place against a source and publish it, or hide it again. Rules: lib/temple-kb.ts; the database checks again.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  KIND_TE,
  TOPIC_TE,
  kbEdit,
  kbErr,
  kbRead,
  mapUrl,
  photoSearchUrl,
  loadAbout,
  mapSearchUrl,
  placeFromUrl,
  webSearchUrl,
  placeShareText,
  placeSpeech,
  routeLegs,
  type KbCounts,
  type KbGroup,
  type KbGroupKind,
  type KbGroupRow,
  type KbPlace,
  type KbPlaceFull,
} from "@/lib/temple-kb";
import type { View } from "@/lib/sanatana";
import { VoiceBar } from "./space-app-tools";
import { TempleFind } from "./space-find";
import { GroupPackView, PlacePackView } from "./space-pack";
import { Card, Empty, FIELD, GO, Row, SOFT } from "./space-ui";
import { BigButton, ListenButton, SearchBox, ShareButton, useBigText } from "./space-tools";

type Open = { kind: "group"; id: string } | { kind: "place"; id: string } | null;

export function KbView({ keyId }: { keyId: string | null }) {
  const [drafts, setDrafts] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [back, setBack] = useState<Open>(null);
  const [q, setQ] = useState("");
  const big = useBigText();
  // A shared link (?p=<place id>) opens that temple straight away.
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    const p = placeFromUrl(window.location.search);
    const g = u.get("g");
    if (p) setOpen({ kind: "place", id: p });
    else if (g && /^[a-z0-9][a-z0-9-]{1,59}$/.test(g)) setOpen({ kind: "group", id: g });
    const q0 = u.get("q");
    if (q0) setQ(q0.slice(0, 60));
  }, []);
  const editor = useQuery({
    queryKey: ["kb-editor", keyId],
    enabled: !!keyId,
    retry: false,
    queryFn: () =>
      kbEdit<{ editor: boolean }>(keyId!, "me")
        .then(() => true)
        .catch(() => false),
  });
  const all = drafts && editor.data === true && !!keyId;
  const read = <R,>(op: string, args: Record<string, unknown> = {}) =>
    all ? kbEdit<R>(keyId!, op, args) : kbRead<R>(op, args);
  const counts = useQuery({ queryKey: ["kb-counts"], queryFn: () => kbRead<KbCounts>("counts") });
  const groups = useQuery({
    queryKey: ["kb-groups", all],
    queryFn: () => read<KbGroupRow[]>("groups"),
  });
  const found = useQuery({
    queryKey: ["kb-search", all, q],
    enabled: q.trim().length >= 2,
    queryFn: () => read<KbPlace[]>("search", { q }),
  });

  if (open?.kind === "group")
    return (
      <div style={big.style}>
        <GroupPage
          id={open.id}
          read={read}
          all={all}
          onBack={() => setOpen(null)}
          onPlace={(id) => {
            setBack(open);
            setOpen({ kind: "place", id });
          }}
        />
      </div>
    );
  if (open?.kind === "place")
    return (
      <div style={big.style}>
        <PlacePage
          id={open.id}
          read={read}
          all={all}
          keyId={keyId}
          onBack={() => {
            setOpen(back);
            setBack(null);
          }}
          onGroup={(id) => setOpen({ kind: "group", id })}
        />
      </div>
    );

  const list = groups.data ?? [];
  const byKind = (k: KbGroupKind) => list.filter((g) => g.kind === k);
  return (
    <div className="space-y-4" style={big.style}>
      <div className="flex justify-end">
        <BigButton big={big.big} onClick={big.toggle} />
      </div>
      <SearchBox
        value={q}
        onChange={setQ}
        placeholder="ఏ గుడి అయినా వెతకండి — పేరు, ఊరు లేదా దైవం"
      />
      <Card>
        <p className="text-sm">
          సేకరించినవి: <b>{counts.data?.places ?? "…"}</b> క్షేత్రాలు ·{" "}
          <b>{counts.data?.groups ?? "…"}</b> సముదాయాలు · <b>{counts.data?.topics ?? "…"}</b>{" "}
          పండుగలు, వ్రతాలు, దీక్షలు, జ్ఞాన అంశాలు
        </p>
        <p className="mt-1 text-sm">
          అధికారిక మూలంతో సరిచూసినవి: <b>{counts.data?.places_verified ?? "…"}</b> · మిగతావి
          "సమీక్షలో"
        </p>
        {editor.data === true && (
          <label className="mt-3 flex min-h-12 items-center gap-3 text-base font-semibold">
            <input
              type="checkbox"
              className="h-6 w-6"
              checked={drafts}
              onChange={(e) => setDrafts(e.target.checked)}
            />
            ఎడిటర్: సమీక్షలో ఉన్నవన్నీ చూపించు
          </label>
        )}
      </Card>
      {q.trim().length >= 2 ? (
        <div className="space-y-2">
          {found.isLoading && <p>వెతుకుతున్నాం…</p>}
          {found.error && <p role="alert">{kbErr(found.error)}</p>}
          {found.data?.length === 0 && <Empty t="మా జాబితాలో ఇంకా లేదు. ఇంటర్నెట్‌లో చూడండి:" />}
          {found.data && (
            <div className="grid grid-cols-2 gap-2">
              <a className={SOFT} href={webSearchUrl(q)} target="_blank" rel="noreferrer">
                🔎 Google లో వెతకండి
              </a>
              <a className={SOFT} href={mapSearchUrl(q)} target="_blank" rel="noreferrer">
                🗺 మ్యాప్‌లో చూడండి
              </a>
            </div>
          )}
          {found.data?.map((p) => (
            <PlaceRow
              key={p.id}
              p={p}
              onClick={() => {
                setBack(null);
                setOpen({ kind: "place", id: p.id });
              }}
            />
          ))}
        </div>
      ) : (
        <>
          {groups.error && <p role="alert">{kbErr(groups.error)}</p>}
          {!groups.isLoading && list.length === 0 && (
            <Empty t="క్షేత్రాల వివరాలను అధికారిక మూలాలతో సరిచూస్తున్నాం. సరిచూసినవి ఇక్కడ కనిపిస్తాయి." />
          )}
          {(["traditional", "geography", "curated"] as KbGroupKind[]).map((k) =>
            byKind(k).length ? (
              <section key={k} className="space-y-2">
                <h2 className="text-lg font-bold">{KIND_TE[k]}</h2>
                {byKind(k).map((g) => (
                  <Row
                    key={g.id}
                    icon={k === "traditional" ? "🕉" : k === "geography" ? "📍" : "🧭"}
                    label={g.name_te}
                    sub={`${g.members} క్షేత్రాలు${g.expected_count && g.members < g.expected_count ? ` (మొత్తం ${g.expected_count}లో)` : ""}${g.verification === "verified" ? "" : " · సమీక్షలో"}`}
                    onClick={() => setOpen({ kind: "group", id: g.id })}
                  />
                ))}
              </section>
            ) : null,
          )}
        </>
      )}
    </div>
  );
}

const placeSub = (p: KbPlace) =>
  [p.deity_te, [p.district_en, p.state_te ?? p.state_en].filter(Boolean).join(", ")]
    .filter(Boolean)
    .join(" · ");
function PlaceRow({ p, onClick }: { p: KbPlace; onClick: () => void }) {
  return (
    <Row
      icon={p.entity_type === "confluence" ? "🌊" : p.entity_type === "jatara" ? "🚩" : "🛕"}
      label={p.name_te}
      sub={placeSub(p) + (p.verification === "verified" ? "" : " · సమీక్షలో")}
      onClick={onClick}
    />
  );
}

type Read = <R>(op: string, args?: Record<string, unknown>) => Promise<R>;

function GroupPage({
  id,
  read,
  all,
  onBack,
  onPlace,
}: {
  id: string;
  read: Read;
  all: boolean;
  onBack: () => void;
  onPlace: (id: string) => void;
}) {
  const g = useQuery({
    queryKey: ["kb-group", all, id],
    queryFn: () => read<KbGroup>("group", { id }),
  });
  if (g.isLoading) return <p>తెరుస్తున్నాం…</p>;
  if (g.error || !g.data)
    return (
      <>
        <button type="button" className={SOFT} onClick={onBack}>
          ‹ వెనక్కి
        </button>
        <p role="alert">{kbErr(g.error)}</p>
      </>
    );
  const legs = routeLegs(g.data.places);
  return (
    <div className="space-y-3">
      <button type="button" className={SOFT} onClick={onBack}>
        ‹ సముదాయాలు
      </button>
      <Card>
        <h2 className="text-xl font-bold">{g.data.name_te}</h2>
        <p className="text-sm opacity-80">{g.data.name_en}</p>
        {g.data.about_te && <p className="mt-2">{g.data.about_te}</p>}
        {g.data.variant_note && <p className="mt-2 text-sm">ℹ️ {g.data.variant_note}</p>}
        {g.data.verification !== "verified" && (
          <p className="mt-2 text-sm font-semibold">
            సమీక్షలో ఉంది — ఇంకా అధికారిక మూలంతో సరిచూడలేదు.
          </p>
        )}
      </Card>
      <GroupPackView id={g.data.id} />
      {g.data.places.length === 0 && <Empty t="సరిచూసిన క్షేత్రాలు ఇంకా లేవు" />}
      {g.data.places.map((p) => (
        <PlaceRow key={p.id} p={p} onClick={() => onPlace(p.id)} />
      ))}
      {legs.length > 0 && (
        <Card>
          <h3 className="font-bold">🛣 రోడ్డు మార్గం (Google Maps)</h3>
          <p className="text-sm">
            జాబితా వరుసలోనే; దూరం, సమయం Google Maps చూపిస్తుంది. ఒక్కో భాగంలో 4 క్షేత్రాల వరకు.
          </p>
          <div className="mt-2 grid gap-2">
            {legs.map((l, i) => (
              <a key={i} className={SOFT} href={l.url} target="_blank" rel="noreferrer">
                భాగం {i + 1}: {l.from ? `${l.from.name_te} → ` : "మీరు ఉన్న చోటు → "}
                {l.stops.map((s) => s.name_te).join(" → ")}
              </a>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function PlacePage({
  id,
  read,
  all,
  keyId,
  onBack,
  onGroup,
}: {
  id: string;
  read: Read;
  all: boolean;
  keyId: string | null;
  onBack: () => void;
  onGroup: (id: string) => void;
}) {
  const p = useQuery({
    queryKey: ["kb-place", all, id],
    queryFn: () => read<KbPlaceFull>("place", { id }),
  });
  const about = useQuery({ queryKey: ["kb-about"], queryFn: loadAbout, staleTime: Infinity });
  if (p.isLoading) return <p>తెరుస్తున్నాం…</p>;
  if (p.error || !p.data)
    return (
      <>
        <button type="button" className={SOFT} onClick={onBack}>
          ‹ వెనక్కి
        </button>
        <p role="alert">{kbErr(p.error)}</p>
      </>
    );
  const x = p.data;
  return (
    <div className="space-y-3">
      <button type="button" className={SOFT} onClick={onBack}>
        ‹ వెనక్కి
      </button>
      <Card>
        <h2 className="text-xl font-bold">{x.name_te}</h2>
        <p className="text-sm opacity-80">{x.name_en}</p>
        {about.data?.[x.id] ? (
          <p className="mt-2 leading-relaxed">{about.data[x.id]}</p>
        ) : (
          <>
            {x.deity_te && <p className="mt-2">దైవం: {x.deity_te}</p>}
            <p>
              {[x.place_en, x.district_en && `${x.district_en} జిల్లా`, x.state_te ?? x.state_en]
                .filter(Boolean)
                .join(", ")}
            </p>
            {x.summary_te && <p className="mt-2">{x.summary_te}</p>}
          </>
        )}
        {x.doubt && <p className="mt-2 text-sm">ℹ️ {x.doubt}</p>}
        <p className="mt-2 text-sm font-semibold">
          {x.verification === "verified"
            ? `✓ సరిచూసింది: ${x.source_note ?? ""}`
            : "సమీక్షలో ఉంది — ఇంకా అధికారిక మూలంతో సరిచూడలేదు."}
        </p>
        {x.official_url && (
          <a
            className="mt-2 block underline"
            href={x.official_url}
            target="_blank"
            rel="noreferrer"
          >
            అధికారిక వెబ్‌సైట్
          </a>
        )}
      </Card>
      <div className="grid grid-cols-2 gap-2">
        <ListenButton text={placeSpeech(x, about.data?.[x.id])} />
        <ShareButton text={placeShareText(x, x.groups)} />
      </div>
      <PlacePackView id={x.id} />
      {x.entity_type !== "other" && x.state_en && (
        <div className="grid grid-cols-2 gap-2">
          <a className={GO} href={mapUrl(x)} target="_blank" rel="noreferrer">
            🗺 మ్యాప్ / దారి
          </a>
          <a className={SOFT} href={photoSearchUrl(x)} target="_blank" rel="noreferrer">
            📷 ఫొటోలు (Commons)
          </a>
        </div>
      )}
      <p className="text-xs opacity-75">
        ఫొటోలు Wikimedia Commons లో ఉచిత లైసెన్స్‌తో, రచయిత పేరుతో ఉంటాయి; సరిచూసిన ఫొటో ఇంకా ఇక్కడ
        పెట్టలేదు.
      </p>
      {x.groups.length > 0 && (
        <Card>
          <h3 className="font-bold">ఈ క్షేత్రం ఉన్న సముదాయాలు</h3>
          <div className="mt-2 grid gap-2">
            {x.groups.map((g) => (
              <Row key={g.id} icon="🕉" label={g.name_te} onClick={() => onGroup(g.id)} />
            ))}
          </div>
        </Card>
      )}
      {x.shrines.length > 0 && (
        <Card>
          <h3 className="font-bold">ఇక్కడి సన్నిధులు</h3>
          <ul className="mt-1 list-disc pl-5">
            {x.shrines.map((s) => (
              <li key={s.id}>{s.name_te}</li>
            ))}
          </ul>
        </Card>
      )}
      {x.topics.length > 0 && (
        <Card>
          <h3 className="font-bold">పండుగలు · వ్రతాలు · దీక్షలు · పూజలు</h3>
          <ul className="mt-1 list-disc pl-5">
            {x.topics.map((t) => (
              <li key={t.id}>
                {TOPIC_TE[t.kind] ?? t.kind}: {t.name_te}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {all && keyId && <EditorBox keyId={keyId} place={x} />}
    </div>
  );
}

function EditorBox({ keyId, place }: { keyId: string; place: KbPlaceFull }) {
  const qc = useQueryClient();
  const [src, setSrc] = useState("");
  const [pub, setPub] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (op: "verify" | "hide") => {
    setBusy(true);
    setMsg(null);
    try {
      await kbEdit(
        keyId,
        op,
        op === "verify"
          ? { what: "place", id: place.id, source: src.trim(), publish: pub }
          : { what: "place", id: place.id },
      );
      setMsg(op === "verify" ? "సరిచూసినట్లు నమోదైంది" : "దాచాము");
      await qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kb-") });
    } catch (e) {
      setMsg(kbErr(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <h3 className="font-bold">ఎడిటర్: అధికారిక మూలంతో సరిచూడండి</h3>
      <input
        className={`${FIELD} mt-2`}
        value={src}
        onChange={(e) => setSrc(e.target.value)}
        placeholder="https://… అధికారిక పేజీ లేదా పుస్తకం పేరు, సంవత్సరం"
      />
      <label className="mt-2 flex min-h-12 items-center gap-3">
        <input
          type="checkbox"
          className="h-6 w-6"
          checked={pub}
          onChange={(e) => setPub(e.target.checked)}
        />{" "}
        భక్తులకు చూపించు
      </label>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          className={GO}
          disabled={busy || src.trim().length < 12}
          onClick={() => void run("verify")}
        >
          ✓ సరిచూశాను
        </button>
        <button
          type="button"
          className={SOFT}
          disabled={busy || place.visibility !== "public"}
          onClick={() => void run("hide")}
        >
          దాచు
        </button>
      </div>
      {msg && (
        <p role="status" className="mt-2">
          {msg}
        </p>
      )}
    </Card>
  );
}

/** Open the temple lists screen with a search (q) or one list (g) already open. */
export function openKb(go: (v: View) => void, args: { q?: string; g?: string }) {
  go("kbgroups");
  const u = new URL(window.location.href);
  if (args.q) u.searchParams.set("q", args.q);
  if (args.g) u.searchParams.set("g", args.g);
  window.history.replaceState(null, "", u.toString());
}

/** పుణ్యక్షేత్రాలు header (owner, 16 Dec 2026): 🔊 reads what is here, 🎤 opens a screen or searches a temple name. */
export function YatraTalk({
  go,
  onSignIn,
  onLocation,
}: {
  go: (v: View) => void;
  onSignIn: () => void;
  onLocation: () => void;
}) {
  const [ask, setAsk] = useState<{ q: string; n: number } | null>(null);
  const counts = useQuery({ queryKey: ["kb-counts"], queryFn: () => kbRead<KbCounts>("counts") });
  const groups = useQuery({
    queryKey: ["kb-groups", false],
    queryFn: () => kbRead<KbGroupRow[]>("groups"),
  });
  const kinds = (groups.data ?? [])
    .filter((g) => g.kind === "traditional")
    .map((g) => g.name_te.replace(/\s*\(.*?\)/g, ""));
  const speech = [
    "పుణ్యక్షేత్రాల విభాగానికి స్వాగతం",
    `ఇక్కడ ${counts.data?.places ?? "వందల"} క్షేత్రాల వివరాలు ఉన్నాయి`,
    kinds.length ? `యాత్రల రకాలు: ${kinds.slice(0, 8).join(", ")}, ఇంకా మరెన్నో` : null,
    "భారతదేశంలో ఏ ఆలయమైనా, మైక్ నొక్కి పేరు చెప్పండి. చిరునామా, ఆలయ వివరాలు, చరిత్ర, వసతి, స్థానిక ప్రయాణం వివరాలు చూపిస్తాం. దారి కోసం గూగుల్ మ్యాప్స్ బటన్ ఉంటుంది",
  ]
    .filter(Boolean)
    .join(". ");
  return (
    <VoiceBar
      go={go}
      onSignIn={onSignIn}
      onLocation={onLocation}
      yatra={{
        speech,
        title: "🚩 మీ ఆలయాల గురించి వినండి, మాట్లాడండి",
        onUnknown: (heard) => setAsk({ q: heard, n: Date.now() }),
        children: <TempleFind ask={ask} />,
      }}
    />
  );
}

/** The later part of the పుణ్యక్షేత్రాలు screen: every traditional pilgrimage list with its count. */
export function YatraKinds({ go }: { go: (v: View) => void }) {
  const groups = useQuery({
    queryKey: ["kb-groups", false],
    queryFn: () => kbRead<KbGroupRow[]>("groups"),
  });
  const list = (groups.data ?? []).filter((g) => g.kind === "traditional");
  if (!list.length) return null;
  return (
    <section className="mt-6 space-y-2">
      <h2 className="text-xl font-bold">🕉 యాత్రల రకాలు</h2>
      {list.map((g) => (
        <Row
          key={g.id}
          icon="🛕"
          label={g.name_te}
          sub={`${g.members} క్షేత్రాలు${g.expected_count && g.members < g.expected_count ? ` (మొత్తం ${g.expected_count}లో)` : ""}`}
          onClick={() => openKb(go, { g: g.id })}
        />
      ))}
      <Row icon="📍" label="రాష్ట్రాలు, జిల్లాల వారీ · మరిన్ని" onClick={() => go("kbgroups")} />
    </section>
  );
}
