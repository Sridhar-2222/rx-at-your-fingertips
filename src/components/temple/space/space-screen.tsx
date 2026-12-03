// Sanatana AI — Temple Space screen. Peaceful sunlight, Namaskara, Telugu buttons. Two roles in one page:
// Devotee (watch, join a programme, share, send pictures/videos, ask for help) and Pujari/Admin (publish, schedule,
// approve pictures, live links, read help requests). All rules are enforced in the database (temple_space_do).
import { useEffect, useState } from "react";
import { HeritageHeader, MembershipStrip, SpaceHome } from "./space-home";
import { botChatWith } from "@/lib/bot-only";
import { MembershipCard, Stories, SupportBox, TemplePhotos } from "./space-extra";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { browse, claim, embedOf, keepKey, readKey, whenText, istLocalToIso } from "@/lib/temple";
import {
  SUBS,
  spaceDo,
  spaceErr,
  spaceImage,
  spacePublic,
  spaceSignIn,
  shrinkPhoto,
  type Help,
  type Media,
  type Post,
  type SpaceMe,
  type SubKind,
} from "@/lib/temple-space";

type View =
  | "home" | "temples" | "devotees" | "live" | "daily" | "special" | "notices" | "gallery" | "help"
  | "family" | "friends" | "knowledge" | "others";
const BTN =
  "w-full rounded-2xl border border-stone-200 bg-white/80 px-4 py-4 text-left text-lg font-semibold text-stone-800 shadow-sm active:scale-[0.99]";
const GO = "rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-50";
const SOFT = "rounded-xl border border-stone-300 bg-white px-4 py-3 font-semibold text-stone-700";
const FIELD = "w-full rounded-xl border border-stone-200 bg-white px-3 py-3 text-base";

const TITLES: Record<string, string> = {
  temples: "ఆలయాలు",
  devotees: "భక్తులు",
  live: "ప్రత్యక్ష దర్శనం",
  daily: "నిత్య కార్యక్రమాలు",
  special: "ప్రత్యేక కార్యక్రమాలు",
  notices: "ప్రకటనలు",
  gallery: "భక్తుల చిత్రాలు, వీడియోలు",
  help: "తీర్థయాత్రల సహాయం",
  family: "Family Space",
  friends: "స్నేహ వలయం",
  knowledge: "జ్ఞానం",
  others: "ఇతర సేవలు",
};

const LINKBTN =
  "block w-full rounded-2xl border border-stone-300 bg-white px-4 py-4 text-left text-lg font-semibold text-stone-800 shadow-sm active:scale-[0.99]";
function Links({ items }: { items: { te: string; href: string; ext?: boolean }[] }) {
  return (
    <nav className="space-y-3">
      {items.map((i) => (
        <a key={i.te} href={i.href} className={LINKBTN} {...(i.ext ? { target: "_blank", rel: "noreferrer" } : {})}>
          {i.te}
        </a>
      ))}
    </nav>
  );
}

