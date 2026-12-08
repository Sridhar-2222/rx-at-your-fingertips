// Sanatana AI — Temple Space (issue #537, owner design pack 3 Dec 2026). Home: Telugu "సనాతన" heading and the letters
// A and I built from real service buttons, a seated priest at the left that never covers a control, the membership
// strip and the exact footer copy. Every screen has its own palette (lib/sanatana.ts). Devotee screens are in
// space-views.tsx, the separate Pujari Control in space-pujari.tsx. All rules are enforced in the database.
import { wearRoleApp } from "@/lib/role-apps";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { browse, claim, keepKey, readKey } from "@/lib/temple";
import {
  spaceDo,
  spaceErr,
  spacePublic,
  spaceSignIn,
  spaceSince,
  type SpaceMe,
} from "@/lib/temple-space";
import {
  DEMO_COPY,
  LEFT_PILLAR,
  RIGHT_PILLAR,
  TEMPLE_BLOCKS,
  ROW_BLOCKS,
  OTHERS_BLOCK,
  ADMIN_BLOCK,
  TITLES,
  errorNote,
  paletteOf,
  viewFrom,
  type Block,
  type View,
} from "@/lib/sanatana";
import { FIELD, vars } from "./space-ui";
import {
  DailyView,
  DevoteesView,
  FamilyView,
  KnowledgeView,
  LiveView,
  SadhanaView,
  SevaView,
  MahadevView,
  MembershipView,
  OthersView,
  PilgrimageView,
  SpecialView,
  SupportView,
  TemplesView,
} from "./space-views";
import { PujariView } from "./space-pujari";
import { CentralHelpPanel, LibrarySearch, LocationShare, RolesPanel, SignInBox, VoiceBar } from "./space-app-tools";
import { JeevanaView } from "./space-reference";
import { CircleCard } from "./space-circle";

const TEMPLE_VIEWS: View[] = [
  "temples",
  "live",
  "sadhana",
  "seva",
  "daily",
  "special",
  "pilgrimage",
  "devotees",
  "jeevana",
  "pujari",
  "mahadev",
];

