// Pujari Control (Mahadev → Temple Home → Pujari Control). Separate from devotee screens; every action is checked
// again in the database (temple_space_do: temple_space_admin), so hiding these buttons is never the only guard.
import { useEffect, useState } from "react";
import { istLocalToIso, whenText } from "@/lib/temple";
import { pjDo, timeOk, timeText, type PjHome } from "@/lib/temple-pujari";
import {
  PROGRAMME_KINDS,
  audioToDataUrl,
  SUBS,
  programmeDo,
  spaceDo,
  spacePublic,
  spaceErr,
  spaceProgrammes,
  shrinkPhoto,
  spaceSignIn,
  type Help,
  type Media,
  type Programme,
  type ProgrammeKind,
  type SubKind,
} from "@/lib/temple-space";
import { Card, Empty, FIELD, GO, Row, SOFT } from "./space-ui";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { draftFromSpeech } from "@/lib/sanatana";
import { Photo, type Act, type Pub } from "./space-views";
import { RepeatsTool, UpdatesQueueTool } from "./space-updates";
import { DelegateDesk, DelegatesTool, HomeDecorTool, SponsorsTool } from "./space-home-box";
import { PUJARI_GROUPS, PUJARI_STEPS, type PujariTool } from "@/lib/pujari-circle";
import { CircleTool } from "./space-circle";

type Tool = PujariTool | null;

/** Icon, name and one line for each tool; the groups and their order live in lib/pujari-circle.ts. */
const TOOL_META: Record<PujariTool, { icon: string; label: string; sub?: string }> = {
  details: { icon: "🛕", label: "గుడి వివరాలు", sub: "దైవం · సమయాలు · పండుగలు · ఆలయ పరిచయం" },
  daily: { icon: "🗓", label: "నిత్య కార్యక్రమాలు", sub: "ప్రతిరోజూ జరిగే సేవలు, సమయాలతో" },
  live: { icon: "📺", label: "ప్రత్యక్ష దర్శనం లింక్" },
  programme: { icon: "🧘", label: "గుడి / దైవ కార్య వేదిక", sub: "యోగా · ధ్యానం · భజన: ప్రత్యక్షం, వీడియో, ఆడియో, లొకేషన్" },
  media: { icon: "🖼️", label: "ఆలయ ఫోటోలు, వీడియోలు", sub: "కొత్తవి చేర్చండి · భక్తుల చిత్రాలు ఆమోదించండి" },
  story: { icon: "📜", label: "చరిత్ర · స్థల పురాణం" },
  notice: { icon: "📢", label: "ప్రకటనలు", sub: "మాటలతో చెప్పండి, సరిచూసి ప్రచురించండి" },
  special: { icon: "🪔", label: "ప్రత్యేక కార్యక్రమాలు", sub: "భిక్ష · సేవ · మాల దీక్ష · పూజలు" },
  help: { icon: "🛟", label: "భక్తుల అభ్యర్థనలు", sub: "సహాయం, యాత్ర అభ్యర్థనలు" },
  circle: { icon: "👪", label: "నా భక్తుల వలయం", sub: "ఎంతమంది చేరారు, ఈ వారం కొత్తవారు" },
  updates: { icon: "📣", label: "భక్తుల సమాచారం ఆమోదం", sub: "రద్దీ, వసతి, భోజనం: చూపించు లేదా దాచు" },
  sponsors: { icon: "🤝", label: "దాతలు · ప్రకటనలు", sub: "అభ్యర్థనలు చూడండి, తేదీలతో చూపించండి" },
  decor: { icon: "🎨", label: "ఆలయ ముఖపేజీ అలంకరణ", sub: "స్వాగత వాక్యం · రంగు · ఏ పెట్టెలు, ఏ వరుసలో" },
  repeats: { icon: "🔁", label: "ప్రతి వారం / నెల కార్యక్రమాలు", sub: "ఒక్కసారి చేర్చితే తదుపరి తేదీ భక్తులకు కనిపిస్తుంది" },
  delegates: { icon: "👥", label: "పనులు అప్పగించండి", sub: "అలంకరణ / ప్రకటనలు — ఒక తేదీ వరకు" },
};