export function SpaceScreen() {
  const qc = useQueryClient();
  const [key, setKey] = useState<string | null>(null);
  const [view, setView] = useState<View>("home");
  const [temple, setTemple] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (c) {
      void claim(c)
        .then((r) => {
          keepKey(r.token);
          setKey(r.token);
        })
        .catch(() => setMsg("లింక్ గడువు ముగిసింది — WhatsApp లో మళ్ళీ “సనాతన” అని పంపండి"))
        .finally(() => window.history.replaceState(null, "", window.location.pathname));
    } else setKey(readKey());
  }, []);

  const temples = useQuery({ queryKey: ["sp-temples"], queryFn: browse });
  const me = useQuery({
    queryKey: ["sp-me", key],
    enabled: !!key,
    queryFn: () => spaceDo<SpaceMe>(key!, "me"),
    retry: false,
  });
  useEffect(() => {
    if (!temple) {
      const first = me.data?.admin[0]?.id ?? temples.data?.temples[0]?.id ?? null;
      if (first) setTemple(first);
    }
  }, [me.data, temples.data, temple]);

  const data = useQuery({
    queryKey: ["sp-pub", temple],
    enabled: !!temple,
    queryFn: () => spacePublic(temple),
    refetchInterval: 60000,
  });
  const isAdmin = !!temple && !!me.data?.admin.some((a) => a.id === temple);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["sp-pub"] });
    void qc.invalidateQueries({ queryKey: ["sp-me"] });
  };
  const act = async (op: string, args: Record<string, unknown> = {}, t: string | null = temple) => {
    if (!key) {
      setMsg("ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి");
      return null;
    }
    try {
      setMsg(null);
      const r = await spaceDo(key, op, t, args);
      refresh();
      return r ?? true;
    } catch (e) {
      setMsg(spaceErr(e));
      return null;
    }
  };
  const pub = data.data;
  const tName = pub?.temple?.name ?? temples.data?.temples.find((x) => x.id === temple)?.name ?? "";

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone-200 via-stone-100 to-stone-50 px-4 py-6 text-stone-800">
      <div className="mx-auto max-w-xl space-y-5">
        <HeritageHeader />

        {(temples.data?.temples.length ?? 0) > 0 && (
          <select
            className={FIELD}
            value={temple ?? ""}
            onChange={(e) => setTemple(e.target.value)}
            aria-label="temple"
          >
            {temples.data!.temples.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.town ? ` · ${t.town}` : ""}
              </option>
            ))}
          </select>
        )}
        <button className={`${SOFT} w-full`} onClick={() => window.location.reload()}>
          🔄 రిఫ్రెష్
        </button>
        {msg && (
          <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-rose-800">
            {msg}
          </p>
        )}
        {!key && (
          <a
            href={spaceSignIn()}
            target="_blank"
            rel="noreferrer"
            className={`${GO} block text-center`}
          >
            WhatsApp లో “సనాతన” పంపి సైన్ ఇన్ అవ్వండి
          </a>
        )}

        {view === "home" ? (
          <SpaceHome go={setView} />
        ) : (
          <div className="space-y-4">
            <button className={SOFT} onClick={() => setView("home")}>
              ← వెనుకకు
            </button>
            <h2 className="text-2xl font-bold text-emerald-900">
              {TITLES[view]}
            </h2>
            {isAdmin && (
              <p className="rounded-xl bg-emerald-100 px-3 py-2 text-sm">🕉️ పూజారి · {tName}</p>
            )}
            {view === "temples" && (
              <div className="space-y-3">
                {pub?.temple && (
                  <Card>
                    <p className="text-lg font-bold">{pub.temple.name}</p>
                    <p className="text-stone-600">{(pub.temple as { town?: string }).town ?? ""}</p>
                  </Card>
                )}
                <TemplePhotos photos={pub?.photos ?? []} admin={isAdmin} keyId={key} temple={temple} onChange={refresh} />
                <Stories stories={pub?.stories ?? []} admin={isAdmin} keyId={key} temple={temple} onChange={refresh} />
                <button className={BTN} onClick={() => setView("devotees")}>🙏 భక్తులు</button>
                <button className={BTN} onClick={() => setView("notices")}>📢 ప్రకటనలు</button>
                <button className={BTN} onClick={() => setView("gallery")}>🖼️ భక్తుల చిత్రాలు, వీడియోలు</button>
                {isAdmin ? (
                  <a className={`${BTN} block`} href="/temple?p=1">🕉️ పూజారి నియంత్రణ · Pujari Control</a>
                ) : (
                  <p className="text-sm text-stone-500">పూజారి నియంత్రణ అనుమతి పొందిన పూజారులకు మాత్రమే.</p>
                )}
                <a className={`${BTN} block`} href="/temple">🛕 గుడి వివరాలు · Temple Home</a>
              </div>
            )}
            {view === "family" && <Links items={[{ te: "👪 Family Space తెరవండి", href: "/life" }, { te: "👨‍👩‍👧 కుటుంబం · Family", href: "/family" }]} />}
            {view === "friends" && <Links items={[{ te: "🤝 స్నేహ వలయం తెరవండి", href: "/circle" }]} />}
            {view === "knowledge" && <Links items={[{ te: "📖 కథలు · జ్ఞానం", href: "/life/stories" }]} />}
            {view === "others" && (
              <Links
                items={[
                  { te: "🛺 ఆటో (Auto)", href: botChatWith("AUTO"), ext: true },
                  { te: "💼 ఉద్యోగాలు (Jobs)", href: botChatWith("JOBS"), ext: true },
                  { te: "🩺 ఆరోగ్యం (Health)", href: botChatWith("HEALTH JOBS"), ext: true },
                  { te: "🧒 పిల్లలు (Kids)", href: "/kids" },
                  { te: "🎓 నేర్చుకోండి · నేర్పండి", href: "/learn-teach" },
                ]}
              />
            )}
            {view === "devotees" && (
              <Devotees
                pub={pub}
                me={me.data}
                signedIn={!!key}
                onSignOut={() => {
                  keepKey(null);
                  setKey(null);
                }}
                go={setView}
              />
            )}
            {view === "live" && <Live pub={pub} admin={isAdmin} act={act} />}
            {view === "daily" && <Daily pub={pub} admin={isAdmin} act={act} />}
            {view === "special" && <Special pub={pub} me={me.data} admin={isAdmin} act={act} />}
            {view === "notices" && <Notices pub={pub} admin={isAdmin} act={act} />}
            {view === "gallery" && (
              <Gallery pub={pub} admin={isAdmin} act={act} temple={temple} keyId={key} />
            )}
            {view === "help" && (
              <>
                <HelpView admin={isAdmin} act={act} keyId={key} temple={temple} />
                <SupportBox keyId={key} page="help" />
              </>
            )}
          </div>
        )}
        <MembershipCard keyId={key} />
        <MembershipStrip />
        <button className={`${SOFT} w-full`} onClick={() => setView("help")}>
          🛟 సహాయం · ఫిర్యాదు
        </button>
      </div>
    </main>
  );
}

