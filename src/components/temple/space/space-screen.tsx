// Temple Circles (/temple/space; renamed from Sanatana AI by the owner, 8 Dec 2026). Home: the gold arch
// with the name, then four big doors (సనాతని, తీర్థయాత్రలు, మన గుడి, పూజారి స్పేస్) holding every screen, a seated priest
// below that never covers a control, the demo strip and footer. Every screen has its own palette (lib/sanatana.ts).
// Devotee screens are in space-views.tsx, Pujari Space in space-pujari.tsx. All rules are enforced in the database.
import { defaultTemple, eventsBox, keepTemplePick, readTemplePick } from "@/lib/temple-pick";
import { wearRoleApp } from "@/lib/role-apps";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { browse, claim, keepKey, readKey, signOut as serverSignOut } from "@/lib/temple";
import { pushTrace, redact, saveNext, takeNext, traceEnabled, upcomingSpecial, validTemple, type AuthState } from "@/lib/temple-entry";
import {
  spaceDo,
  spaceErr,
  spacePublic,
  spaceSignIn,
  spaceSince,
  type Post,
  type SpaceMe,
} from "@/lib/temple-space";
import {
  BRAND,
  DEMO_COPY,
  DOORS,
  OTHERS_BLOCK,
  TITLES,
  doorOf,
  errorNote,
  paletteOf,
  viewFrom,
  type Block,
  type Door,
  type View,
} from "@/lib/sanatana";
import { FIELD, Row, vars } from "./space-ui";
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
import { AskTemple } from "./space-ask";
import { GroupsView } from "./space-groups";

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
  const [showSignIn, setShowSignIn] = useState(false);

  // ?v=<view> keeps the phone's Back button working between screens; ?t=<temple> keeps the chosen temple (W3).
  const trace = useRef<((step: string, to: string, reason: string | null, auth: AuthState) => void) | null>(null);
  useEffect(() => {
    const started = Date.now();
    const id = Math.random().toString(36).slice(2, 10);
    const on = traceEnabled(window.location.search, window.localStorage, window.location.hostname);
    trace.current = (step, to, reason, auth) => {
      if (!on) return;
      const here = window.location.pathname + window.location.search;
      const list = pushTrace(window.sessionStorage, {
        id, at: new Date().toISOString(), ms: Date.now() - started, step,
        from: document.referrer ? redact(new URL(document.referrer, window.location.href).pathname) : "(none)",
        to, actual: here, reason, auth, build: String(import.meta.env.MODE ?? ""),
        sw: !("serviceWorker" in navigator) ? "unsupported" : navigator.serviceWorker.controller ? "controlled" : "none",
      });
      (window as unknown as { __templeTrace?: unknown }).__templeTrace = list;
    };
    const q = new URLSearchParams(window.location.search);
    setViewState(viewFrom(q.get("v")));
    const t = validTemple(q.get("t"));
    if (t) setTemple(t);
    const reason = q.get("r");
    const saved = readKey();
    const c = q.get("c");
    trace.current("open", window.location.pathname + window.location.search, reason, c ? "claiming" : saved ? "saved" : "none");
    const tidy = () => {
      const now = new URLSearchParams(window.location.search);
      now.delete("c");
      now.delete("r");
      const rest = now.toString();
      window.history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : ""));
    };
    if (c) {
      void claim(c)
        .then((r) => {
          keepKey(r.token);
          setKey(r.token);
          // Back from WhatsApp sign-in: open the screen and temple the person was on (W3), once.
          const next = takeNext(window.localStorage);
          if (next) {
            if (next.t) setTemple(next.t);
            const v = viewFrom(next.v);
            setViewState(v);
            const nq = new URLSearchParams();
            if (next.t) nq.set("t", next.t);
            if (v !== "home") nq.set("v", v);
            const s = nq.toString();
            window.history.replaceState(null, "", window.location.pathname + (s ? `?${s}` : ""));
            trace.current?.("resume", window.location.pathname + window.location.search, "after-sign-in", "claimed");
          } else {
            tidy();
            trace.current?.("claim", window.location.pathname + window.location.search, null, "claimed");
          }
        })
        .catch(() => {
          // W2: an old or used link must not sign out a phone that is already signed in.
          if (saved) setKey(saved);
          else setMsg("లింక్ గడువు ముగిసింది — WhatsApp లో మళ్ళీ “సనాతన” అని పంపండి");
          tidy();
          trace.current?.("claim", window.location.pathname + window.location.search, "code-expired", saved ? "saved" : "expired");
        });
    } else {
      setKey(saved);
      if (reason) tidy();
    }
    const onPop = () => {
      const pq = new URLSearchParams(window.location.search);
      setViewState(viewFrom(pq.get("v")));
      const pt = validTemple(pq.get("t"));
      if (pt) setTemple(pt);
      trace.current?.("back", window.location.pathname + window.location.search, "popstate", readKey() ? "saved" : "none");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const templeRef = useRef<string | null>(null);
  templeRef.current = temple;
  const go = useCallback((v: View) => {
    setMsg(null);
    setViewState(v);
    // W3: the chosen temple stays in the address, so Back, reopen and a forwarded link keep it.
    const q = new URLSearchParams();
    if (templeRef.current) q.set("t", templeRef.current);
    if (v !== "home") q.set("v", v);
    const s = q.toString();
    window.history.pushState(null, "", window.location.pathname + (s ? `?${s}` : ""));
    trace.current?.("view", window.location.pathname + window.location.search, null, readKey() ? "saved" : "none");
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
    // a signed-in Pujari's own temple must be known before a default is chosen (reviewer, 9 Dec 2026)
    if (key && !me.isFetched) return;
    if (!temple) {
      const first = defaultTemple(
        (me.data?.admin ?? []).map((a) => a.id),
        (temples.data?.temples ?? []).map((t) => t.id),
        readTemplePick(),
      );
      if (first) setTemple(first);
    }
  }, [key, me.isFetched, me.data, temples.data, temple]);
  const data = useQuery({
    queryKey: ["sp-pub", temple],
    enabled: !!temple,
    queryFn: () => spacePublic(temple),
    refetchInterval: 60000,
  });

  const isAdmin = !!temple && !!me.data?.admin.some((a) => a.id === temple);
  const act = async (op: string, args: Record<string, unknown> = {}, t: string | null = temple) => {
    if (!key) {
      // W4: sign-in is asked for only here, when a step needs it; the person comes back to this screen after.
      setMsg("ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి");
      setShowSignIn(true);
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
    // O18: end the device key on the server too (a copied key must stop working); failure to reach the server
    // never keeps the person signed in on this phone.
    const k = key;
    keepKey(null);
    setKey(null);
    if (k) void serverSignOut(k).catch(() => {});
  };

  // AI for Sanatani (#593): voice bar, in-app sign-in and location sharing, shown on every screen.
  const [showLocation, setShowLocation] = useState(false);
  const tools = (
    <div className="space-y-3">
      <VoiceBar go={go} onSignIn={() => setShowSignIn(true)} onLocation={() => setShowLocation(true)} />
      {!key && showSignIn && (
        <SignInBox
          onBeforeWhatsApp={() => saveNext(window.localStorage, { v: view, t: temple })}
          onKey={(k) => { setKey(k); setShowSignIn(false); }}
        />
      )}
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
          events={upcomingSpecial(pub?.posts ?? [])}
          templeChosen={!!temple}
          onSignIn={key ? null : () => setShowSignIn(true)}
          ask={
            <AskTemple
              keyId={key}
              temple={pub?.temple ? { id: pub.temple.id, name: pub.temple.name } : null}
              onAskPujari={(q) => {
                setSupportText(`Temple Circles లో అడిగిన ప్రశ్న: ${q}`.slice(0, 300));
                go("support");
              }}
            />
          }
          banner={
            <>
              {banner}
              <CircleCard
                keyId={key}
                pujariTemple={me.data?.admin[0] ? { id: me.data.admin[0].id, name: me.data.admin[0].name } : null}
                go={go}
                pick={(id) => {
                  keepTemplePick(id);
                  setTemple(id);
                }}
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
                onChange={(e) => {
                  if (!e.target.value) return;
                  keepTemplePick(e.target.value);
                  setTemple(e.target.value);
                }}
                aria-label="ఆలయం"
              >
                {!temple && <option value="">గుడిని ఎంచుకోండి</option>}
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
              {doorOf(view) && <DoorView door={doorOf(view)!} go={go} />}
              {view === "temples" && <TemplesView pub={pub} go={go} keyId={key} temples={temples.data?.temples ?? []} act={act} />}
              {view === "kshetras" && (
                <TemplesView pub={pub} go={go} keyId={key} temples={temples.data?.temples ?? []} act={act} initial="national" />
              )}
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
              {view === "pujari" && key && (
                <Row icon="🔱" label="పూజారుల సమూహం" sub="పూజారులు, గుడి నిర్వాహకులు మాత్రమే" onClick={() => go("pgroup")} />
              )}
              {view === "tgroup" && <GroupsView kind="temple" keyId={key} onTemples={() => go("temples")} />}
              {view === "dgroups" && <GroupsView kind="devotee" keyId={key} />}
              {view === "ygroups" && <GroupsView kind="yatra" keyId={key} />}
              {view === "pgroup" && <GroupsView kind="pujari" keyId={key} />}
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

/** Home: the four big doors, two by two. The Pujari door opens Pujari Space; the others open their list. */
function Doors({ go }: { go: (v: View) => void }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2.5" role="group" aria-label="నాలుగు ద్వారాలు">
      {DOORS.map((d) => (
        <button
          key={d.id}
          type="button"
          data-testid={`door-${d.id}`}
          onClick={() => go(d.id)}
          style={{ background: TONE[d.tone], boxShadow: `${GOLD_LINE}, 0 0 0 3px #d9b052` }}
          className="flex min-h-[150px] flex-col items-center justify-center gap-1 rounded-t-[48px] rounded-b-2xl px-2 pb-3 pt-4 text-center leading-tight text-[#fbeccb] focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#5a121c]"
        >
          <span aria-hidden className="text-4xl">
            {d.icon}
          </span>
          <span className="font-display text-2xl font-bold [overflow-wrap:anywhere]">{d.te}</span>
          {d.sub && <span className="text-[12px] opacity-90 [overflow-wrap:anywhere]">{d.sub}</span>}
        </button>
      ))}
    </div>
  );
}

/** Inside a door: one big row per screen or page. */
function DoorView({ door, go }: { door: Door; go: (v: View) => void }) {
  const row =
    "flex min-h-16 w-full items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] px-4 py-3 text-left";
  return (
    <ul className="space-y-2" data-testid={`door-list-${door.id}`}>
      {door.items.map((i) => {
        const body = (
          <>
            <span aria-hidden className="text-3xl leading-none">
              {i.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold">{i.te}</span>
              {i.sub && <span className="block text-sm opacity-80">{i.sub}</span>}
            </span>
            <span aria-hidden className="text-xl opacity-60">
              ›
            </span>
          </>
        );
        return (
          <li key={i.te}>
            {i.href ? (
              <a href={i.href} className={row}>
                {body}
              </a>
            ) : (
              <button type="button" className={row} onClick={() => go(i.view!)}>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SpecialEvents({ events, go, templeChosen }: { events: Post[]; go: (v: View) => void; templeChosen: boolean }) {
  const box = eventsBox(templeChosen ? "chosen" : null, events.length);
  return (
    <section data-testid="home-special" className="mt-3 rounded-2xl border border-[#d9b052] bg-[#fbf3de] p-3 text-[#4a1a12]">
      <h2 className="font-display text-xl font-bold">🪔 ప్రత్యేక, పవిత్ర ఘట్టాలు</h2>
      {box === "choose" ? (
        <button type="button" data-testid="home-choose-temple" onClick={() => go("temples")} className="mt-2 min-h-12 w-full rounded-xl bg-[#7a1f2b] px-3 py-2 text-lg font-bold text-white">
          గుడిని ఎంచుకోండి
        </button>
      ) : box === "none" ? (
        <p className="mt-1 text-sm text-[#6b4a2a]">ఇంకా ప్రకటించిన ప్రత్యేక కార్యక్రమాలు లేవు.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {events.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => go("special")} className="min-h-11 w-full rounded-xl bg-white/70 px-3 py-2 text-left">
                <span className="block font-semibold">{e.title}</span>
                <span className="block text-sm text-[#6b4a2a]">
                  {e.starts_at ? new Date(e.starts_at).toLocaleString("te-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : ""}
                  {e.place ? ` · ${e.place}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {box !== "choose" && (
        <button type="button" onClick={() => go("special")} className="mt-2 min-h-11 text-sm font-semibold underline">
          అన్నీ చూడండి ›
        </button>
      )}
    </section>
  );
}

function Home({
  go,
  signedIn,
  isAdmin,
  name,
  liveCount,
  events,
  templeChosen,
  onSignIn,
  ask,
  banner,
  onSignOut,
}: {
  go: (v: View) => void;
  signedIn: boolean;
  isAdmin: boolean;
  name: string | null;
  liveCount: number;
  /** Upcoming special and sacred events of the chosen temple (W4: second on Home, right after the doors). */
  events: Post[];
  /** D2: false until a temple is chosen; the events box then asks to choose one. */
  templeChosen: boolean;
  /** Shown only while signed out: opens the WhatsApp sign-in box (never opens WhatsApp by itself). */
  onSignIn: (() => void) | null;
  /** Ask the temple, right under the doors. */
  ask: ReactNode;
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
      {/* Scene: the gold arch with the name, then the four doors. The priest sits on the floor below, never over a button. */}
      <div
        className="rounded-3xl px-2 pb-3 pt-3"
        style={{
          backgroundImage:
            "radial-gradient(circle at 0% 45%, rgba(150,170,90,.35), transparent 30%), radial-gradient(circle at 100% 30%, rgba(150,170,90,.3), transparent 30%), linear-gradient(180deg,#fbf3e0 0%,#f7e9c9 100%)",
        }}
      >
        <div className="mx-auto w-full max-w-[460px]">
          <div className="rounded-t-[56px] p-1.5" style={{ background: GOLD }}>
            <div
              className="rounded-t-[50px] px-4 pb-2 pt-2 text-center text-[#fbeccb] shadow-[inset_0_0_0_1px_rgba(255,236,170,.4)]"
              style={{ background: TONE.maroon }}
            >
              <div aria-hidden className="text-xl leading-none">
                ॐ
              </div>
              <h1 className="font-display text-[40px] font-bold leading-tight sm:text-6xl" lang="en">
                {BRAND.en}
              </h1>
            </div>
          </div>
          <Doors go={go} />
        </div>
      </div>
      <SpecialEvents events={events} go={go} templeChosen={templeChosen} />
      {onSignIn && (
        <button
          type="button"
          data-testid="home-sign-in"
          onClick={onSignIn}
          className="mt-3 min-h-11 w-full rounded-xl border-2 border-[#8a5a1c] bg-[#fbf3de] px-3 text-sm font-semibold text-[#4a1a12]"
        >
          🔑 సైన్ ఇన్ (ప్రార్థన, ఆశీర్వాదం, మీ గుడి కోసం)
        </button>
      )}
      <div className="mt-3">{ask}</div>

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
              🪔 ఈ రోజు సేవలు, దర్శనం చూడటానికి “మన గుడి” నొక్కండి
            </p>
          )}
          {/* Pujari at the centre (8 Dec 2026): the Pujari opens his control; a devotee opens his temple's page.
              The WhatsApp sign-in sits once, in the sign-in box below (bug B2). */}
          <button
            onClick={() => go(isAdmin ? "pujari" : "temples")}
            className="min-h-12 w-full rounded-xl border-2 border-[#8a5a1c] bg-[#fbf3de] px-3 text-left font-semibold text-[#4a1a12]"
          >
            {isAdmin ? "🔱 పూజారి గారూ — మీ పూజారి స్పేస్" : "🛕 నా గుడి — పూజారి ప్రకటనలు, కార్యక్రమాలు, ఫొటోలు"}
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