function Steps() {
  return (
    <ol className="mt-3 space-y-2">
      {PUJARI_STEPS.map((t, i) => (
        <li key={i} className="flex gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--accent-text)]">{i + 1}</span>
          <span>{t}</span>
        </li>
      ))}
    </ol>
  );
}

export function PujariView({
  pub,
  admin,
  signedIn,
  act,
  keyId,
  temple,
  templeName,
}: {
  pub: Pub;
  admin: boolean;
  signedIn: boolean;
  act: Act;
  keyId: string | null;
  temple: string | null;
  templeName: string;
}) {
  const [tool, setTool] = useState<Tool>(null);
  if (!signedIn)
    return (
      <Card>
        <p className="text-lg font-semibold">🙏 పూజారి గారూ, నమస్కారం</p>
        <p className="mt-1">మీ గుడిని మీ ఫోన్ నుండే నడపండి: ప్రత్యక్ష దర్శనం, ప్రకటనలు, కార్యక్రమాలు, మీ భక్తుల వలయం.</p>
        <Steps />
        <a className={`${GO} mt-3 w-full`} href={spaceSignIn()} target="_blank" rel="noreferrer">
          WhatsApp లో సైన్ ఇన్
        </a>
      </Card>
    );
  if (!admin)
    return (
      <Card>
        <p>
          మీరు “{templeName || "ఈ ఆలయం"}” పూజారిగా నమోదు కాలేదు. పూజారి పాత్రను ఆలయ నిర్వాహకులు{" "}
          <a className="underline" href="/temple?p=1">
            పూజారి పేజీలో
          </a>{" "}
          ఇస్తారు.
        </p>
        <a className={`${GO} mt-3 w-full`} href="/temple?p=1">
          🛕 నా గుడిని చేర్చండి / పూజారిగా చేరండి
        </a>
        <div className="mt-3">
          <DelegateDesk keyId={keyId} temple={temple} />
        </div>
      </Card>
    );
  if (!tool)
    return (
      <div className="space-y-4">
        <p className="px-1 text-lg font-semibold">🕉️ {templeName}</p>
        {PUJARI_GROUPS.map((g) => (
          <section key={g.id} className="space-y-2">
            <h2 className="px-1 font-display text-xl font-bold">{g.te}</h2>
            <p className="-mt-1 px-1 text-sm opacity-75">{g.sub}</p>
            {g.tools.map((id) => {
              const m = TOOL_META[id];
              const sub = id === "live" ? `${pub?.live.length ?? 0} ఇప్పుడు నడుస్తున్నాయి` : m.sub;
              return <Row key={id} icon={m.icon} label={m.label} sub={sub} onClick={() => setTool(id)} />;
            })}
          </section>
        ))}
      </div>
    );
  return (
    <div className="space-y-3">
      <button className={SOFT} onClick={() => setTool(null)}>
        ← పూజారి నియంత్రణ
      </button>
      {tool === "details" && <DetailsTool keyId={keyId} temple={temple} />}
      {tool === "daily" && <DailyTool keyId={keyId} temple={temple} />}
      {tool === "live" && <LiveTool pub={pub} act={act} />}
      {tool === "programme" && <ProgrammeTool keyId={keyId} temple={temple} />}
      {tool === "story" && <StoryTool pub={pub} act={act} keyId={keyId} temple={temple} />}
      {tool === "media" && <MediaTool act={act} keyId={keyId} temple={temple} />}
      {tool === "notice" && <PostsTool pub={pub} act={act} kind="notice" />}
      {tool === "special" && <PostsTool pub={pub} act={act} kind="special" />}
      {tool === "help" && <HelpTool act={act} keyId={keyId} temple={temple} />}
      {tool === "updates" && <UpdatesQueueTool keyId={keyId} temple={temple} />}
      {tool === "repeats" && <RepeatsTool keyId={keyId} temple={temple} />}
      {tool === "decor" && <HomeDecorTool keyId={keyId} temple={temple} />}
      {tool === "sponsors" && <SponsorsTool keyId={keyId} temple={temple} />}
      {tool === "delegates" && <DelegatesTool keyId={keyId} temple={temple} />}
      {tool === "circle" && <CircleTool keyId={keyId} temple={temple} />}
    </div>
  );
}