type Act = (op: string, args?: Record<string, unknown>, t?: string | null) => Promise<unknown>;
type Pub = ReturnType<typeof spacePublic> extends Promise<infer R> ? R | undefined : never;
const Empty = ({ t = "ఇంకా ఏమీ లేదు" }: { t?: string }) => (
  <p className="rounded-xl bg-white/70 px-4 py-6 text-center text-stone-500">{t}</p>
);
const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-2xl border border-stone-200 bg-white/85 p-4 shadow-sm">{children}</div>
);

async function share(title: string, text: string) {
  const url = window.location.origin + "/temple/space";
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return;
    }
  } catch {
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${title}\n${text}\n${url}`)}`, "_blank");
}

function Devotees({
  pub,
  me,
  signedIn,
  onSignOut,
  go,
}: {
  pub: Pub;
  me?: SpaceMe | undefined;
  signedIn: boolean;
  onSignOut: () => void;
  go: (v: View) => void;
}) {
  const t = pub?.temple;
  return (
    <div className="space-y-3">
      {t && (
        <Card>
          <div className="text-xl font-bold">{t.name}</div>
          {t.deity && <div>🕉️ {t.deity}</div>}
          {t.about && <p className="mt-1">{t.about}</p>}
          {t.timings && <p className="mt-1">🕘 {t.timings}</p>}
          {t.festivals && <p className="mt-1">🎉 {t.festivals}</p>}
        </Card>
      )}
      <Card>
        <p className="mb-2">
          {signedIn
            ? `నమస్కారం${me?.name ? `, ${me.name}` : ""} 🙏`
            : "సైన్ ఇన్ అయితే కార్యక్రమాల్లో పాల్గొనవచ్చు"}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button className={SOFT} onClick={() => go("live")}>
            📺 దర్శనం చూడండి
          </button>
          <button className={SOFT} onClick={() => go("special")}>
            🪔 పాల్గొనండి
          </button>
          <button className={SOFT} onClick={() => go("help")}>
            🛕 సహాయం కోరండి
          </button>
          <button
            className={SOFT}
            onClick={() => void share("Sanatana AI — Temple Space", t?.name ?? "")}
          >
            📤 షేర్ చేయండి
          </button>
        </div>
        {signedIn && (
          <button className="mt-3 text-sm text-stone-500 underline" onClick={onSignOut}>
            సైన్ అవుట్
          </button>
        )}
      </Card>
    </div>
  );
}

