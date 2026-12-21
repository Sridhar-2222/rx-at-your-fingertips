// Devotee screens of Sanatana AI. Read-only views plus the devotee's own actions (join a programme, send a picture,
// ask for pilgrimage help, raise a complaint). Pujari tools live only in space-pujari.tsx. Rules are in the database.
import { saveFile } from "@/lib/sanatani-app";
import { KSHETRAS, filterKshetras } from "@/lib/sanatana-kshetras";
import { kshetraDo, kshetraList, spaceErr, type KshetraRow } from "@/lib/temple-space";
import { useEffect, useState, type ReactNode } from "react";
import {
  PROGRAMME_KINDS,
  mapsLink,
  programmeAudio,
  spaceProgrammes,
  type Programme,
} from "@/lib/temple-space";
import { embedOf, whenText } from "@/lib/temple";
import {
  PROGRAMME_TYPES,
  darshanSplit,
  spaceImage,
  shrinkPhoto,
  type Media,
  type Post,
  type SpaceMe,
  type SpacePublic,
  type SubKind,
} from "@/lib/temple-space";
import { topicOf, type Topic } from "@/lib/sanatana-topics";
import { FAMILY_LINKS, OTHER_SERVICES, DEMO_COPY, ticketId, type View } from "@/lib/sanatana";
import { templesTabFrom, templesTabUrl } from "@/lib/temples-tab";
import { sevaTabFrom, sevaTabUrl, type SevaTab } from "@/lib/seva-tab";
import { MAHADEV_LINKS, MAHADEV_PAGES, mahadevSubFrom, type MahadevSub } from "@/lib/mahadev";
import { KNOWLEDGE, KNOWLEDGE_REFS, TEMPLE_FACTS, TEMPLE_REFS } from "@/lib/sanatana-content";
import { FRESH_TEXT, freshness } from "@/lib/freshness";
import { RefLinks, Sections } from "./space-reference";
import { TempleUpdates } from "./space-updates";
import { TempleHomeTop } from "./space-home-box";
import { addToSavedPlan, YATRA_EVENT,
  YATRA_KEY,
  addStop,
  kmText,
  mapsRoute,
  moveStop,
  nearby,
  readPlan,
  removeStop,
  yatraText,
  type Place,
  type Stop,
} from "@/lib/yatra";
import { Card, Empty, FIELD, GO, Row, SOFT, share } from "./space-ui";
import { CircleJoin } from "./space-circle";

export type Act = (
  op: string,
  args?: Record<string, unknown>,
  t?: string | null,
) => Promise<unknown>;
export type Pub = SpacePublic | undefined;

export function Photo({ m }: { m: Media }) {
  const [src, setSrc] = useState<string | null>(m.image ?? null);
  useEffect(() => {
    if (!src)
      void spaceImage(m.id)
        .then(setSrc)
        .catch(() => undefined);
  }, [m.id, src]);
  return src ? (
    <div className="space-y-1">
      <img src={src} alt={m.caption ?? ""} loading="lazy" className="w-full rounded-xl" />
      {/* #593: approved temple photos may be saved; inside the app this opens the phone's Save/Share sheet */}
      <button
        type="button"
        className="min-h-10 rounded-full border px-3 text-xs font-semibold"
        onClick={() =>
          void fetch(src)
            .then((r) => r.blob())
            .then((b) => saveFile(b, `${(m.caption ?? "temple-photo").slice(0, 40)}.jpg`))
        }
      >
        ⬇️ సేవ్ చేయండి
      </button>
    </div>
  ) : (
    <div className="h-40 rounded-xl bg-[var(--bg)]" />
  );
}

function Video({ id, title }: { id: string | null; title: string }) {
  const src = embedOf(id);
  return src ? (
    <iframe
      title={title}
      src={src}
      loading="lazy"
      className="aspect-video w-full rounded-xl"
      allow="autoplay; encrypted-media; picture-in-picture"
      allowFullScreen
    />
  ) : null;
}