function ProgrammeTool({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const [list, setList] = useState<Programme[]>([]);
  const [group, setGroup] = useState("");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<ProgrammeKind>("yoga");
  const [mode, setMode] = useState<"live" | "recorded">("live");
  const [when, setWhen] = useState("");
  const [yt, setYt] = useState("");
  const [audio, setAudio] = useState<string | null>(null);
  const [place, setPlace] = useState("");
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [msg, setMsg] = useState("");
  const load = async () => setList(await spaceProgrammes(temple));
  useEffect(() => {
    void load();
  }, [temple]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (op: "add" | "end" | "del", args: Record<string, unknown>) => {
    if (!keyId || !temple) return false;
    try {
      await programmeDo(keyId, op, temple, args);
      setMsg("");
      await load();
      return true;
    } catch (e) {
      setMsg(spaceErr(e));
      return false;
    }
  };
  return (
    <div className="space-y-3">
      {list
        .filter((p) => p.temple === temple)
        .map((p) => (
          <Card key={p.id} className="flex items-center justify-between gap-2">
            <span className="font-semibold">
              {p.mode === "live" ? "🔴" : "🎞️"} {p.group_name} · {p.title}
            </span>
            <span className="flex gap-1">
              {p.mode === "live" && (
                <button className={SOFT} onClick={() => void run("end", { id: p.id })}>
                  ముగించు
                </button>
              )}
              <button className={SOFT} onClick={() => void run("del", { id: p.id })}>
                తొలగించు
              </button>
            </span>
          </Card>
        ))}
      <Card>
        <div className="mb-2 font-semibold">
          కొత్త కార్యక్రమం (అనుమతి ఉన్న YouTube లింక్ మాత్రమే)
        </div>
        <input
          className={`${FIELD} mb-2`}
          placeholder="గ్రూప్ పేరు (ఉదా: ఉదయ యోగా బృందం)"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        />
        <input
          className={`${FIELD} mb-2`}
          placeholder="కార్యక్రమం పేరు (ఉదా: సూర్య నమస్కారం)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <select
          className={`${FIELD} mb-2`}
          value={kind}
          onChange={(e) => setKind(e.target.value as ProgrammeKind)}
        >
          {PROGRAMME_KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.icon} {k.te}
            </option>
          ))}
        </select>
        <select
          className={`${FIELD} mb-2`}
          value={mode}
          onChange={(e) => setMode(e.target.value as "live" | "recorded")}
        >
          <option value="live">🔴 ప్రత్యక్ష ప్రసారం · Live</option>
          <option value="recorded">🎞️ రికార్డ్ వీడియో · Recorded</option>
        </select>
        <input
          className={`${FIELD} mb-2`}
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
        />
        <input
          className={`${FIELD} mb-2`}
          placeholder="YouTube లింక్ (ప్రత్యక్ష లేదా రికార్డ్ వీడియో)"
          value={yt}
          onChange={(e) => setYt(e.target.value)}
        />
        <label className={`${SOFT} mb-2 w-full cursor-pointer`}>
          🎧 {audio ? "ఆడియో ఎంచుకున్నారు ✓" : "ఆడియో క్లిప్ (30 సెకన్ల లోపు)"}
          <input
            type="file"
            accept="audio/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                setAudio(await audioToDataUrl(f));
                setMsg("");
              } catch (er) {
                setAudio(null);
                setMsg(spaceErr(er));
              }
            }}
          />
        </label>
        <input
          className={`${FIELD} mb-2`}
          placeholder="ప్రదేశం పేరు (ఉదా: ఆలయ ప్రాంగణం)"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
        />
        <button
          type="button"
          className={`${SOFT} mb-2 w-full`}
          onClick={() => {
            if (!navigator.geolocation) {
              setMsg("ఈ ఫోన్‌లో లొకేషన్ లేదు");
              return;
            }
            navigator.geolocation.getCurrentPosition(
              (g) => {
                setPos({
                  lat: Math.round(g.coords.latitude * 1e4) / 1e4,
                  lng: Math.round(g.coords.longitude * 1e4) / 1e4,
                });
                setMsg("");
              },
              () => setMsg("లొకేషన్ అనుమతి ఇవ్వండి"),
              { enableHighAccuracy: true, timeout: 15000 },
            );
          }}
        >
          📍 {pos ? `లొకేషన్ తీసుకున్నాం ✓ (${pos.lat}, ${pos.lng})` : "నా లొకేషన్ వాడండి"}
        </button>
        <button
          className={GO}
          disabled={group.trim().length < 3 || title.trim().length < 3 || (!yt.trim() && !audio)}
          onClick={async () => {
            if (
              await run("add", {
                group_name: group,
                title,
                kind,
                mode,
                youtube: yt,
                audio: audio ?? "",
                place,
                lat: pos?.lat ?? "",
                lng: pos?.lng ?? "",
                starts_at: when ? istLocalToIso(when) : "",
              })
            ) {
              setGroup("");
              setTitle("");
              setYt("");
              setWhen("");
              setAudio(null);
              setPlace("");
              setPos(null);
              setMsg("✓ భద్రపరచబడింది");
            }
          }}
        >
          చేర్చు
        </button>
        {msg && <p className="mt-2 font-semibold">{msg}</p>}
      </Card>
    </div>
  );
}