export function SpaceScreen() {
  useEffect(() => {
    wearRoleApp("devotee");
    // #593: React's head rendering puts the all-in-one manifest back after this screen has chosen the
    // "AI for Sanatani" one, so the phone would install Rx Fingertip. Re-apply whenever the head changes.
    const want = "/apps/role-devotee.webmanifest";
    const fix = () => {
      const l = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (l && l.getAttribute("href") !== want) wearRoleApp("devotee");
    };
    const mo = new MutationObserver(fix);
    mo.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
    fix();
    return () => mo.disconnect();
  }, []);
  const qc = useQueryClient();
  const [key, setKey] = useState<string | null>(null);
  const [view, setViewState] = useState<View>("home");
  const [temple, setTemple] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [supportText, setSupportText] = useState("");

  // ?v=<view> keeps the phone's Back button working between screens.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setViewState(viewFrom(q.get("v")));
    const c = q.get("c");
    if (c) {
      void claim(c)
        .then((r) => {
          keepKey(r.token);
          setKey(r.token);
        })
        .catch(() => setMsg("లింక్ గడువు ముగిసింది — WhatsApp లో మళ్ళీ “సనాతన” అని పంపండి"))
        .finally(() => {
          q.delete("c");
          const rest = q.toString();
          window.history.replaceState(
            null,
            "",
            window.location.pathname + (rest ? `?${rest}` : ""),
          );
        });
    } else setKey(readKey());
    const onPop = () =>
      setViewState(viewFrom(new URLSearchParams(window.location.search).get("v")));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const go = useCallback((v: View) => {
    setMsg(null);
    setViewState(v);
    window.history.pushState(
      null,
      "",
      v === "home" ? window.location.pathname : `${window.location.pathname}?v=${v}`,
    );
    window.scrollTo({ top: 0 });
  }, []);

  const temples = useQuery({ queryKey: ["sp-temples"], queryFn: browse });
  const me = useQuery({
    queryKey: ["sp-me", key],
    enabled: !!key,
    queryFn: () => spaceDo<SpaceMe>(key!, "me"),
    retry: false,
  });
  const since = useQuery({
    queryKey: ["sp-since", key],
    enabled: !!key,
    queryFn: () => spaceSince(key!),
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
  const act = async (op: string, args: Record<string, unknown> = {}, t: string | null = temple) => {
    if (!key) {
      setMsg("ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి");
      return null;
    }
    try {
      setMsg(null);
      const r = await spaceDo(key, op, t, args);
      void qc.invalidateQueries({ queryKey: ["sp-pub"] });
      void qc.invalidateQueries({ queryKey: ["sp-me"] });
      return r ?? true;
    } catch (e) {
      setMsg(spaceErr(e));
      return null;
    }
  };
  const pub = data.data;
  const tName = pub?.temple?.name ?? temples.data?.temples.find((x) => x.id === temple)?.name ?? "";
  const signOut = () => {
    keepKey(null);
    setKey(null);
  };

  // AI for Sanatani (#593): voice bar, in-app sign-in and location sharing, shown on every screen.
  const [showSignIn, setShowSignIn] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const tools = (
    <div className="space-y-3">
      <VoiceBar go={go} onSignIn={() => setShowSignIn(true)} onLocation={() => setShowLocation(true)} />
      {!key && (showSignIn || view === "home") && <SignInBox onKey={(k) => { setKey(k); setShowSignIn(false); }} />}
      {showLocation ? (
        <LocationShare onClose={() => setShowLocation(false)} />
      ) : (
        <button type="button" className="min-h-11 w-full rounded-xl border-2 border-current/30 px-4 text-sm font-semibold" onClick={() => setShowLocation(true)}>
          📍 నా స్థానం పంపండి (మీ అనుమతితో)
        </button>
      )}
    </div>
  );

  const pal = paletteOf(view);
  const banner = (
    <>
      {msg && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-rose-900">
          {msg}
        </p>
      )}
    </>
  );

  return (
    <div
      lang="te"
      style={vars(pal)}
      className="min-h-screen bg-[var(--bg)] pb-10 text-[var(--text)]"
    >
      {view === "home" ? (
        <Home
          go={go}
          signedIn={!!key}
          isAdmin={isAdmin}
          name={me.data?.name ?? null}
          liveCount={pub?.live.length ?? 0}
          banner={
            <>
              {banner}
              <CircleCard
                keyId={key}
                pujariTemple={me.data?.admin[0] ? { id: me.data.admin[0].id, name: me.data.admin[0].name } : null}
                go={go}
                pick={setTemple}
              />
              {tools}
            </>
          }
          onSignOut={signOut}
        />
      ) : (
        <div className="mx-auto max-w-xl">
          <header className="sticky top-0 z-20 bg-[var(--band)] px-4 pb-4 pt-3 text-[var(--band-text)] shadow">
            <div className="flex gap-2">
              <button
                className="min-h-11 rounded-full border border-current/30 px-4 text-sm font-semibold"
                onClick={() => window.history.back()}
              >
                ← వెనుకకు
              </button>
              <button
                className="min-h-11 rounded-full border border-current/30 px-4 text-sm font-semibold"
                onClick={() => go("home")}
              >
                🏠 హోమ్
              </button>
              {view !== "support" && (
                <button
                  className="ml-auto min-h-11 rounded-full border border-current/30 px-4 text-sm font-semibold"
                  onClick={() => go("support")}
                >
                  🛟 సహాయం
                </button>
              )}
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold">{TITLES[view]}</h1>
          </header>
          <main className="space-y-4 px-4 py-4">
            {TEMPLE_VIEWS.includes(view) && (temples.data?.temples.length ?? 0) > 1 && (
              <select
                className={FIELD}
                value={temple ?? ""}
                onChange={(e) => setTemple(e.target.value)}
                aria-label="ఆలయం"
              >
                {temples.data!.temples.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.town ? ` · ${t.town}` : ""}
                  </option>
                ))}
              </select>
            )}
            {banner}
            {tools}
            <Guard
              view={view}
              onReport={(note) => {
                setSupportText(note);
                go("support");
              }}
            >
              {view === "temples" && <TemplesView pub={pub} go={go} keyId={key} temples={temples.data?.temples ?? []} act={act} />}
              {view === "live" && <LiveView pub={pub} />}
              {view === "sadhana" && <SadhanaView pub={pub} />}
              {view === "seva" && (
                <SevaView
                  pub={pub}
                  me={me.data}
                  signedIn={!!key}
                  act={act}
                  go={go}
                  preset={supportText}
                />
              )}
              {view === "daily" && <DailyView pub={pub} />}
              {view === "special" && <SpecialView pub={pub} me={me.data} act={act} go={go} />}
              {view === "pilgrimage" && <PilgrimageView act={act} temples={temples.data?.temples ?? []} />}
              {view === "devotees" && (
                <DevoteesView pub={pub} me={me.data} signedIn={!!key} act={act} />
              )}
              {view === "jeevana" && <JeevanaView />}
              {view === "knowledge" && (
                <>
                  <LibrarySearch />
                  <KnowledgeView />
                </>
              )}
              {view === "family" && <FamilyView go={go} />}
              {view === "others" && <OthersView />}
              {view === "membership" && <MembershipView />}
              {view === "support" && (
                <>
                  <SupportView act={act} signedIn={!!key} preset={supportText} />
                  {key && <CentralHelpPanel keyId={key} />}
                </>
              )}
              {view === "mahadev" && <MahadevView go={go} isAdmin={isAdmin} signedIn={!!key} />}
              {view === "pujari" && (
                <PujariView
                  pub={pub}
                  admin={isAdmin}
                  signedIn={!!key}
                  act={act}
                  keyId={key}
                  temple={temple}
                  templeName={tName}
                />
              )}
              {view === "pujari" && key && temple && isAdmin && <RolesPanel keyId={key} temple={temple} />}
            </Guard>
            {!key && view !== "pujari" && (
              <a
                href={spaceSignIn()}
                target="_blank"
                rel="noreferrer"
                className="block text-center text-sm underline"
              >
                WhatsApp లో “సనాతన” పంపి సైన్ ఇన్ అవ్వండి
              </a>
            )}
          </main>
        </div>
      )}
    </div>
  );
}