function Live({ pub, admin, act }: { pub: Pub; admin: boolean; act: Act }) {
  const [title, setTitle] = useState("");
  const [yt, setYt] = useState("");
  return (
    <div className="space-y-3">
      {pub?.live.length ? (
        pub.live.map((e) => {
          const src = embedOf(e.youtube_id);
          return (
            <Card key={e.code ?? e.title}>
              <div className="mb-2 font-bold">🔴 {e.title}</div>
              {src && (
                <iframe
                  title={e.title}
                  src={src}
                  className="aspect-video w-full rounded-xl"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              )}
              <div className="mt-2 flex gap-2">
                <button className={SOFT} onClick={() => void share(e.title, "ప్రత్యక్ష దర్శనం")}>
                  📤 షేర్
                </button>
                {admin && e.code && (
                  <button className={SOFT} onClick={() => void act("live_end", { code: e.code })}>
                    ముగించు
                  </button>
                )}
              </div>
            </Card>
          );
        })
      ) : (
        <Empty t="ఇప్పుడు ప్రత్యక్ష దర్శనం లేదు" />
      )}
      {admin && (
        <Card>
          <div className="mb-2 font-semibold">కొత్త ప్రత్యక్ష దర్శనం</div>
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
              }
            }}
          >
            ప్రారంభించు
          </button>
        </Card>
      )}
    </div>
  );
}

function Daily({ pub, admin, act }: { pub: Pub; admin: boolean; act: Act }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600">రోజువారీ సేవలు పూజారి పేజీలో మార్చబడతాయి.</p>
      {pub?.sevas.length ? (
        pub.sevas.map((s) => (
          <Card key={s.id}>
            <span className="font-bold text-emerald-900">{s.at}</span> · {s.name}
          </Card>
        ))
      ) : (
        <Empty />
      )}
      {admin && (
        <a className={`${SOFT} block text-center`} href="/temple?p=1">
          🕉️ పూజారి పేజీలో మార్చండి
        </a>
      )}
      {void act}
    </div>
  );
}

function PostForm({
  kind,
  sub,
  act,
  onDone,
}: {
  kind: "special" | "notice";
  sub?: SubKind;
  act: Act;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [place, setPlace] = useState("");
  const [at, setAt] = useState("");
  return (
    <Card>
      <div className="mb-2 font-semibold">
        {kind === "notice" ? "కొత్త ప్రకటన" : "కొత్త కార్యక్రమం"}
      </div>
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
          />
        </>
      )}
      <button
        className={GO}
        disabled={title.trim().length < 3}
        onClick={async () => {
          const r = await act("post_add", {
            kind,
            sub: sub ?? null,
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
            onDone();
          }
        }}
      >
        ప్రచురించు
      </button>
    </Card>
  );
}