function Saved({ ok }: { ok: boolean }) {
  return ok ? <p className="mt-2 font-semibold">✓ భద్రపరచబడింది — జాబితాలో కనిపిస్తుంది</p> : null;
}

function LiveTool({ pub, act }: { pub: Pub; act: Act }) {
  const [title, setTitle] = useState("");
  const [yt, setYt] = useState("");
  const [ok, setOk] = useState(false);
  return (
    <div className="space-y-3">
      {pub?.live.length ? (
        pub.live.map((e) => (
          <Card key={e.code ?? e.title} className="flex items-center justify-between gap-2">
            <span className="font-semibold">🔴 {e.title}</span>
            {e.code && (
              <button className={SOFT} onClick={() => void act("live_end", { code: e.code })}>
                ముగించు
              </button>
            )}
          </Card>
        ))
      ) : (
        <Empty t="ఇప్పుడు ప్రత్యక్ష దర్శనం లేదు" />
      )}
      <Card>
        <div className="mb-2 font-semibold">
          కొత్త ప్రత్యక్ష దర్శనం (అనుమతి ఉన్న YouTube లింక్ మాత్రమే)
        </div>
        <input
          className={`${FIELD} mb-2`}
          placeholder="పేరు (ఉదా: సాయంత్రం హారతి)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          className={`${FIELD} mb-2`}
          placeholder="YouTube లింక్"
          value={yt}
          onChange={(e) => setYt(e.target.value)}
        />
        <button
          className={GO}
          disabled={title.trim().length < 3 || !yt.trim()}
          onClick={async () => {
            if (await act("live_start", { title, youtube: yt })) {
              setTitle("");
              setYt("");
              setOk(true);
            }
          }}
        >
          ప్రారంభించు
        </button>
        <Saved ok={ok} />
      </Card>
    </div>
  );
}