/** Privacy-safe error capture: shows a calm message and offers to send only page, screen and error kind. */
class Guard extends Component<
  { view: View; onReport: (note: string) => void; children: ReactNode },
  { note: string | null }
> {
  override state = { note: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { note: errorNote("home", e) };
  }
  override componentDidCatch(e: unknown) {
    this.setState({ note: errorNote(this.props.view, e) });
  }
  override componentDidUpdate(prev: { view: View }) {
    if (prev.view !== this.props.view && this.state.note) this.setState({ note: null });
  }
  override render() {
    if (!this.state.note) return this.props.children;
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
        <p className="font-semibold">ఈ భాగం తెరుచుకోలేదు. మళ్ళీ ప్రయత్నించండి.</p>
        <p className="mt-1 text-sm opacity-75">
          మీ పేరు, ఫోన్ ఏవీ పంపము — పేజీ పేరు మరియు సమస్య రకం మాత్రమే.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="min-h-12 rounded-xl border border-[var(--line)] px-4 font-semibold"
            onClick={() => window.location.reload()}
          >
            🔄 మళ్ళీ
          </button>
          <button
            className="min-h-12 rounded-xl bg-[var(--accent)] px-4 font-semibold text-[var(--accent-text)]"
            onClick={() => this.props.onReport(`సాంకేతిక సమస్య: ${this.state.note}`)}
          >
            సహాయానికి పంపండి
          </button>
        </div>
      </div>
    );
  }
}

// ---------- Home ----------
// Look follows the owner's model picture (3 Dec 2026, second): cream scene, gold-edged A doorway,
// gold pillar, row of five tiles. The ten screens and their rules are unchanged.
const GOLD = "linear-gradient(160deg,#f6e2a6 0%,#e0bc68 45%,#c19844 100%)";
const GOLD_LINE = "inset 0 0 0 2px rgba(255,236,170,.85)";
const STONE = "linear-gradient(160deg,#d8ccb2 0%,#c2b394 45%,#a99a7c 100%)";
const TONE: Record<Block["tone"], string> = {
  maroon: "linear-gradient(180deg,#7a1020,#560a16)",
  green: "linear-gradient(180deg,#14583a,#0b3a26)",
  brown: "linear-gradient(180deg,#7c4a24,#5c3318)",
  teal: "linear-gradient(180deg,#126052,#0b4238)",
};
const BLOCK =
  "flex h-full w-full flex-col items-center gap-0.5 px-1.5 text-center leading-tight text-[#fbeccb] transition active:brightness-110 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-white";