function PostCard({ p, going, admin, act }: { p: Post; going: boolean; admin: boolean; act: Act }) {
  return (
    <Card>
      <div className="font-bold">{p.title}</div>
      {p.starts_at && <div className="text-sm text-emerald-900">🗓️ {whenText(p.starts_at)}</div>}
      {p.place && <div className="text-sm">📍 {p.place}</div>}
      {p.body && <p className="mt-1">{p.body}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {p.kind === "special" && (
          <button
            className={going ? SOFT : GO}
            onClick={() => void act(going ? "unrsvp" : "rsvp", { post: p.id }, null)}
          >
            {going ? "✓ వస్తున్నాను" : "🙏 పాల్గొంటాను"}
          </button>
        )}
        {p.kind === "special" && <span className="text-sm text-stone-500">{p.going} మంది</span>}
        <button
          className={SOFT}
          onClick={() =>
            void share(
              p.title,
              [p.place, p.starts_at ? whenText(p.starts_at) : ""].filter(Boolean).join(" · "),
            )
          }
        >
          📤
        </button>
        {admin && (
          <button className={SOFT} onClick={() => void act("post_del", { id: p.id })}>
            🗑️
          </button>
        )}
      </div>
    </Card>
  );
}

function Special({
  pub,
  me,
  admin,
  act,
}: {
  pub: Pub;
  me?: SpaceMe | undefined;
  admin: boolean;
  act: Act;
}) {
  const [sub, setSub] = useState<SubKind | null>(null);
  if (!sub)
    return (
      <div className="space-y-3">
        {SUBS.map((s) => (
          <button key={s.id} className={BTN} onClick={() => setSub(s.id)}>
            {s.icon} {s.te}
          </button>
        ))}
      </div>
    );
  const items = (pub?.posts ?? []).filter((p) => p.kind === "special" && p.sub === sub);
  return (
    <div className="space-y-3">
      <button className={SOFT} onClick={() => setSub(null)}>
        ← {SUBS.find((s) => s.id === sub)?.te}
      </button>
      {items.length ? (
        items.map((p) => (
          <PostCard key={p.id} p={p} going={!!me?.going.includes(p.id)} admin={admin} act={act} />
        ))
      ) : (
        <Empty />
      )}
      {admin && <PostForm kind="special" sub={sub} act={act} onDone={() => undefined} />}
    </div>
  );
}

function Notices({ pub, admin, act }: { pub: Pub; admin: boolean; act: Act }) {
  const items = (pub?.posts ?? []).filter((p) => p.kind === "notice");
  return (
    <div className="space-y-3">
      {items.length ? (
        items.map((p) => <PostCard key={p.id} p={p} going={false} admin={admin} act={act} />)
      ) : (
        <Empty />
      )}
      {admin && <PostForm kind="notice" act={act} onDone={() => undefined} />}
    </div>
  );
}

function Photo({ m }: { m: Media }) {
  const [src, setSrc] = useState<string | null>(m.image ?? null);
  useEffect(() => {
    if (!src)
      void spaceImage(m.id)
        .then(setSrc)
        .catch(() => undefined);
  }, [m.id, src]);
  return src ? (
    <img src={src} alt={m.caption ?? ""} className="w-full rounded-xl" />
  ) : (
    <div className="h-40 animate-pulse rounded-xl bg-emerald-100" />
  );
}

function Gallery({
  pub,
  admin,
  act,
  temple,
  keyId,
}: {
  pub: Pub;
  admin: boolean;
  act: Act;
  temple: string | null;
  keyId: string | null;
}) {
  const [cap, setCap] = useState("");
  const [yt, setYt] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [queue, setQueue] = useState<Media[]>([]);
  const loadQueue = async () => {
    if (!admin || !keyId || !temple) return;
    try {
      setQueue(await spaceDo<Media[]>(keyId, "media_list", temple));
    } catch {
      /* ignore */
    }
  };
  useEffect(() => {
    void loadQueue(); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [admin, temple, keyId]);
  const sent = (r: unknown) =>
    setNote(
      (r as { status?: string } | null)?.status === "approved"
        ? "ప్రచురించబడింది 🙏"
        : "పూజారి ఆమోదం తర్వాత కనిపిస్తుంది 🙏",
    );
  const pending = queue.filter((q) => q.status === "pending");
  return (
    <div className="space-y-3">
      {pub?.media.length ? (
        pub.media.map((m) => (
          <Card key={m.id}>
            {m.kind === "photo" ? (
              <Photo m={m} />
            ) : (
              embedOf(m.youtube_id) && (
                <iframe
                  title={m.caption ?? "video"}
                  src={embedOf(m.youtube_id)!}
                  className="aspect-video w-full rounded-xl"
                  allowFullScreen
                />
              )
            )}
            {m.caption && <p className="mt-1">{m.caption}</p>}
          </Card>
        ))
      ) : (
        <Empty />
      )}
      <Card>
        <div className="mb-2 font-semibold">మీ చిత్రం / వీడియో పంపండి</div>
        <input
          className={`${FIELD} mb-2`}
          placeholder="చిన్న వివరణ (ఐచ్ఛికం)"
          value={cap}
          onChange={(e) => setCap(e.target.value)}
        />
        <label className={`${GO} mb-2 block text-center`}>
          📷 ఫోటో ఎంచుకోండి
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setBusy(true);
              try {
                const image = await shrinkPhoto(f);
                const r = await act("media_add", { kind: "photo", caption: cap, image });
                if (r) {
                  sent(r);
                  setCap("");
                  void loadQueue();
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
              void loadQueue();
            }
          }}
        >
          🎬 వీడియో పంపండి
        </button>
        {note && <p className="mt-2 text-sm text-emerald-800">{note}</p>}
      </Card>
      {admin && pending.length > 0 && (
        <Card>
          <div className="mb-2 font-semibold">ఆమోదం కోసం ({pending.length})</div>
          {pending.map((m) => (
            <div key={m.id} className="mb-3 space-y-2">
              {m.kind === "photo" && m.image ? (
                <img src={m.image} alt="" className="w-full rounded-xl" />
              ) : (
                <p>🎬 youtu.be/{m.youtube_id}</p>
              )}
              {m.caption && <p>{m.caption}</p>}
              <div className="flex gap-2">
                <button
                  className={GO}
                  onClick={async () => {
                    await act("media_set", { id: m.id, status: "approved" });
                    void loadQueue();
                  }}
                >
                  ఆమోదించు
                </button>
                <button
                  className={SOFT}
                  onClick={async () => {
                    await act("media_set", { id: m.id, status: "hidden" });
                    void loadQueue();
                  }}
                >
                  తొలగించు
                </button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function HelpView({
  admin,
  act,
  keyId,
  temple,
}: {
  admin: boolean;
  act: Act;
  keyId: string | null;
  temple: string | null;
}) {
  const [body, setBody] = useState("");
  const [done, setDone] = useState(false);
  const [list, setList] = useState<Help[]>([]);
  const load = async () => {
    if (admin && keyId && temple) {
      try {
        setList(await spaceDo<Help[]>(keyId, "help_list", temple));
      } catch {
        /* ignore */
      }
    }
  };
  useEffect(() => {
    void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [admin, temple, keyId]);
  return (
    <div className="space-y-3">
      <Card>
        <p className="mb-2">
          ఏ క్షేత్రానికి వెళ్ళాలి? ఎప్పుడు, ఎంతమంది? మీ అవసరం రాయండి. పూజారి మిమ్మల్ని
          సంప్రదిస్తారు.
        </p>
        <textarea
          className={`${FIELD} mb-2`}
          rows={4}
          maxLength={300}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setDone(false);
          }}
          placeholder="ఉదా: శ్రీశైలం, 4 మంది, వచ్చే ఆదివారం"
        />
        <button
          className={GO}
          disabled={body.trim().length < 5}
          onClick={async () => {
            if (await act("help_add", { topic: "pilgrimage", body })) {
              setBody("");
              setDone(true);
            }
          }}
        >
          పంపండి
        </button>
        {done && <p className="mt-2 text-emerald-800">పంపబడింది 🙏</p>}
      </Card>
      {admin &&
        list.map((h) => (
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
                  await act("help_set", {
                    id: h.id,
                    status: h.status === "open" ? "done" : "open",
                  });
                  void load();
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