function MediaTool({
  act,
  keyId,
  temple,
}: {
  act: Act;
  keyId: string | null;
  temple: string | null;
}) {
  const [list, setList] = useState<Media[]>([]);
  const [cap, setCap] = useState("");
  const [yt, setYt] = useState("");
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const [rights, setRights] = useState<"own" | "permission" | "">("");
  const load = async () => {
    if (!keyId || !temple) return;
    try {
      setList(await spaceDo<Media[]>(keyId, "media_list", temple));
    } catch {
      setList([]);
    }
  };
  useEffect(() => {
    void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyId, temple]);
  const pending = list.filter((m) => m.status === "pending");
  const shown = list.filter((m) => m.status === "approved");
  return (
    <div className="space-y-3">
      <Card>
        <div className="mb-2 font-semibold">కొత్త ఆలయ ఫోటో / వీడియో</div>
        <input
          className={`${FIELD} mb-2`}
          placeholder="వివరణ (ఐచ్ఛికం)"
          value={cap}
          onChange={(e) => setCap(e.target.value)}
        />
        <fieldset className="mb-2 space-y-1 text-sm">
          <legend className="font-semibold">ఈ ఫోటో హక్కులు (తప్పనిసరి)</legend>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="rights"
              checked={rights === "own"}
              onChange={() => setRights("own")}
            />
            నేనే తీశాను / ఆలయానికి చెందినది
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="rights"
              checked={rights === "permission"}
              onChange={() => setRights("permission")}
            />
            యజమాని అనుమతితో వాడుతున్నాను
          </label>
        </fieldset>
        <label
          className={`${GO} mb-2 w-full cursor-pointer ${rights ? "" : "pointer-events-none opacity-50"}`}
        >
          📷 ఫోటో ఎంచుకోండి
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy || !rights}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setBusy(true);
              try {
                if (
                  await act("media_add", {
                    kind: "photo",
                    caption: cap,
                    rights,
                    image: await shrinkPhoto(f),
                  })
                ) {
                  setCap("");
                  setOk(true);
                  await load();
                }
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
            if (await act("media_add", { kind: "video", caption: cap, youtube: yt })) {
              setYt("");
              setCap("");
              setOk(true);
              await load();
            }
          }}
        >
          🎬 వీడియో చేర్చు
        </button>
        <Saved ok={ok} />
      </Card>
      <h3 className="px-1 font-semibold">ఆమోదం కోసం ({pending.length})</h3>
      {pending.length ? (
        pending.map((m) => (
          <Card key={m.id}>
            {m.kind === "photo" ? <Photo m={m} /> : <p>🎬 youtu.be/{m.youtube_id}</p>}
            {m.caption && <p className="mt-1">{m.caption}</p>}
            <div className="mt-2 flex gap-2">
              <button
                className={GO}
                onClick={async () => {
                  await act("media_set", { id: m.id, status: "approved" });
                  await load();
                }}
              >
                ఆమోదించు
              </button>
              <button
                className={SOFT}
                onClick={async () => {
                  await act("media_set", { id: m.id, status: "hidden" });
                  await load();
                }}
              >
                తొలగించు
              </button>
            </div>
          </Card>
        ))
      ) : (
        <Empty t="ఆమోదం కోసం ఏమీ లేవు" />
      )}
      <h3 className="px-1 font-semibold">కనిపిస్తున్నవి ({shown.length})</h3>
      {shown.map((m) => (
        <Card key={m.id} className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate">
            {m.kind === "photo" ? "📷" : "🎬"} {m.caption || "—"}
          </span>
          <button
            className={SOFT}
            onClick={async () => {
              await act("media_set", { id: m.id, status: "hidden" });
              await load();
            }}
          >
            దాచు
          </button>
        </Card>
      ))}
    </div>
  );
}