function BlockButton({
  b,
  go,
  className = "",
  low = false,
}: {
  b: Block;
  go: (v: View) => void;
  className?: string;
  /** text near the bottom, where the slanted outline cuts less */
  low?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => go(b.id)}
      style={{ background: TONE[b.tone] }}
      className={`${BLOCK} ${low ? "justify-end pb-3" : "justify-center"} ${className}`}
    >
      <span aria-hidden className="text-xl">
        {b.icon}
      </span>
      <span className="text-[12px] font-bold [overflow-wrap:anywhere] sm:text-base">{b.te}</span>
      {b.sub && (
        <span className="text-[10px] opacity-85 [overflow-wrap:anywhere] sm:text-xs">{b.sub}</span>
      )}
    </button>
  );
}

/** The temple shape: a gold silhouette with three stacked boxes clipped to its slanted outline. */
function TempleShape({ go }: { go: (v: View) => void }) {
  const [top, mid, low] = TEMPLE_BLOCKS as [Block, Block, Block];
  return (
    <div className="relative h-full" role="group" aria-label="ఆలయం">
      <div
        aria-hidden
        className="absolute -inset-1.5"
        style={{ background: GOLD, clipPath: "polygon(34% 0,66% 0,100% 100%,0 100%)" }}
      />
      <div className="relative grid h-full grid-rows-[1.2fr_1fr_1fr] gap-1.5 pt-1.5">
        <div style={{ clipPath: "polygon(34% 0,66% 0,77.3% 100%,22.7% 100%)" }}>
          <BlockButton b={top} go={go} className="!px-[27%]" />
        </div>
        <div style={{ clipPath: "polygon(22.7% 0,77.3% 0,88.7% 100%,11.3% 100%)" }}>
          <BlockButton b={mid} go={go} className="!px-[17%]" />
        </div>
        <div style={{ clipPath: "polygon(11.3% 0,88.7% 0,100% 100%,0 100%)" }}>
          <BlockButton b={low} go={go} className="!px-[9%]" />
        </div>
      </div>
    </div>
  );
}

/** A gold pillar with one block: capital, the block, base. */
function GoldPillar({ b, go }: { b: Block; go: (v: View) => void }) {
  const bar = (cls: string) => (
    <div
      aria-hidden
      className={cls}
      style={{ background: GOLD, boxShadow: "0 1px 2px rgba(60,30,0,.4)" }}
    />
  );
  return (
    <div className="flex h-full flex-col drop-shadow-md" role="group" aria-label={b.te}>
      {bar("-mx-1 h-3 rounded-t-md")}
      <div className="flex flex-1 flex-col px-1.5 py-2" style={{ background: GOLD }}>
        <div className="flex-1 overflow-hidden rounded-xl" style={{ boxShadow: GOLD_LINE }}>
          <BlockButton b={b} go={go} className="!px-0.5" />
        </div>
      </div>
      {bar("-mx-1 h-3 rounded-b-md")}
    </div>
  );
}

/** Four tiles under the board. */
function TileRow({ go }: { go: (v: View) => void }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-1.5" role="group" aria-label="మరిన్ని">
      {ROW_BLOCKS.map((b) => (
        <button
          key={b.te}
          type="button"
          onClick={() => go(b.id)}
          style={{ background: TONE[b.tone], boxShadow: `${GOLD_LINE}, 0 0 0 2px #d9b052` }}
          className="flex min-h-[72px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-center text-[13px] font-bold leading-tight text-[#fbeccb] focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#5a121c]"
        >
          <span aria-hidden className="text-xl">
            {b.icon}
          </span>
          <span className="[overflow-wrap:anywhere]">{b.te}</span>
        </button>
      ))}
    </div>
  );
}