// ---------- Temples (profile) ----------
export function TemplesView({
  pub,
  go,
  keyId,
  temples = [],
  act,
  initial = "local",
}: {
  pub: Pub;
  go: (v: View) => void;
  keyId?: string | null;
  temples?: Place[];
  act?: Act;
  /** The తీర్థయాత్రలు door opens the famous kshetras tab first. */
  initial?: "local" | "national";
}) {
  const [tab, setTabState] = useState<"local" | "national">(initial);
  // The tab is kept in the address so Back and reload return to it; ?t= wins over the door's own tab.
  useEffect(() => {
    const read = () => setTabState(templesTabFrom(new URLSearchParams(window.location.search).get("t"), initial));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [initial]);
  const setTab = (k: "local" | "national") => {
    if (k === tab) return;
    setTabState(k);
    const view = new URLSearchParams(window.location.search).get("v") === "kshetras" ? "kshetras" : "temples";
    window.history.pushState(null, "", templesTabUrl(window.location.pathname, view, k));
  };
  const t = pub?.temple;
  const photos = (pub?.media ?? []).filter((m) => m.kind === "photo").slice(0, 4);
  const tabs = (
    <div className="grid grid-cols-2 gap-2">
      <button className={tab === "local" ? GO : SOFT} onClick={() => setTab("local")}>
        🏘️ నా ఊరి గుడులు
      </button>
      <button className={tab === "national" ? GO : SOFT} onClick={() => setTab("national")}>
        🛕 ప్రసిద్ధ క్షేత్రాలు
      </button>
    </div>
  );
  if (tab === "national")
    return (
      <div className="space-y-3">
        {tabs}
        <p className="rounded-xl border border-[var(--line)] px-3 py-2 text-sm opacity-80">
          దేశవ్యాప్త ప్రసిద్ధ క్షేత్రాల వివరాలను కేంద్ర బృందం ఉంచుతుంది. దర్శన సమయాలు, సేవల ధరలు ఆ
          ఆలయ అధికారిక కార్యాలయం నుండే తెలుసుకోండి.
        </p>
        <KshetraList keyId={keyId ?? null} />
        <Sections list={TEMPLE_FACTS} />
        <RefLinks title="ఆలయాల అధికారిక సమాచారం" list={TEMPLE_REFS} />
        <button className={GO} onClick={() => go("pilgrimage")}>
          🚩 యాత్ర సహాయం కావాలి
        </button>
      </div>
    );
  if (!t)
    return (
      <div className="space-y-3">
        {tabs}
        <Empty t="ఆలయం ఎంచుకోండి" />
        <Row icon="🛕" label="ప్రసిద్ధ క్షేత్రాలు" sub="జ్యోతిర్లింగాలు, పంచభూత స్థలాలు, చార్ ధామ్" onClick={() => setTab("national")} />
        <Row icon="🚩" label="దగ్గరలోని గుడులు, యాత్ర" sub="నా యాత్ర ప్రణాళిక, దగ్గరి గుడులు" href="/temple/yatra" />
      </div>
    );
  return (
    <div className="space-y-3">
      {tabs}
      <TempleHomeTop temple={t.id} keyId={keyId ?? null} go={go} />
      <Card>
        <h3 className="font-display text-2xl font-bold">{t.name}</h3>
        {t.town && <p className="opacity-80">📍 {t.town}</p>}
        {t.deity && <p className="mt-2">🕉️ {t.deity}</p>}
        {t.timings && <p className="mt-1">🕘 {t.timings}</p>}
        {t.festivals && <p className="mt-1">🎉 {t.festivals}</p>}
        {!t.deity && !t.timings && !t.festivals && (
          <p className="mt-2 text-sm opacity-75">ఈ గుడి పూజారి గారు దైవం, దర్శన సమయాలు ఇంకా చేర్చలేదు.</p>
        )}
      </Card>
      <CircleJoin keyId={keyId ?? null} temple={t.id} />
      {t.about && (
        <Card>
          <div className="text-sm font-semibold uppercase tracking-wide opacity-70">
            ఆలయ పరిచయం · ఆలయం ఇచ్చిన వివరాలు
          </div>
          <p className="mt-1 whitespace-pre-line">{t.about}</p>
        </Card>
      )}
      {(["history", "legend"] as const).map((k) => {
        const items = (pub?.stories ?? []).filter((x) => x.kind === k);
        return (
          <Card key={k}>
            <div className="text-sm font-semibold uppercase tracking-wide opacity-70">
              {k === "history"
                ? "✅ చరిత్ర · ఆధారాలతో సరిచూసినవి"
                : "🪔 స్థల పురాణం · సంప్రదాయ కథనాలు"}
            </div>
            {items.length ? (
              items.map((x) => (
                <p key={x.id} className="mt-2 whitespace-pre-line">
                  {x.body}
                  {x.source && <span className="block text-sm opacity-70">ఆధారం: {x.source}</span>}
                </p>
              ))
            ) : (
              <p className="mt-1 text-sm opacity-70">
                {k === "history"
                  ? "ఇంకా ఆధారాలతో సరిచూసిన చరిత్ర చేర్చలేదు"
                  : "ఇంకా స్థల పురాణం చేర్చలేదు"}
              </p>
            )}
          </Card>
        );
      })}
      <TempleUpdates temple={t.id} keyId={keyId ?? null} {...(act ? { act } : {})} />
      <NearbyTemples temples={temples} here={t.id} />
      {photos.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {photos.map((m) => (
            <Photo key={m.id} m={m} />
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button className={GO} onClick={() => go("live")}>
          📺 దర్శనం చూడండి
        </button>
        <a className={SOFT} href="/temple">
          🗺️ ఆలయ పేజీ, దారి
        </a>
      </div>
    </div>
  );
}

// ---------- Garbhagudi darshan: live, recorded video or an uploaded photo, one tap to open ----------
function OpenCard({
  badge,
  title,
  caption,
  share: onShare,
  label,
  children,
}: {
  badge: string;
  title: string;
  caption?: string | null;
  share?: () => void;
  label?: { te: string; en: string };
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <div className="mb-1 flex items-center gap-2 font-bold">
        <span className="rounded bg-red-700 px-2 py-0.5 text-xs text-white">{badge}</span> {title}
      </div>
      {caption && <p className="mb-2">{caption}</p>}
      {open ? (
        <div>
          {children}
          {onShare && (
            <button className={`${SOFT} mt-2`} onClick={onShare}>
              📤 షేర్
            </button>
          )}
        </div>
      ) : (
        <button className={`${GO} w-full flex-col`} onClick={() => setOpen(true)}>
          <span className="block text-xl font-bold">{label?.te ?? "దర్శనం తెరవండి"}</span>
          <span className="block text-sm opacity-90">{label?.en ?? "Open darshan"}</span>
        </button>
      )}
    </Card>
  );
}

export function LiveView({ pub, go }: { pub: Pub; go: (v: View) => void }) {
  const { latest, videos, archive } = darshanSplit(pub?.media ?? []);
  const timings = pub?.temple?.timings?.trim() || null;
  const head = "text-lg font-bold";
  return (
    <div className="space-y-4" data-testid="darshan">
      {/* Pujari Vedika is always first; editing (photos, YouTube videos, live links, timings) is checked by the database. */}
      <button type="button" className={SOFT} onClick={() => go("pujari")} data-testid="darshan-pujari">
        🙏 పూజారి వేదిక
      </button>
      <section className="space-y-2">
        <h2 className={head}>తాజా దర్శనం</h2>
        {latest.length ? latest.map((m) => (
          <OpenCard key={m.id} badge="ఫోటో" title={m.caption ?? "గర్భగుడి దర్శనం"}>
            <Photo m={m} />
          </OpenCard>
        )) : <Empty t="ఇంకా లేదు" />}
      </section>
      <section className="space-y-2">
        <h2 className={head}>దర్శన వీడియోలు</h2>
        {videos.length ? videos.map((m) => (
          <OpenCard key={m.id} badge="వీడియో" title={m.caption ?? "ఆలయ వీడియో"}>
            <Video id={m.youtube_id} title={m.caption ?? "video"} />
          </OpenCard>
        )) : <Empty t="ఇంకా లేదు" />}
      </section>
      <section className="space-y-2">
        <h2 className={head}>ప్రత్యక్ష దర్శనం</h2>
        {(pub?.live ?? []).length ? (pub?.live ?? []).map((e) => (
          <OpenCard key={e.code ?? e.title} badge="LIVE" title={e.title} share={() => void share(e.title, "ప్రత్యక్ష దర్శనం")}>
            <Video id={e.youtube_id} title={e.title} />
          </OpenCard>
        )) : <Empty t="ఇప్పుడు ప్రత్యక్ష ప్రసారం లేదు" />}
      </section>
      <section className="space-y-2">
        <h2 className={head}>గత దర్శనాలు</h2>
        {archive.length ? archive.map((m) => (
          <OpenCard key={m.id} badge={m.kind === "video" ? "వీడియో" : "ఫోటో"} title={m.caption ?? "దర్శనం"}>
            {m.kind === "video" ? <Video id={m.youtube_id} title={m.caption ?? "video"} /> : <Photo m={m} />}
          </OpenCard>
        )) : <Empty t="ఇంకా లేదు" />}
      </section>
      <section className="space-y-2">
        <h2 className={head}>దర్శన సమయాలు</h2>
        {timings ? <Card><p className="whitespace-pre-line">{timings}</p></Card> : <Empty t="పూజారి ఇంకా సమయాలు ఇవ్వలేదు" />}
      </section>
    </div>
  );
}

// ---------- Gudi / Daiva Karya Vedika: yoga, meditation, bhajan by groups: live, video, audio clip, live location ----------
function ProgrammeBody({ p }: { p: Programme }) {
  const [audio, setAudio] = useState<string | null>(null);
  useEffect(() => {
    if (!p.has_audio) return;
    let off = false;
    void programmeAudio(p.id)
      .then((a) => {
        if (!off) setAudio(a);
      })
      .catch(() => undefined);
    return () => {
      off = true;
    };
  }, [p.id, p.has_audio]);
  return (
    <div className="space-y-2">
      {p.youtube_id && <Video id={p.youtube_id} title={p.title} />}
      {p.has_audio &&
        (audio ? (
          <audio controls src={audio} className="w-full" />
        ) : (
          <p className="text-sm opacity-75">🎧 …</p>
        ))}
      {p.lat != null && p.lng != null && (
        <a
          href={mapsLink(p.lat, p.lng)}
          target="_blank"
          rel="noreferrer"
          className={`${SOFT} w-full`}
        >
          📍 {p.place ?? "ప్రదేశం"} · Maps లో చూడండి
        </a>
      )}
    </div>
  );
}

// ---------- (Vedika list) ----------
export function SadhanaView({ pub }: { pub: Pub }) {
  const temple = pub?.temple?.id ?? null;
  const [list, setList] = useState<Programme[] | null>(null);
  useEffect(() => {
    let off = false;
    void spaceProgrammes(temple).then((r) => {
      if (!off) setList(r);
    });
    return () => {
      off = true;
    };
  }, [temple]);
  const kindOf = (k: string) => PROGRAMME_KINDS.find((x) => x.id === k) ?? PROGRAMME_KINDS[4];
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-xl font-bold">యోగా · ధ్యానం · భజన</h2>
        <p className="text-sm opacity-75">
          Live video, recorded video, audio clip and live location
        </p>
      </div>
      {list === null && <Empty t="…" />}
      {list?.map((p) => {
        const k = kindOf(p.kind);
        return (
          <OpenCard
            key={p.id}
            badge={p.mode === "live" ? "LIVE" : "రికార్డ్"}
            title={`${k.icon} ${p.title}`}
            caption={`${p.group_name} · ${k.te}${p.place ? ` · 📍 ${p.place}` : ""}${p.starts_at ? ` · ${whenText(p.starts_at)}` : ""}`}
            share={() => void share(p.title, p.group_name)}
            label={{ te: "కార్యక్రమం తెరవండి", en: "Open programme" }}
          >
            <ProgrammeBody p={p} />
          </OpenCard>
        );
      })}
      {list?.length === 0 && (
        <Empty t="ఇంకా కార్యక్రమాలు పెట్టలేదు. పూజారి యోగా, ధ్యానం, భజన కార్యక్రమం పెట్టగానే ఇక్కడ కనిపిస్తుంది." />
      )}
    </div>
  );
}

// ---------- Seva · Danam · Sahayam: volunteers, donations and help in one screen ----------
export function SevaView({
  pub,
  me,
  signedIn,
  act,
  go,
  preset,
}: {
  pub: Pub;
  me?: SpaceMe | undefined;
  signedIn: boolean;
  act: Act;
  go: (v: View) => void;
  preset: string;
}) {
  const parts = [
    { id: "seva", icon: "📷", te: "భక్తుల చిత్రాలు" },
    { id: "danam", icon: "🏺", te: "దానం" },
    { id: "help", icon: "🤲", te: "ఫిర్యాదు / సహాయం" },
  ] as const;
  const [part, setPartState] = useState<SevaTab>("seva");
  useEffect(() => {
    const read = () => setPartState(sevaTabFrom(new URLSearchParams(window.location.search).get("t")));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const setPart = (t: SevaTab) => {
    if (t === part) return;
    setPartState(t);
    window.history.pushState(null, "", sevaTabUrl(window.location.pathname, t));
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2" role="tablist">
        {parts.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={part === x.id}
            onClick={() => setPart(x.id)}
            className={`${part === x.id ? GO : SOFT} min-h-12 flex-col text-base`}
          >
            <span aria-hidden>{x.icon}</span> {x.te}
          </button>
        ))}
      </div>
      {part === "seva" && <DevoteesView pub={pub} me={me} signedIn={signedIn} act={act} />}
      {part === "danam" && (
        <Row
          icon="🪔"
          label="దానం · ప్రత్యేక, పవిత్ర ఘట్టాలు"
          sub="దానం వివరాలు ఇప్పుడు ఆ పేజీలో ఉన్నాయి"
          onClick={() => go("special")}
        />
      )}
      {part === "help" && <SupportView act={act} signedIn={signedIn} preset={preset} />}
    </div>
  );
}

// ---------- Daily programmes ----------
export function DailyView({ pub }: { pub: Pub }) {
  const photo = (pub?.media ?? []).find((m) => m.kind === "photo");
  return (
    <div className="space-y-3">
      {photo && (
        <Card>
          <div className="mb-2 text-sm font-semibold opacity-75">ఈ రోజు దర్శనం</div>
          <Photo m={photo} />
          {photo.caption && <p className="mt-1">{photo.caption}</p>}
        </Card>
      )}
      {pub?.sevas.length ? (
        pub.sevas.map((s) => (
          <Card key={s.id} className="flex items-baseline gap-3">
            <span className="min-w-16 font-bold">{s.at}</span>
            <span>{s.name}</span>
          </Card>
        ))
      ) : (
        <Empty t="నిత్య సేవల సమయాలు ఇంకా ఇవ్వలేదు" />
      )}
    </div>
  );
}

// ---------- Special programmes + announcements ----------
function PostCard({ p, going, act }: { p: Post; going: boolean; act: Act }) {
  return (
    <Card>
      <div className="text-lg font-bold">{p.title}</div>
      {(() => {
        const f = freshness(p, new Date());
        return f === "fresh" ? null : (
          <p
            role="note"
            className="my-1 rounded-lg bg-[#ece7f3] px-2 py-1 text-sm font-semibold text-[#4a3a60]"
          >
            ⚠ {FRESH_TEXT[f].te} · {FRESH_TEXT[f].en}
          </p>
        );
      })()}
      {p.starts_at && <div className="text-sm">🗓️ {whenText(p.starts_at)}</div>}
      {p.place && <div className="text-sm">📍 {p.place}</div>}
      {p.body && <p className="mt-1 whitespace-pre-line">{p.body}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {p.kind === "special" && (
          <>
            <button
              className={going ? SOFT : GO}
              onClick={() => void act(going ? "unrsvp" : "rsvp", { post: p.id }, null)}
            >
              {going ? "✓ వస్తున్నాను" : "🙏 పాల్గొంటాను"}
            </button>
            <span className="text-sm opacity-75">{p.going} మంది</span>
          </>
        )}
        <button
          className={SOFT}
          aria-label="షేర్"
          onClick={() =>
            void share(
              p.title,
              [p.place, p.starts_at ? whenText(p.starts_at) : ""].filter(Boolean).join(" · "),
            )
          }
        >
          📤
        </button>
      </div>
    </Card>
  );
}

export function SpecialView({
  pub,
  me,
  act,
  go,
}: {
  pub: Pub;
  me?: SpaceMe | undefined;
  act: Act;
  go: (v: View) => void;
}) {
  // Six types only (10 Dec 2026). Old posts of other sub kinds stay in the database untouched, just not listed here.
  const [type, setType] = useState<string | null>(null);
  const chosen = PROGRAMME_TYPES.find((t) => t.id === type);
  if (!chosen)
    return (
      <div className="space-y-2" data-testid="programme-types">
        {PROGRAMME_TYPES.map((t) => (
          <Row
            key={t.id}
            icon={t.icon}
            label={t.te}
            sub={t.sub ? countText((pub?.posts ?? []).filter((p) => p.kind === "special" && p.sub === t.sub).length) : undefined}
            onClick={() => (t.view ? go(t.view) : setType(t.id))}
          />
        ))}
      </div>
    );
  const items = chosen.sub ? (pub?.posts ?? []).filter((p) => p.kind === "special" && p.sub === chosen.sub) : [];
  return (
    <div className="space-y-3">
      <button className={SOFT} onClick={() => setType(null)}>
        ← {chosen.te}
      </button>
      {items.length ? (
        items.map((p) => <PostCard key={p.id} p={p} going={!!me?.going.includes(p.id)} act={act} />)
      ) : (
        <Empty />
      )}
    </div>
  );
}
const countText = (n: number) => (n ? `${n} కార్యక్రమాలు` : undefined);

// ---------- Pilgrimage help ----------
// ---------- Pilgrimage plan (phone only) + nearby temples ----------
/** Temples with a location near the temple being viewed, or near the phone (asked only on a tap, never saved). */
export function NearbyTemples({ temples, here }: { temples: Place[]; here?: string | null }) {
  const own = temples.find((t) => t.id === here);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const from =
    me ?? (own && own.lat != null && own.lng != null ? { lat: own.lat, lng: own.lng } : null);
  const list = from ? nearby(temples, from, { skip: me ? null : here }) : [];
  return (
    <Card>
      <div className="text-sm font-semibold uppercase tracking-wide opacity-70">
        🛕 దగ్గరలోని గుడులు {me ? "· నా దగ్గర" : own ? `· ${own.name} దగ్గర` : ""}
      </div>
      {from &&
        (list.length ? (
          list.map((t) => (
            <a
              key={t.id}
              className="mt-2 flex justify-between gap-2 underline"
              href={mapsLink(t.lat as number, t.lng as number)}
              target="_blank"
              rel="noreferrer"
            >
              <span>
                {t.name}
                {t.town ? ` · ${t.town}` : ""}
              </span>
              <span className="shrink-0 opacity-75">{kmText(t.km)}</span>
            </a>
          ))
        ) : (
          <p className="mt-1 text-sm opacity-70">100 కి.మీ లోపు లొకేషన్ ఉన్న గుడులు ఇంకా లేవు</p>
        ))}
      <button
        className={`${SOFT} mt-2 w-full`}
        onClick={() => {
          if (!navigator.geolocation) return setMsg("ఈ ఫోన్‌లో లొకేషన్ లేదు");
          setMsg("…");
          navigator.geolocation.getCurrentPosition(
            (g) => {
              setMe({ lat: g.coords.latitude, lng: g.coords.longitude });
              setMsg(null);
            },
            () => setMsg("లొకేషన్ అనుమతి ఇవ్వలేదు"),
            { timeout: 15000, maximumAge: 300000 },
          );
        }}
      >
        📍 నా దగ్గర గుడులు చూపండి
      </button>
      {msg && <p className="mt-1 text-sm">{msg}</p>}
      <p className="mt-1 text-xs opacity-70">
        దూరం సరళ రేఖలో; రోడ్డు దూరం ఎక్కువ ఉండవచ్చు. మీ లొకేషన్ ఎక్కడా దాచము.
      </p>
    </Card>
  );
}

function YatraPlan({ temples }: { temples: Place[] }) {
  // Start empty and load the saved plan after mount: reading localStorage while rendering made the server and
  // phone disagree (React hydration error, reviewer 9 Dec 2026).
  const [stops, setStopsRaw] = useState<Stop[]>([]);
  useEffect(() => {
    const load = () => {
      try {
        setStopsRaw(readPlan(localStorage.getItem(YATRA_KEY)));
      } catch {
        /* private mode: no saved plan */
      }
    };
    load();
    window.addEventListener(YATRA_EVENT, load);
    return () => window.removeEventListener(YATRA_EVENT, load);
  }, []);
  const [name, setName] = useState("");
  const setStops = (s: Stop[]) => {
    setStopsRaw(s);
    try {
      localStorage.setItem(YATRA_KEY, JSON.stringify(s));
    } catch {
      /* private mode: the plan stays for this visit only */
    }
  };
  const route = mapsRoute(stops);
  const add = (s: Stop) => {
    setStops(addStop(stops, s));
    setName("");
  };
  const picks = temples.filter((t) => !stops.some((s) => s.name === t.name)).slice(0, 30);
  return (
    <Card>
      <p className="mb-2 font-semibold">🚩 నా యాత్ర ప్రణాళిక · ఈ ఫోన్‌లోనే ఉంటుంది</p>
      {stops.length ? (
        <ol className="mb-2 space-y-1">
          {stops.map((s, i) => (
            <li key={`${i}-${s.name}`} className="flex items-center gap-1">
              <span className="flex-1">
                {i + 1}. {s.name}
              </span>
              <button
                className={SOFT}
                aria-label="పైకి"
                onClick={() => setStops(moveStop(stops, i, -1))}
              >
                ↑
              </button>
              <button
                className={SOFT}
                aria-label="కిందికి"
                onClick={() => setStops(moveStop(stops, i, 1))}
              >
                ↓
              </button>
              <button
                className={SOFT}
                aria-label="తీసివేయండి"
                onClick={() => setStops(removeStop(stops, i))}
              >
                ✕
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mb-2 text-sm opacity-80">మీరు వెళ్ళే గుడులు/క్షేత్రాలు వరుసగా చేర్చండి.</p>
      )}
      <div className="flex gap-2">
        <input
          className={FIELD}
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          placeholder="ఉదా: వేములవాడ"
        />
        <button className={GO} disabled={!name.trim()} onClick={() => add({ name })}>
          ＋
        </button>
      </div>
      {picks.length > 0 && (
        <select
          className={`${FIELD} mt-2`}
          value=""
          onChange={(e) => {
            const t = temples.find((x) => x.id === e.target.value);
            if (t) add({ name: t.name, lat: t.lat, lng: t.lng });
          }}
        >
          <option value="">ఆలయాల జాబితా నుండి ఎంచుకోండి</option>
          {picks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.town ? ` · ${t.town}` : ""}
            </option>
          ))}
        </select>
      )}
      {stops.length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <a
            className={GO}
            href={`https://wa.me/?text=${encodeURIComponent(yatraText(stops))}`}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp లో పంపండి
          </a>
          {route && (
            <a className={SOFT} href={route} target="_blank" rel="noreferrer">
              🗺️ Maps లో దారి
            </a>
          )}
          <button className={`${SOFT} col-span-2`} onClick={() => setStops([])}>
            ప్రణాళిక తుడిచివేయండి
          </button>
        </div>
      )}
    </Card>
  );
}

export function PilgrimageView({ act, temples = [] }: { act: Act; temples?: Place[] }) {
  const [body, setBody] = useState("");
  const [done, setDone] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <YatraPlan temples={temples} />
      <Card>
        <p className="mb-2">
          ఏ క్షేత్రానికి వెళ్ళాలి? ఎప్పుడు, ఎంతమంది? మీ అవసరం రాయండి. ఆ ఆలయ పూజారి గారు, లేదా
          పూజారి లేని చోట Temple Circles సహాయ బృందం మిమ్మల్ని సంప్రదిస్తారు. పంపడానికి WhatsApp సైన్ ఇన్ కావాలి.
        </p>
        <textarea
          className={`${FIELD} mb-2`}
          rows={4}
          maxLength={300}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setDone(null);
          }}
          placeholder="ఉదా: శ్రీశైలం, 4 మంది, వచ్చే ఆదివారం"
        />
        <button
          className={GO}
          disabled={body.trim().length < 5}
          onClick={async () => {
            const r = (await act("help_add", { topic: "pilgrimage", body })) as {
              id?: string;
            } | null;
            if (r) {
              setBody("");
              setDone(r.id ? ticketId(r.id) : "✓");
            }
          }}
        >
          పంపండి
        </button>
        {done && <p className="mt-2 font-semibold">పంపబడింది 🙏 · సంఖ్య {done}</p>}
      </Card>
    </div>
  );
}

// ---------- Devotees: greeting, devotee pictures, send yours ----------
export function DevoteesView({
  pub,
  me,
  signedIn,
  act,
}: {
  pub: Pub;
  me?: SpaceMe | undefined;
  signedIn: boolean;
  act: Act;
}) {
  const [cap, setCap] = useState("");
  const [yt, setYt] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const sent = (r: unknown) =>
    setNote(
      (r as { status?: string } | null)?.status === "approved"
        ? "ప్రచురించబడింది 🙏"
        : "పూజారి ఆమోదం తర్వాత కనిపిస్తుంది 🙏",
    );
  return (
    <div className="space-y-3">
      <Card>
        <p className="text-lg">
          {signedIn ? `నమస్కారం${me?.name ? `, ${me.name}` : ""} 🙏` : "నమస్కారం 🙏"}
        </p>
        <button
          className={`${SOFT} mt-2`}
          onClick={() => void share("Temple Circles", pub?.temple?.name ?? "")}
        >
          📤 స్నేహితులకు పంపండి
        </button>
      </Card>
      {pub?.media.length ? (
        <div className="grid grid-cols-2 gap-2">
          {pub.media.map((m) => (
            <div key={m.id} className="space-y-1">
              {m.kind === "photo" ? (
                <Photo m={m} />
              ) : (
                <Video id={m.youtube_id} title={m.caption ?? "video"} />
              )}
              {m.caption && <p className="text-sm">{m.caption}</p>}
            </div>
          ))}
        </div>
      ) : (
        <Empty t="భక్తుల చిత్రాలు ఇంకా లేవు" />
      )}
      <Card>
        <div className="mb-2 font-semibold">మీ చిత్రం / వీడియో పంపండి</div>
        <input
          className={`${FIELD} mb-2`}
          placeholder="చిన్న వివరణ (ఐచ్ఛికం)"
          value={cap}
          onChange={(e) => setCap(e.target.value)}
        />
        <label className={`${GO} mb-2 w-full cursor-pointer`}>
          📷 ఫోటో ఎంచుకోండి
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setBusy(true);
              try {
                const r = await act("media_add", {
                  kind: "photo",
                  caption: cap,
                  image: await shrinkPhoto(f),
                });
                if (r) {
                  sent(r);
                  setCap("");
                }
              } catch {
                setNote("ఫోటో సరిపోలేదు");
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        <label className={`${SOFT} mb-2 w-full cursor-pointer`}>
          🤳 సెల్ఫీ / కెమెరా
          <input
            type="file"
            accept="image/*"
            capture="user"
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setBusy(true);
              try {
                const r = await act("media_add", {
                  kind: "photo",
                  caption: cap,
                  image: await shrinkPhoto(f),
                });
                if (r) {
                  sent(r);
                  setCap("");
                }
              } catch {
                setNote("ఫోటో సరిపోలేదు");
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        <input
          className={`${FIELD} mb-2`}
          placeholder="లేదా YouTube వీడియో లింక్"
          value={yt}
          onChange={(e) => setYt(e.target.value)}
        />
        <button
          className={SOFT}
          disabled={!yt.trim() || busy}
          onClick={async () => {
            const r = await act("media_add", { kind: "video", caption: cap, youtube: yt });
            if (r) {
              sent(r);
              setYt("");
              setCap("");
            }
          }}
        >
          🎬 వీడియో పంపండి
        </button>
        {note && <p className="mt-2 text-sm font-semibold">{note}</p>}
      </Card>
    </div>
  );
}

// ---------- Knowledge: scriptures and teachings only (owner, 8 Dec 2026) ----------
export function KnowledgeView() {
  return (
    <div className="space-y-4">
      <RefLinks title="చదవడానికి — ఉచిత గ్రంథాలు" list={KNOWLEDGE_REFS} />
      <Sections list={KNOWLEDGE} />
      <Row
        icon="🎓"
        label="నేర్చుకోండి · నేర్పండి"
        sub="శ్లోకాలు, సంగీతం, తరగతులు"
        href="/learn-teach"
      />
    </div>
  );
}

// ---------- Family Space and other Bharose services ----------
export function FamilyView({ go }: { go: (v: View) => void }) {
  return (
    <div className="space-y-2">
      <p className="px-1 opacity-80">ధర్మం · కుటుంబం · సంస్కృతి</p>
      {FAMILY_LINKS.map((l) => (
        <Row key={l.href} icon={familyIcon(l.href)} label={l.te} sub={l.en} href={l.href} />
      ))}
      <Row
        icon="✳"
        label="ఇతర సేవలు"
        sub="Jobs · Auto · Health · మరిన్ని"
        onClick={() => go("others")}
      />
    </div>
  );
}
const familyIcon = (h: string) =>
  ({ "/family": "👪", "/kids": "🧒", "/circle": "🧑‍🤝‍🧑", "/learn-teach": "📚", "/life": "🏡" })[h] ??
  "•";

export function OthersView() {
  return (
    <div className="space-y-2">
      <p className="px-1 opacity-80">అదే WhatsApp నంబర్‌తో అన్ని సేవలు — మళ్ళీ నమోదు అవసరం లేదు.</p>
      {OTHER_SERVICES.map((s) => (
        <Row key={s.href} icon="›" label={s.te} sub={s.en} href={s.href} />
      ))}
      <Row icon="🔁" label="పాత్ర మార్చండి" sub="Switch role" href="/screens" />
    </div>
  );
}

// ---------- Demo page (all wording lives in DEMO_COPY in sanatana.ts) ----------
export function MembershipView() {
  return (
    <div className="space-y-3">
      <Card className="text-center">
        <div className="font-display text-3xl font-bold">{DEMO_COPY.pageTitle}</div>
        <div className="text-lg">{DEMO_COPY.pageSub}</div>
      </Card>
      <Card>
        <ul className="space-y-1">
          {DEMO_COPY.points.map((x) => (
            <li key={x}>✓ {x}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm opacity-80">{DEMO_COPY.note}</p>
      </Card>
      <p className="text-center text-sm">{DEMO_COPY.footer}</p>
    </div>
  );
}

// ---------- Support (central complaint queue) ----------
export function SupportView({
  act,
  signedIn,
  preset,
}: {
  act: Act;
  signedIn: boolean;
  preset: string;
}) {
  const [body, setBody] = useState(preset);
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => setBody(preset), [preset]);
  return (
    <div className="space-y-3">
      <Card>
        <p className="mb-2">
          ఏ ఇబ్బంది అయినా రాయండి. మీకు ఫిర్యాదు సంఖ్య ఇస్తాం. ఫోన్ నంబర్లు, చిరునామాలు రాయకండి.
        </p>
        <textarea
          className={`${FIELD} mb-2`}
          rows={5}
          maxLength={300}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setDone(null);
          }}
          placeholder="ఉదా: వీడియో రావడం లేదు"
        />
        <button
          className={GO}
          disabled={body.trim().length < 5 || !signedIn}
          onClick={async () => {
            const r = (await act("help_add", { topic: "other", body }, null)) as {
              id?: string;
            } | null;
            if (r?.id) {
              setDone(ticketId(r.id));
              setBody("");
            }
          }}
        >
          పంపండి
        </button>
        {!signedIn && (
          <p className="mt-2 text-sm">పంపడానికి ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి.</p>
        )}
        {done && (
          <p className="mt-3 rounded-xl bg-[var(--bg)] px-3 py-2 text-lg font-bold">
            ఫిర్యాదు సంఖ్య: {done}
            <span className="block text-sm font-normal">ఈ సంఖ్య దాచుకోండి.</span>
          </p>
        )}
      </Card>
    </div>
  );
}

// ---------- Mahadev (pujari entrance) ----------
export function MahadevView({
  go,
  isAdmin,
  signedIn,
}: {
  go: (v: View) => void;
  isAdmin: boolean;
  signedIn: boolean;
}) {
  // Shiva pages use only the approved lists in sanatana-content.ts (see lib/mahadev.ts); the rows below them
  // open the general screens for the selected temple and say so ("మీ ఆలయం").
  // The open page is kept in the address (?v=mahadev&s=…) so the phone's Back button returns to the list.
  const [sub, setSubState] = useState<MahadevSub | null>(null);
  useEffect(() => {
    const read = () => setSubState(mahadevSubFrom(new URLSearchParams(window.location.search).get("s")));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const setSub = (k: MahadevSub | null) => {
    setSubState(k);
    const url = `${window.location.pathname}?v=mahadev${k ? `&s=${k}` : ""}`;
    if (k) window.history.pushState({ mahadevSub: true }, "", url);
    // leaving a page: go back if we pushed it from the list, so the phone's Back does not reopen it
    else if ((window.history.state as { mahadevSub?: boolean } | null)?.mahadevSub) window.history.back();
    else window.history.replaceState(null, "", url);
  };
  if (sub) {
    const page = MAHADEV_PAGES[sub];
    return (
      <div className="space-y-3">
        <button className={SOFT} onClick={() => setSub(null)}>
          ← మహాదేవ్
        </button>
        <h2 className="text-xl font-bold">
          {page.icon} {page.te}
        </h2>
        <Sections list={[page.section]} />
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="py-4 text-center">
        <div aria-hidden className="text-5xl">
          🔱
        </div>
        <p className="mt-1 opacity-80">శ్రీ పరమేశ్వరుని సేవల సమాహారం</p>
      </div>
      {(Object.keys(MAHADEV_PAGES) as MahadevSub[]).map((k) => (
        <Row key={k} icon={MAHADEV_PAGES[k].icon} label={MAHADEV_PAGES[k].te} onClick={() => setSub(k)} />
      ))}
      {MAHADEV_LINKS.map((l) => (
        <Row key={l.view} icon={l.icon} label={l.te} sub={l.sub} onClick={() => go(l.view)} />
      ))}
      <Row
        icon={isAdmin ? "🕉️" : "🔒"}
        label="పూజారి నియంత్రణ"
        sub={
          isAdmin
            ? "Pujari Control"
            : signedIn
              ? "ఈ ఆలయ పూజారికి మాత్రమే"
              : "పూజారి WhatsApp సైన్ ఇన్ తర్వాత"
        }
        onClick={() => go("pujari")}
      />
    </div>
  );
}

// ---------- Nationwide centres: built-in list, or the editors' own list once they save one ----------
export function KshetraList({ keyId }: { keyId: string | null }) {
  const [rows, setRows] = useState<KshetraRow[]>(KSHETRAS);
  const [editor, setEditor] = useState(false);
  const [all, setAll] = useState<KshetraRow[]>([]);
  const [f, setF] = useState<KshetraRow | null>(null);
  const [msg, setMsg] = useState("");
  const [planNote, setPlanNote] = useState<{ id: string; t: string } | null>(null);
  const [q, setQ] = useState("");
  const load = async () => {
    const r = await kshetraList();
    setRows(r ?? KSHETRAS);
    if (keyId && editor) {
      try {
        setAll(await kshetraDo<KshetraRow[]>(keyId, "list"));
      } catch {
        /* keep */
      }
    }
  };
  useEffect(() => {
    void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyId, editor]);
  useEffect(() => {
    if (!keyId) return;
    kshetraDo<{ editor: boolean }>(keyId, "me")
      .then((r) => setEditor(!!r?.editor))
      .catch(() => setEditor(false));
  }, [keyId]);
  const act = async (op: string, args: Record<string, unknown>) => {
    try {
      await kshetraDo(keyId as string, op, args);
      setMsg("✓ భద్రపరచబడింది");
      setF(null);
      await load();
    } catch (e) {
      setMsg(spaceErr(e));
    }
  };
  const field = (k: keyof KshetraRow, label: string) => (
    <input
      className={`${FIELD} mb-2`}
      placeholder={label}
      value={String(f?.[k] ?? "")}
      onChange={(e) => f && setF({ ...f, [k]: e.target.value })}
    />
  );
  return (
    <>
      <input
        type="search"
        className={FIELD}
        placeholder="🔎 ఆలయం, ఊరు, రాష్ట్రం, దైవం వెతకండి"
        aria-label="ఆలయాల శోధన"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {filterKshetras(editor ? (all.length ? all : rows) : rows, q).length === 0 && (
        <Empty
          t={
            rows.length === 0
              ? "ఈ జాబితా ఇంకా ఖాళీగా ఉంది — కేంద్ర బృందం చేర్చాక ఇక్కడ కనిపిస్తుంది. ఈలోగా కింద ఉన్న అధికారిక సైట్లు చూడండి."
              : "ఈ పేరుతో క్షేత్రం దొరకలేదు. వేరే పదంతో వెతకండి."
          }
        />
      )}
      {filterKshetras(editor ? (all.length ? all : rows) : rows, q).map((k) => (
        <Card key={k.id}>
          <h3 className="font-display text-xl font-bold">
            {k.name} {k.hidden ? "· (దాచినది)" : ""}
          </h3>
          <p className="opacity-80">
            📍 {k.place}, {k.state}
          </p>
          <p className="mt-1">🕉️ {k.deity}</p>
          <p className="mt-1 text-sm">{k.known}</p>
          <button
            className={`${SOFT} mt-2`}
            onClick={() => {
              const r = addToSavedPlan(typeof localStorage === "undefined" ? undefined : localStorage, { name: k.name });
              if (r === "added") window.dispatchEvent(new Event(YATRA_EVENT));
              setPlanNote({
                id: k.id,
                t:
                  r === "added" ? "✓ నా యాత్రకు చేర్చబడింది"
                  : r === "duplicate" ? "ఇప్పటికే చివరి స్థానంలో ఉంది"
                  : r === "full" ? "యాత్రలో 10 స్థలాలు నిండాయి"
                  : "ఈ ఫోన్‌లో యాత్ర భద్రపరచలేకపోయాం",
              });
            }}
          >
            ➕ నా యాత్రకు చేర్చండి
          </button>
          {planNote?.id === k.id && <p role="status" className="mt-1 text-sm font-semibold">{planNote.t}</p>}
          {editor && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={SOFT} onClick={() => setF(k)}>
                ✏️ మార్చు
              </button>
              <button
                className={SOFT}
                onClick={() => act(k.hidden ? "show" : "hide", { id: k.id })}
              >
                {k.hidden ? "చూపించు" : "దాచు"}
              </button>
            </div>
          )}
        </Card>
      ))}
      {editor && all.length === 0 && KSHETRAS.length > 0 && (
        <Card>
          <p className="mb-2 text-sm">
            ఇప్పుడు కనిపిస్తున్నది ముందే ఉన్న జాబితా. మార్చడానికి ముందు దీన్ని ఇక్కడ భద్రపరచండి.
          </p>
          <button
            className={GO}
            onClick={async () => {
              try {
                for (const [n, k] of KSHETRAS.entries())
                  await kshetraDo(keyId as string, "save", { ...k, sort: (n + 1) * 10 });
                setMsg("✓ జాబితా భద్రపరచబడింది");
                await load();
              } catch (e) {
                setMsg(spaceErr(e));
              }
            }}
          >
            📥 ఈ జాబితాను భద్రపరచు
          </button>
        </Card>
      )}
      {editor && (
        <Card>
          <button
            className={GO}
            onClick={() => setF({ id: "", name: "", place: "", state: "", deity: "", known: "" })}
          >
            ➕ కొత్త క్షేత్రం
          </button>
          {f && (
            <div className="mt-3">
              {field("id", "చిన్న పేరు (ఆంగ్లంలో, ఉదా: kashi)")}
              {field("name", "క్షేత్రం పేరు")}
              {field("place", "ఊరు")}
              {field("state", "రాష్ట్రం")}
              {field("deity", "ప్రధాన దైవం")}
              {field("known", "ప్రత్యేకత (ఒక వాక్యం)")}
              <button className={GO} onClick={() => act("save", { ...f })}>
                💾 భద్రపరచు
              </button>
            </div>
          )}
          {msg && <p className="mt-2 text-sm">{msg}</p>}
        </Card>
      )}
    </>
  );
}

// ---------- Sanatana Dharma subject page (one of nine; sections stay empty until reviewed records exist) ----------
export function TopicView({ topic }: { topic: Topic }) {
  return (
    <div className="space-y-3" data-testid={`topic-${topic.id}`}>
      {topic.note && <p className="text-sm font-semibold opacity-80">{topic.note}</p>}
      {topic.sections.map((x) => (
        <Card key={x}>
          <h2 className="text-lg font-bold">{x}</h2>
          <p className="text-sm opacity-70">ఇంకా లేదు</p>
        </Card>
      ))}
    </div>
  );
}