function PostsTool({ pub, act, kind }: { pub: Pub; act: Act; kind: "notice" | "special" }) {
  const [sub, setSub] = useState<SubKind>("seva");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [place, setPlace] = useState("");
  const [at, setAt] = useState("");
  const [ok, setOk] = useState(false);
  // Issue #560: the admin may dictate the announcement; it only fills the fields, Publish is still one tap after checking.
  const dictate = useListen("te", (heard) => {
    const d = draftFromSpeech(heard);
    if (!d.title) return;
    if (!title.trim()) { setTitle(d.title); setBody((b) => (b ? `${b} ${d.body}` : d.body).trim()); }
    else setBody((b) => `${b} ${d.title}${d.body ? ` ${d.body}` : ""}`.trim());
    setOk(false);
  }, true);
  const items = (pub?.posts ?? []).filter((p) => p.kind === kind);
  return (
    <div className="space-y-3">
      <Card>
        <div className="mb-2 font-semibold">
          {kind === "notice" ? "కొత్త ప్రకటన" : "కొత్త కార్యక్రమం"}
        </div>
        {kind === "special" && (
          <select
            className={`${FIELD} mb-2`}
            value={sub}
            onChange={(e) => setSub(e.target.value as SubKind)}
            aria-label="రకం"
          >
            {SUBS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.icon} {s.te}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          className={`${SOFT} mb-2 w-full`}
          aria-pressed={dictate.listening}
          onClick={() => (dictate.listening ? dictate.stop() : dictate.listen())}
        >
          {dictate.listening ? "⏹ ఆపండి — మాటలు రాశాం, సరిచూసి ప్రచురించండి" : "🎤 చెప్పండి (మాటలతో రాయండి)"}
        </button>
        <OnlineAsk v={dictate} />
        <input
          className={`${FIELD} mb-2`}
          placeholder="శీర్షిక"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className={`${FIELD} mb-2`}
          rows={3}
          placeholder="వివరాలు"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {kind === "special" && (
          <>
            <input
              className={`${FIELD} mb-2`}
              placeholder="స్థలం"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
            />
            <input
              type="datetime-local"
              className={`${FIELD} mb-2`}
              value={at}
              onChange={(e) => setAt(e.target.value)}
              aria-label="తేదీ, సమయం"
            />
          </>
        )}
        <button
          className={GO}
          disabled={title.trim().length < 3}
          onClick={async () => {
            const r = await act("post_add", {
              kind,
              sub: kind === "special" ? sub : null,
              title,
              body,
              place,
              starts_at: at ? istLocalToIso(at) : null,
            });
            if (r) {
              setTitle("");
              setBody("");
              setPlace("");
              setAt("");
              setOk(true);
            }
          }}
        >
          ప్రచురించు
        </button>
        <Saved ok={ok} />
      </Card>
      {items.length ? (
        items.map((p) => (
          <Card key={p.id} className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold">{p.title}</div>
              <div className="text-sm opacity-75">
                {[
                  p.sub ? SUBS.find((s) => s.id === p.sub)?.te : null,
                  p.starts_at ? whenText(p.starts_at) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
            <button
              className={SOFT}
              aria-label="తొలగించు"
              onClick={() => void act("post_del", { id: p.id })}
            >
              🗑️
            </button>
          </Card>
        ))
      ) : (
        <Empty />
      )}
    </div>
  );
}

function HelpTool({
  act,
  keyId,
  temple,
}: {
  act: Act;
  keyId: string | null;
  temple: string | null;
}) {
  const [list, setList] = useState<Help[]>([]);
  const load = async () => {
    if (!keyId || !temple) return;
    try {
      setList(await spaceDo<Help[]>(keyId, "help_list", temple));
    } catch {
      setList([]);
    }
  };
  useEffect(() => {
    void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyId, temple]);
  if (!list.length) return <Empty t="అభ్యర్థనలు లేవు" />;
  return (
    <div className="space-y-3">
      {list.map((h) => (
        <Card key={h.id}>
          <div className="font-semibold">
            {h.name} {h.status === "done" && "✓"}
          </div>
          <p>{h.body}</p>
          <div className="mt-2 flex gap-2">
            <a
              className={SOFT}
              href={`https://wa.me/${h.phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
            >
              💬 WhatsApp
            </a>
            <button
              className={SOFT}
              onClick={async () => {
                await act("help_set", { id: h.id, status: h.status === "open" ? "done" : "open" });
                await load();
              }}
            >
              {h.status === "open" ? "పూర్తయింది" : "మళ్ళీ తెరువు"}
            </button>
          </div>
        </Card>
      ))}
    </div>
  );
}

const pjErr = (e: unknown) =>
  /no_links/.test(String((e as Error)?.message))
    ? "అక్షరాలు మాత్రమే — లింకులు, ఫోన్ నంబర్లు వద్దు"
    : /bad_seva/.test(String((e as Error)?.message))
      ? "సమయం, పేరు (2–40 అక్షరాలు) సరిగా ఇవ్వండి"
      : /too_many/.test(String((e as Error)?.message))
        ? "20 వరకే చేర్చవచ్చు, కొన్ని తొలగించండి"
        : "కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి";

function useHome(keyId: string | null, temple: string | null) {
  const [home, setHome] = useState<PjHome | null>(null);
  const load = async () => {
    if (!keyId || !temple) return;
    try {
      setHome(await pjDo<PjHome>(keyId, "home", temple));
    } catch {
      setHome(null);
    }
  };
  useEffect(() => {
    void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyId, temple]);
  return { home, load };
}

function DetailsTool({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const { home, load } = useHome(keyId, temple);
  const [v, setV] = useState({ deity: "", timings: "", festivals: "", about: "" });
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (home)
      setV({
        deity: home.temple.deity ?? "",
        timings: home.temple.timings ?? "",
        festivals: home.temple.festivals ?? "",
        about: home.temple.about ?? "",
      });
  }, [home]);
  if (!home) return <Empty t="వివరాలు తెరుస్తున్నాం…" />;
  const f = (k: keyof typeof v, label: string, max: number, area = false) => (
    <label className="block space-y-1 text-sm font-semibold">
      {label}
      {area ? (
        <textarea
          className={FIELD}
          rows={4}
          maxLength={max}
          value={v[k]}
          onChange={(e) => setV({ ...v, [k]: e.target.value })}
        />
      ) : (
        <input
          className={FIELD}
          maxLength={max}
          value={v[k]}
          onChange={(e) => setV({ ...v, [k]: e.target.value })}
        />
      )}
    </label>
  );
  return (
    <Card>
      <div className="mb-2 font-semibold">🛕 {home.temple.name}</div>
      <div className="space-y-2">
        {f("deity", "ప్రధాన దైవం", 80)}
        {f("timings", "దర్శన సమయాలు", 120)}
        {f("festivals", "ముఖ్య పండుగలు", 160)}
        {f("about", "ఆలయ పరిచయం", 300, true)}
      </div>
      <button
        className={`${GO} mt-3 w-full`}
        onClick={async () => {
          try {
            await pjDo(keyId as string, "info", home.temple.id, v);
            setMsg("✓ భద్రపరచబడింది — ఆలయ పేజీలో ఇప్పుడే కనిపిస్తుంది");
            await load();
          } catch (e) {
            setMsg(pjErr(e));
          }
        }}
      >
        💾 భద్రపరచు
      </button>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
    </Card>
  );
}

function DailyTool({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const { home, load } = useHome(keyId, temple);
  const [at, setAt] = useState("06:00");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  if (!home) return <Empty t="తెరుస్తున్నాం…" />;
  const run = async (fn: () => Promise<unknown>, ok = "") => {
    try {
      await fn();
      setMsg(ok);
      await load();
      return true;
    } catch (e) {
      setMsg(pjErr(e));
      return false;
    }
  };
  return (
    <div className="space-y-3">
      <Card>
        <div className="mb-2 font-semibold">కొత్త నిత్య కార్యక్రమం</div>
        <input
          className={`${FIELD} mb-2`}
          type="time"
          value={at}
          onChange={(e) => setAt(e.target.value)}
        />
        <input
          className={`${FIELD} mb-2`}
          maxLength={40}
          placeholder="పేరు (ఉదా: సుప్రభాత సేవ)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className={GO}
          disabled={!timeOk(at) || name.trim().length < 2}
          onClick={async () => {
            if (
              await run(
                () => pjDo(keyId as string, "seva_add", home.temple.id, { at, name: name.trim() }),
                "✓ చేర్చాం",
              )
            )
              setName("");
          }}
        >
          చేర్చు
        </button>
        {msg && <p className="mt-2 text-sm">{msg}</p>}
      </Card>
      {home.sevas.length ? (
        home.sevas.map((s) => (
          <Card key={s.id} className="flex items-center justify-between gap-2">
            <span>
              🕘 {timeText(s.at)} · {s.name}
            </span>
            <button
              className={SOFT}
              onClick={() =>
                run(() => pjDo(keyId as string, "seva_del", home.temple.id, { id: s.id }))
              }
            >
              తొలగించు
            </button>
          </Card>
        ))
      ) : (
        <Empty t="ఇంకా నిత్య కార్యక్రమాలు లేవు" />
      )}
    </div>
  );
}

function StoryTool({
  pub,
  act,
  keyId,
  temple,
}: {
  pub: Pub;
  act: Act;
  keyId: string | null;
  temple: string | null;
}) {
  const [kind, setKind] = useState<"history" | "legend">("history");
  const [body, setBody] = useState("");
  const [source, setSource] = useState("");
  const [ok, setOk] = useState(false);
  const [list, setList] = useState(pub?.stories ?? []);
  const load = async () => {
    if (!temple) return;
    try {
      const r = await spacePublic(temple);
      setList(r?.stories ?? []);
    } catch {
      /* keep list */
    }
  };
  useEffect(() => {
    void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyId, temple]);
  return (
    <div className="space-y-3">
      <Card>
        <div className="mb-2 flex gap-2">
          <button className={kind === "history" ? GO : SOFT} onClick={() => setKind("history")}>
            ✅ చరిత్ర (ఆధారం తప్పనిసరి)
          </button>
          <button className={kind === "legend" ? GO : SOFT} onClick={() => setKind("legend")}>
            🪔 స్థల పురాణం
          </button>
        </div>
        <textarea
          className={`${FIELD} mb-2`}
          rows={4}
          maxLength={600}
          placeholder={kind === "history" ? "సరిచూసిన చారిత్రక వివరం" : "ఊరిలో చెప్పే సంప్రదాయ కథ"}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {kind === "history" && (
          <input
            className={`${FIELD} mb-2`}
            placeholder="ఆధారం (ఉదా: పురావస్తు శాఖ నివేదిక)"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
        )}
        <button
          className={GO}
          disabled={body.trim().length < 10 || (kind === "history" && source.trim().length < 3)}
          onClick={async () => {
            if (await act("story_add", { kind, body, source })) {
              setBody("");
              setSource("");
              setOk(true);
              await load();
            }
          }}
        >
          చేర్చు
        </button>
        <Saved ok={ok} />
      </Card>
      {list.map((st) => (
        <Card key={st.id} className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-sm">
            {st.kind === "history" ? "✅" : "🪔"} {st.body}
          </span>
          <button
            className={SOFT}
            onClick={async () => {
              await act("story_del", { id: st.id });
              await load();
            }}
          >
            తొలగించు
          </button>
        </Card>
      ))}
    </div>
  );
}
