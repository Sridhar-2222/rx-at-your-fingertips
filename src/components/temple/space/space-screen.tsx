// Sanatana AI — Temple Space (issue #537, owner design pack 3 Dec 2026). Home: Telugu "సనాతన" heading and the letters
// A and I built from real service buttons, a seated priest at the left that never covers a control, the membership
// strip and the exact footer copy. Every screen has its own palette (lib/sanatana.ts). Devotee screens are in
// space-views.tsx, the separate Pujari Control in space-pujari.tsx. All rules are enforced in the database.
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
  A_BLOCKS,
  FOOTER_COPY,
  I_BLOCKS,
  PALETTES,
  TITLES,
  errorNote,
  membershipOf,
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
  MahadevView,
  MembershipView,
  OthersView,
  PilgrimageView,
  SpecialView,
  SupportView,
  TemplesView,
} from "./space-views";
import { PujariView } from "./space-pujari";

const TEMPLE_VIEWS: View[] = [
  "temples",
  "live",
  "daily",
  "special",
  "pilgrimage",
  "devotees",
  "pujari",
  "mahadev",
];

export function SpaceScreen() {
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
  const membership = membershipOf(since.data);
  const signOut = () => {
    keepKey(null);
    setKey(null);
  };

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
          name={me.data?.name ?? null}
          liveCount={pub?.live.length ?? 0}
          banner={banner}
          onSignOut={signOut}
          membershipNote={
            membership && !membership.ended ? `${membership.daysLeft} రోజులు మిగిలాయి` : null
          }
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
            <Guard
              view={view}
              onReport={(note) => {
                setSupportText(note);
                go("support");
              }}
            >
              {view === "temples" && <TemplesView pub={pub} go={go} />}
              {view === "live" && <LiveView pub={pub} />}
              {view === "daily" && <DailyView pub={pub} />}
              {view === "special" && <SpecialView pub={pub} me={me.data} act={act} go={go} />}
              {view === "pilgrimage" && <PilgrimageView act={act} />}
              {view === "devotees" && (
                <DevoteesView pub={pub} me={me.data} signedIn={!!key} act={act} />
              )}
              {view === "knowledge" && <KnowledgeView />}
              {view === "family" && <FamilyView go={go} />}
              {view === "others" && <OthersView />}
              {view === "membership" && <MembershipView m={membership} />}
              {view === "support" && (
                <SupportView act={act} signedIn={!!key} preset={supportText} />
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
// Look follows the owner's picture (3 Dec 2026): maroon heading, golden arch with four maroon blocks, golden pillar.
const TONE: Record<Block["tone"], string> = {
  maroon: "bg-[linear-gradient(180deg,#7a1f2a,#5e1520)]",
  green: "bg-[linear-gradient(180deg,#1f6b45,#134d31)]",
  brown: "bg-[linear-gradient(180deg,#7a4a22,#5a3416)]",
  teal: "bg-[linear-gradient(180deg,#14615a,#0d4540)]",
  plum: "bg-[linear-gradient(180deg,#6c2347,#4d1633)]",
};
const GOLD = "linear-gradient(160deg,#f2dca0 0%,#d9b76a 45%,#b98f42 100%)";
const GOLD_LINE = "inset 0 0 0 2px rgba(255,236,170,.75), 0 1px 3px rgba(60,30,0,.35)";
const STONE = "linear-gradient(160deg,#d8ccb2 0%,#c2b394 45%,#a99a7c 100%)";
const BLOCK =
  "flex h-full w-full flex-col items-center justify-center gap-0.5 px-1 text-center leading-tight text-[#fbeccb] transition active:brightness-110 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-white";

function BlockButton({
  b,
  go,
  className = "",
}: {
  b: Block;
  go: (v: View) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => go(b.id)}
      style={{ boxShadow: GOLD_LINE }}
      className={`${BLOCK} rounded-xl ${TONE[b.tone]} ${className}`}
    >
      <span aria-hidden className="text-lg leading-none">
        {b.icon}
      </span>
      <span className="text-[12px] font-bold [overflow-wrap:anywhere] sm:text-sm">{b.te}</span>
      {b.sub && <span className="text-[10px] opacity-85 sm:text-xs">{b.sub}</span>}
    </button>
  );
}

/** Golden temple arch: the "ఆలయాలు" heading button on top, four blocks in a 2 x 2 window. */
function TempleArch({ go }: { go: (v: View) => void }) {
  const [head, ...four] = A_BLOCKS as [Block, Block, Block, Block, Block];
  return (
    <div className="relative h-full" role="group" aria-label="ఆలయాలు">
      <div
        className="flex h-full flex-col rounded-t-[999px] p-2 pt-5"
        style={{ background: GOLD, boxShadow: "0 3px 8px rgba(80,50,10,.35)" }}
      >
        <button
          type="button"
          onClick={() => go(head.id)}
          style={{ boxShadow: GOLD_LINE }}
          className="mx-auto flex min-h-14 w-[86%] items-center justify-center gap-1 rounded-t-[999px] bg-[linear-gradient(180deg,#7a1f2a,#5e1520)] pt-3 text-lg font-bold text-[#fbeccb] focus-visible:outline focus-visible:outline-4 focus-visible:outline-white"
        >
          <span aria-hidden>🛕</span> {head.te}
        </button>
        <div
          className="mt-1.5 grid flex-1 grid-cols-2 grid-rows-2 gap-1.5 rounded-lg p-1.5"
          style={{ background: "linear-gradient(180deg,#e7cd8a,#c89f4e)" }}
        >
          {four.map((b) => (
            <BlockButton key={b.te} b={b} go={go} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Golden pillar: lotus capital, six blocks, lotus base. */
function GoldPillar({ go }: { go: (v: View) => void }) {
  const FLUTES = "repeating-linear-gradient(90deg, rgba(120,80,20,.14) 0 2px, transparent 2px 8px)";
  const bar = (cls: string) => (
    <div
      aria-hidden
      className={cls}
      style={{ background: GOLD, boxShadow: "0 1px 2px rgba(60,30,0,.4)" }}
    />
  );
  return (
    <div className="flex h-full flex-col drop-shadow-md" role="group" aria-label="సేవలు">
      {bar("-mx-1 h-3 rounded-t-md")}
      {bar("mt-px h-1.5")}
      <div
        className="mx-0.5 flex flex-1 flex-col gap-1.5 px-1.5 py-2"
        style={{ background: `${FLUTES}, ${GOLD}` }}
      >
        {I_BLOCKS.map((b) => (
          <div key={b.te} className="flex-1 overflow-hidden rounded-xl">
            <BlockButton b={b} go={go} className="!px-0.5" />
          </div>
        ))}
      </div>
      {bar("mb-px h-1.5")}
      {bar("-mx-1 h-3 rounded-b-md")}
    </div>
  );
}

function Home({
  go,
  signedIn,
  name,
  liveCount,
  banner,
  onSignOut,
  membershipNote,
}: {
  go: (v: View) => void;
  signedIn: boolean;
  name: string | null;
  liveCount: number;
  banner: ReactNode;
  onSignOut: () => void;
  membershipNote: string | null;
}) {
  const home = PALETTES.home;
  return (
    <div
      className="mx-auto max-w-3xl px-3 pt-4"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.65), transparent 60%), repeating-linear-gradient(90deg, rgba(120,104,78,.05) 0 2px, transparent 2px 46px)",
      }}
    >
      {/* Board = heading arch + letters A and I in ONE column, so the arch is centred over the whole board.
          Priest: wide screens at the left of the board; phones get him on the steps below. Never over a button. */}
      <div className="sm:grid sm:grid-cols-[minmax(150px,1fr)_auto] sm:items-end sm:gap-4">
        <img
          src="/sanatana-pujari.webp"
          alt=""
          width={336}
          height={504}
          className="pointer-events-none hidden w-full max-w-[220px] justify-self-end drop-shadow-md sm:block"
        />
        <div className="mx-auto w-full max-w-[400px] px-2">
          {/* Heading: Telugu "సనాతన" only; the letters A and I below finish "సనాతన AI". */}
          <div className="rounded-t-[56px] p-1.5" style={{ background: GOLD }}>
            <div className="rounded-t-[50px] bg-[linear-gradient(180deg,#7a1f2a,#5a121c)] px-4 pb-3 pt-2 text-center text-[#fbeccb] shadow-[inset_0_0_0_1px_rgba(255,236,170,.4)]">
              <div aria-hidden className="text-xl leading-none">
                ॐ
              </div>
              <h1 className="font-display text-5xl font-bold leading-tight sm:text-6xl">
                సనాతన<span className="sr-only"> AI</span>
              </h1>
            </div>
          </div>
          <div className="mt-3 grid h-[400px] grid-cols-[1.9fr_1fr] gap-2.5 sm:h-[440px]">
            <TempleArch go={go} />
            <GoldPillar go={go} />
          </div>
        </div>
      </div>

      {/* Steps: priest seated diagonally at the left (phones), greeting and today's live status at the right. */}
      <div className="relative mt-3 flex min-h-[150px] items-end gap-2 rounded-2xl bg-gradient-to-b from-transparent to-[#ddd2bb]/70 sm:min-h-0">
        <img
          src="/sanatana-pujari.webp"
          alt=""
          width={336}
          height={504}
          className="pointer-events-none -mb-1 w-[112px] shrink-0 drop-shadow-md sm:hidden"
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
              🪔 ఈ రోజు సేవలు చూడటానికి “నిత్య కార్యక్రమాలు” నొక్కండి
            </p>
          )}
          {!signedIn && (
            <a
              href={spaceSignIn()}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-12 items-center justify-center rounded-xl px-3 text-center font-semibold text-white"
              style={{ background: home.accent }}
            >
              WhatsApp లో “సనాతన” పంపి సైన్ ఇన్
            </a>
          )}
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
          <span className="col-span-2 grid grid-cols-2 divide-x divide-[#e9d9bd]/40 rounded-xl bg-[#6b2328] py-3 text-[#f1e2c6]">
            <span className="px-3">
              <span className="block text-lg font-bold">🎁 100 రోజులు</span>
              <span className="block text-sm">ఉచిత పరిచయ కాలం</span>
              {membershipNote && <span className="block text-xs opacity-80">{membershipNote}</span>}
            </span>
            <span className="px-3">
              <span className="block text-lg font-bold">₹100 ఒక్కసారి</span>
              <span className="block text-sm">జీవితకాల సభ్యత్వం</span>
            </span>
          </span>
        </button>
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          <button
            onClick={() => go("mahadev")}
            className="min-h-11 rounded-full border border-[#cdbfa3] bg-[#faf7f0] px-4 font-semibold"
          >
            🔱 మహాదేవ్ · పూజారి
          </button>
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
        <p className="px-2 pb-2 text-center text-sm leading-relaxed opacity-85">{FOOTER_COPY}</p>
      </div>
    </div>
  );
}