function Home({
  go,
  signedIn,
  isAdmin,
  name,
  liveCount,
  banner,
  onSignOut,
}: {
  go: (v: View) => void;
  signedIn: boolean;
  isAdmin: boolean;
  name: string | null;
  liveCount: number;
  banner: ReactNode;
  onSignOut: () => void;
}) {
  return (
    <div
      className="mx-auto max-w-3xl px-3 pt-4"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.65), transparent 60%), repeating-linear-gradient(90deg, rgba(120,104,78,.05) 0 2px, transparent 2px 46px)",
      }}
    >
      {/* Scene: heading, the A doorway and gold pillar in ONE column (so the heading is centred over the whole board),
          then five tiles. The priest sits on the floor below, never over a button. */}
      <div
        className="rounded-3xl px-2 pb-3 pt-3"
        style={{
          backgroundImage:
            "radial-gradient(circle at 0% 45%, rgba(150,170,90,.35), transparent 30%), radial-gradient(circle at 100% 30%, rgba(150,170,90,.3), transparent 30%), linear-gradient(180deg,#fbf3e0 0%,#f7e9c9 100%)",
        }}
      >
        <div className="mx-auto w-full max-w-[460px]">
          {/* Heading: Telugu "సనాతన" only; the English AI is read by screen readers. */}
          <div className="rounded-t-[56px] p-1.5" style={{ background: GOLD }}>
            <div
              className="rounded-t-[50px] px-4 pb-2 pt-2 text-center text-[#fbeccb] shadow-[inset_0_0_0_1px_rgba(255,236,170,.4)]"
              style={{ background: TONE.maroon }}
            >
              <div aria-hidden className="text-xl leading-none">
                ॐ
              </div>
              <h1 className="font-display text-[40px] font-bold leading-tight sm:text-6xl">
                సనాతని AI
              </h1>
            </div>
          </div>
          <div className="mt-3 grid h-[420px] grid-cols-[2.1fr_.55fr_.55fr] gap-2.5 sm:h-[460px]">
            <TempleShape go={go} />
            <GoldPillar b={LEFT_PILLAR} go={go} />
            <GoldPillar b={RIGHT_PILLAR} go={go} />
          </div>
          <TileRow go={go} />
          <a
            href="/temple/consult"
            data-testid="consult-tile"
            style={{ background: "#1f5a5a", boxShadow: `${GOLD_LINE}, 0 0 0 2px #d9b052` }}
            className="mt-1.5 flex min-h-[64px] items-center justify-center gap-2 rounded-xl px-2 text-center text-[15px] font-bold text-[#f2f7f5]"
          >
            <span aria-hidden className="text-xl">🪷</span>
            <span>సంప్రదింపులు</span>
            <span className="text-[11px] font-normal opacity-85">వాస్తు · జ్యోతిష్యం · ముహూర్తాలు …</span>
          </a>
          {/* Two open pages (owner, 8 Dec 2026): anyone can use them without signing in. */}
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <a
              href="/temple/yatra"
              data-testid="yatra-tile"
              style={{ background: TONE.green, boxShadow: `${GOLD_LINE}, 0 0 0 2px #d9b052` }}
              className="flex min-h-[64px] flex-col items-center justify-center rounded-xl px-1 text-center text-[13px] font-bold leading-tight text-[#fbeccb]"
            >
              <span aria-hidden className="text-xl">🚩</span>
              <span>తీర్థయాత్రల సహాయం</span>
            </a>
            <a
              href="/temple/jyotisha"
              data-testid="jyotisha-tile"
              style={{ background: "#2c3f6b", boxShadow: `${GOLD_LINE}, 0 0 0 2px #d9b052` }}
              className="flex min-h-[64px] flex-col items-center justify-center rounded-xl px-1 text-center text-[13px] font-bold leading-tight text-[#f2f4fa]"
            >
              <span aria-hidden className="text-xl">🔭</span>
              <span>ఖగోళం · జ్యోతిష్యం</span>
            </a>
          </div>
        </div>
      </div>

      {/* Steps: priest seated diagonally at the left (phones), greeting and today's live status at the right. */}
      <div className="relative mt-3 flex min-h-[150px] items-end gap-2 rounded-2xl bg-[linear-gradient(180deg,#eadfc6,#d3c2a0)] px-2 sm:min-h-0">
        <img
          src="/sanatana-pujari.webp"
          alt=""
          width={336}
          height={504}
          className="pointer-events-none -mb-1 w-[112px] shrink-0 drop-shadow-md"
        />
        <div className="flex-1 space-y-2 pb-3">
          <p className="text-lg font-semibold">
            {signedIn ? `నమస్కారం${name ? `, ${name}` : ""} 🙏` : "నమస్కారం 🙏"}
          </p>
          {liveCount > 0 ? (
            <button
              onClick={() => go("live")}
              className="min-h-12 w-full rounded-xl bg-[#5a1a22] px-3 text-left font-semibold text-[#f5e3d6]"
            >
              <span className="mr-1 rounded bg-red-700 px-1.5 py-0.5 text-xs text-white">LIVE</span>{" "}
              ఇప్పుడు ప్రత్యక్ష దర్శనం
            </button>
          ) : (
            <p className="text-sm opacity-75">
              🪔 ఈ రోజు సేవలు చూడటానికి “కార్యక్రమాలు” నొక్కండి
            </p>
          )}
          {/* Pujari at the centre (8 Dec 2026): the Pujari opens his control; a devotee opens his temple's page.
              The WhatsApp sign-in sits once, in the sign-in box below (bug B2). */}
          <button
            onClick={() => go(isAdmin ? "pujari" : "temples")}
            className="min-h-12 w-full rounded-xl border-2 border-[#8a5a1c] bg-[#fbf3de] px-3 text-left font-semibold text-[#4a1a12]"
          >
            {isAdmin ? "🛕 పూజారి గారూ — మీ గుడి నియంత్రణ" : "🛕 నా గుడి — పూజారి ప్రకటనలు, కార్యక్రమాలు, ఫొటోలు"}
          </button>
        </div>
      </div>

      <div className="mt-3 space-y-3">
        {banner}
        {/* Membership strip (design pack page 1) — opens the membership details. */}
        <button
          onClick={() => go("membership")}
          className="grid w-full grid-cols-2 divide-x divide-[#e9d9bd]/40 rounded-2xl p-1.5 text-left"
          style={{ background: STONE }}
        >
          <span className="col-span-2 rounded-xl bg-[#6b2328] px-3 py-3 text-[#f1e2c6]">
            <span className="block text-lg font-bold">{DEMO_COPY.homeTitle}</span>
            <span className="block text-sm">{DEMO_COPY.homeSub}</span>
          </span>
        </button>
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          <button
            onClick={() => go(OTHERS_BLOCK.id)}
            className="min-h-11 rounded-full border border-[#cdbfa3] bg-[#faf7f0] px-4 font-semibold"
          >
            {OTHERS_BLOCK.icon} {OTHERS_BLOCK.te}
          </button>
          <button
            onClick={() => go("mahadev")}
            className="min-h-11 rounded-full border border-[#cdbfa3] bg-[#faf7f0] px-4 font-semibold"
          >
            🔱 మహాదేవ్
          </button>
          <button
            onClick={() => go(ADMIN_BLOCK.id)}
            className="min-h-11 rounded-full border border-[#cdbfa3] bg-[#faf7f0] px-4 font-semibold"
          >
            {ADMIN_BLOCK.icon} {ADMIN_BLOCK.te}
          </button>
          {isAdmin && (
            <a
              href="/sanatana-drive"
              className="inline-flex min-h-11 items-center rounded-full border border-[#cdbfa3] bg-[#faf7f0] px-4 font-semibold"
            >
              📁 Google Drive
            </a>
          )}
          <button
            onClick={() => window.location.reload()}
            className="min-h-11 rounded-full border border-[#cdbfa3] bg-[#faf7f0] px-4 font-semibold"
          >
            🔄 రిఫ్రెష్
          </button>
          <button
            onClick={() => go("support")}
            className="min-h-11 rounded-full border border-[#cdbfa3] bg-[#faf7f0] px-4 font-semibold"
          >
            🛟 సహాయం
          </button>
          {signedIn && (
            <button onClick={onSignOut} className="min-h-11 rounded-full px-4 underline opacity-75">
              సైన్ అవుట్
            </button>
          )}
        </div>
        <p className="px-2 pb-2 text-center text-sm leading-relaxed opacity-85">
          {DEMO_COPY.footer}
        </p>
      </div>
    </div>
  );
}
