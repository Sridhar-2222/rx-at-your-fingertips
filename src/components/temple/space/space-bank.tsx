// Temple data bank screens (owner approved the menu on 1 Jan 2027). పుణ్యక్షేత్రాలు: search, states → districts → temples and the
// temple page with one photo and tabs; సనాతన ధర్మం: daily pooja, festivals, history, children's stories, life lines. Data and
// rules: lib/temple-bank.ts. Every list is fetched only when its screen opens; the photo only when the temple page opens.
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  DAILY,
  DHARMA_ROWS,
  MARK_TE,
  bankAt,
  bankOfSite,
  bankSearch,
  findRows,
  findTemples,
  loadDharma,
  loadDistrict,
  loadFacts,
  loadStates,
  loadTemples,
  photoPage,
  photoSrc,
  rowMapUrl,
  stateCards,
  tabsOf,
  topicTe,
  type BankAt,
  type BankFact,
  type BankTab,
  type BankTemple,
} from "@/lib/temple-bank";
import type { View } from "@/lib/sanatana";
import { SearchBox } from "./space-tools";
import { Card, Empty, GO, Row, SOFT } from "./space-ui";

const STEP = 60;
const num = (n: number) => n.toLocaleString("en-IN");
const useTemples = () => useQuery({ queryKey: ["bank-temples"], queryFn: loadTemples, staleTime: Infinity });
const useFacts = () => useQuery({ queryKey: ["bank-facts"], queryFn: loadFacts, staleTime: Infinity });
const useStates = () => useQuery({ queryKey: ["bank-states"], queryFn: loadStates, staleTime: Infinity });

/** Loading line, or a try-again button when the phone had no signal. */
export function Wait({ q }: { q: { isError: boolean; refetch: () => unknown } }) {
  return q.isError ? (
    <button type="button" className={`${SOFT} w-full`} onClick={() => void q.refetch()}>
      తెరుచుకోలేదు. మళ్ళీ ప్రయత్నించండి
    </button>
  ) : (
    <p>తెరుస్తున్నాం…</p>
  );
}
export const Mark = ({ q }: { q?: "check" | "draft" | undefined }) =>
  q ? <span className="ml-2 rounded-full border border-[var(--line)] px-2 py-0.5 text-xs font-normal">{MARK_TE[q]}</span> : null;

/** Open the bank screen at a place from any other screen. */
export function openBank(go: (v: View) => void, to: Partial<BankAt>) {
  go("tbank");
  window.history.replaceState(null, "", window.location.pathname + bankSearch(window.location.search, to));
}

const TempleRow = ({ t, onClick }: { t: BankTemple; onClick: () => void }) => (
  <Row icon="🛕" label={t.te ?? t.n} sub={[t.p, t.st].filter(Boolean).join(" · ")} onClick={onClick} />
);

const HITS = 6;
/** Our own temples for the words in the one search box of పుణ్యక్షేత్రాలు (space-find.tsx): a tap opens the temple page. */
export function BankHits({ q, go }: { q: string; go: (v: View) => void }) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [q]);
  const on = q.trim().length >= 2;
  const temples = useQuery({ queryKey: ["bank-temples"], queryFn: loadTemples, staleTime: Infinity, enabled: on });
  if (!on) return null;
  if (!temples.data) return <Wait q={temples} />;
  const hits = findTemples(temples.data, q);
  if (!hits.length) return <Empty t="ఈ పేరు ముఖ్య క్షేత్రాల్లో లేదు. రాష్ట్రం, జిల్లా ద్వారా చూడండి, లేదా AI తో వెతకండి" />;
  return (
    <div className="space-y-2" data-testid="bank-hits">
      {hits.slice(0, all ? hits.length : HITS).map((t) => (
        <TempleRow key={t.id} t={t} onClick={() => openBank(go, { tb: t.id })} />
      ))}
      {!all && hits.length > HITS && (
        <button type="button" className={`${SOFT} w-full`} onClick={() => setAll(true)}>
          మరిన్ని ({num(hits.length - HITS)})
        </button>
      )}
    </div>
  );
}

/** First row of పుణ్యక్షేత్రాలు: the states. Everything already on that page stays below. */
export const BankDoor = ({ go }: { go: (v: View) => void }) => (
  <Row icon="🗺" label="రాష్ట్రాల వారీగా ఆలయాలు" sub="రాష్ట్రం › జిల్లా › గుడి" onClick={() => go("tbank")} />
);

/** Rows under సనాతన ధర్మం, beside the nine subjects. */
export const DharmaRows = ({ go }: { go: (v: View) => void }) => (
  <section className="mb-2 space-y-2" data-testid="bank-dharma">
    {DHARMA_ROWS.map((r) => (
      <Row key={r.view} icon={r.icon} label={r.te} onClick={() => go(r.view)} />
    ))}
  </section>
);

export function BankView() {
  const [at, setAt] = useState<BankAt>(() =>
    bankAt(typeof window === "undefined" ? "" : window.location.search),
  );
  useEffect(() => {
    const read = () => setAt(bankAt(window.location.search));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const open = (to: Partial<BankAt>) => {
    window.history.pushState(null, "", window.location.pathname + bankSearch(window.location.search, to));
    setAt(bankAt(window.location.search));
    window.scrollTo({ top: 0 });
  };
  if (at.tb) return <TemplePage id={at.tb} tab={at.tab} />;
  if (at.st && at.d) return <DistrictPage key={`${at.st}/${at.d}`} state={at.st} district={at.d} open={open} />;
  if (at.st) return <StatePage state={at.st} open={open} />;
  return <StatesPage open={open} />;
}

type Open = (to: Partial<BankAt>) => void;
function StatesPage({ open }: { open: Open }) {
  const temples = useTemples();
  const states = useStates();
  if (!temples.data || !states.data) return <Wait q={temples.isError ? temples : states} />;
  return (
    <div className="space-y-2">
      {stateCards(states.data, temples.data).map((s) => (
        <Row key={s.sl} icon="📍" label={s.te} sub={`${num(s.n || s.main)} ఆలయాలు`} onClick={() => open({ st: s.sl })} />
      ))}
    </div>
  );
}

function StatePage({ state, open }: { state: string; open: Open }) {
  const temples = useTemples();
  const states = useStates();
  if (!temples.data || !states.data) return <Wait q={temples.isError ? temples : states} />;
  const big = states.data.find((s) => s.sl === state);
  const main = temples.data.filter((t) => t.sl === state);
  if (!big && !main.length) return <Empty t="ఈ రాష్ట్రం ఇంకా లేదు" />;
  return (
    <div className="space-y-2">
      <h2 className="text-xl font-bold">{big?.te || main[0]?.st || big?.en}</h2>
      {main.length > 0 && <h3 className="pt-2 text-lg font-bold">ముఖ్య క్షేత్రాలు</h3>}
      {main.map((t) => (
        <TempleRow key={t.id} t={t} onClick={() => open({ tb: t.id })} />
      ))}
      {big && (
        <>
          <h3 className="pt-4 text-lg font-bold">జిల్లాలు · {num(big.n)} ఆలయాలు</h3>
          {big.d.map((d) => (
            <Row key={d.sl} icon="📍" label={d.te || d.en} sub={`${num(d.n)} ఆలయాలు`} onClick={() => open({ st: state, d: d.sl })} />
          ))}
        </>
      )}
    </div>
  );
}

function DistrictPage({ state, district, open }: { state: string; district: string; open: Open }) {
  const states = useStates();
  const rows = useQuery({
    queryKey: ["bank-district", state, district],
    queryFn: () => loadDistrict(state, district),
    staleTime: Infinity,
  });
  const [q, setQ] = useState("");
  const [max, setMax] = useState(STEP);
  if (!rows.data || !states.data) return <Wait q={rows.isError ? rows : states} />;
  const s = states.data.find((x) => x.sl === state);
  const d = s?.d.find((x) => x.sl === district);
  const list = findRows(rows.data, q);
  return (
    <div className="space-y-2">
      <h2 className="text-xl font-bold">
        {d?.te || d?.en || district} <span className="text-base font-normal">· {num(rows.data.length)} ఆలయాలు</span>
      </h2>
      <SearchBox value={q} onChange={(v) => { setQ(v); setMax(STEP); }} placeholder="ఈ జిల్లాలో గుడి లేదా ఊరు" />
      <p className="text-sm opacity-80">✓ = సరిచూసింది. మిగతా పేర్లు ఇంకా సరిచూడాలి.</p>
      {list.length === 0 && <Empty t="ఈ పేరుతో గుడి దొరకలేదు" />}
      {list.slice(0, max).map((r, i) => {
        const label = `${r[0] || r[1]}${r[5] ? " ✓" : ""}`;
        const sub = [r[2], r[3], r[4]].filter(Boolean).join(" · ");
        return r[6] ? (
          <Row key={i} icon="🛕" label={label} sub={sub} onClick={() => open({ tb: r[6]! })} />
        ) : (
          <div key={i} className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] px-3 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold leading-snug">{label}</span>
              {r[0] && r[1] && <span className="block text-sm opacity-75">{r[1]}</span>}
              <span className="block text-sm opacity-75">{sub}</span>
            </span>
            <a className={SOFT} href={rowMapUrl(r, d?.en ?? "", s?.en ?? "")} target="_blank" rel="noreferrer" aria-label={`మ్యాప్: ${r[0] || r[1]}`}>
              🗺
            </a>
          </div>
        );
      })}
      {list.length > max && (
        <button type="button" className={`${SOFT} w-full`} onClick={() => setMax(max + STEP)}>
          మరిన్ని ({num(list.length - max)})
        </button>
      )}
    </div>
  );
}

const NoPhoto = () => (
  <div className="grid h-28 place-items-center rounded-2xl border border-dashed border-[var(--line)] text-sm opacity-70">
    ఫోటో ఇంకా లేదు
  </div>
);
/** One photo with its credit, or a quiet space until the temple has one. */
export function BankPhotoBox({ t }: { t: BankTemple }) {
  const [bad, setBad] = useState(false);
  if (!t.ph || bad) return <NoPhoto />;
  return (
    <figure>
      <img
        src={photoSrc(t.ph)}
        alt={t.te ?? t.n}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBad(true)}
        className="max-h-96 min-h-40 w-full rounded-2xl bg-[var(--line)] object-cover"
      />
      <figcaption className="mt-1 text-right text-xs opacity-70">
        <a href={photoPage(t.ph)} target="_blank" rel="noreferrer">
          ఫోటో: {t.ph.by} · {t.ph.lic}
        </a>
      </figcaption>
    </figure>
  );
}

const Fact = ({ f, title }: { f: Omit<BankFact, "b">; title?: string | undefined }) => (
  <Card>
    <h3 className="font-bold">
      {title ?? topicTe(f.t)}
      <Mark q={f.q} />
    </h3>
    <p className="mt-1 leading-relaxed">{f.x}</p>
    {f.u && (
      <a className="mt-1 inline-block text-xs underline opacity-75" href={f.u} target="_blank" rel="noreferrer">
        మూలం
      </a>
    )}
  </Card>
);

/** Tabs with facts; only the tabs that have something. Used on our own temple page and on the site's place page. */
export function BankFacts({ t, start }: { t: BankTemple; start?: BankTab | null }) {
  const facts = useFacts();
  const [tab, setTab] = useState<BankTab | null>(start ?? null);
  if (!facts.data) return <Wait q={facts} />;
  const mine = facts.data[t.id] ?? [];
  const tabs = tabsOf(t, mine);
  const on = tabs.some((x) => x.id === tab) ? tab : tabs[0]?.id;
  return (
    <div className="space-y-2">
      {tabs.length > 0 && (
        <div className="flex flex-wrap gap-2" role="tablist">
          {tabs.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === on} className={`${x.id === on ? GO : SOFT} !px-3 !py-2`} onClick={() => setTab(x.id)}>
              {x.te}
            </button>
          ))}
        </div>
      )}
      {on === "travel" && t.t && <Fact title="సమయాలు" f={{ t: "timings", x: t.t, ...(t.tq ? { q: "check" as const } : {}) }} />}
      {on === "know" && t.k && <Fact title="ప్రత్యేకత" f={{ t: "known for", x: t.k }} />}
      {mine.filter((f) => f.b === on).map((f, i) => (
        <Fact key={i} f={f} />
      ))}
    </div>
  );
}

function TemplePage({ id, tab }: { id: string; tab: BankTab | null }) {
  const temples = useTemples();
  if (!temples.data) return <Wait q={temples} />;
  const t = temples.data.find((x) => x.id === id);
  if (!t) return <Empty t="ఈ గుడి దొరకలేదు" />;
  return (
    <div className="space-y-3">
      <BankPhotoBox key={t.id} t={t} />
      <div>
        <h2 className="text-2xl font-bold leading-snug">{t.te ?? t.n}</h2>
        {t.te && <p className="text-sm opacity-75">{t.n}</p>}
        <p className="text-sm">{[t.p, t.st].filter(Boolean).join(" · ")}</p>
      </div>
      <BankFacts key={`${t.id}-${tab}`} t={t} start={tab} />
      {t.m && (
        <a className={`${GO} w-full`} href={t.m} target="_blank" rel="noreferrer">
          🗺 మ్యాప్ / దారి
        </a>
      )}
    </div>
  );
}

/** For a place already on the site: its photo (or the quiet space) on top, and the facts when it is one of our temples. */
export function SiteBank({ siteId, part }: { siteId: string; part: "photo" | "facts" }) {
  const temples = useTemples();
  if (!temples.data) return null;
  const t = bankOfSite(temples.data, siteId);
  if (!t) return part === "photo" ? <NoPhoto /> : null;
  return part === "photo" ? <BankPhotoBox key={t.id} t={t} /> : <BankFacts key={t.id} t={t} />;
}

// ---------- సనాతన ధర్మం ----------
export const DailyPooja = () => (
  <div className="space-y-2">
    {DAILY.map((p) => (
      <Card key={p.when}>
        <h2 className="font-bold">{p.when}</h2>
        <p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{p.sloka}</p>
        <p className="mt-2 text-sm opacity-80">{p.mean}</p>
      </Card>
    ))}
  </div>
);

export function Festivals() {
  const d = useQuery({ queryKey: ["bank-dharma"], queryFn: loadDharma, staleTime: Infinity });
  if (!d.data) return <Wait q={d} />;
  return (
    <div className="space-y-2">
      <p className="text-sm opacity-80">మీ ఊరి పంచాంగం ప్రకారం ఒక రోజు తేడా ఉండవచ్చు.</p>
      {d.data.fest.map((f) => (
        <Card key={f.n}>
          <p className="text-sm font-semibold">{f.d}</p>
          <h2 className="text-lg font-bold">
            {f.te}
            <Mark q={f.q} />
          </h2>
          <p className="text-sm opacity-75">{f.n}</p>
          {f.w.length > 0 && <p className="mt-1 text-sm">{f.w.join(", ")}</p>}
        </Card>
      ))}
    </div>
  );
}

export function LifeLines() {
  const d = useQuery({ queryKey: ["bank-dharma"], queryFn: loadDharma, staleTime: Infinity });
  if (!d.data) return <Wait q={d} />;
  return (
    <div className="space-y-2">
      {d.data.life.map((f, i) => (
        <Fact key={i} f={f} />
      ))}
    </div>
  );
}

/** ఆలయ చరిత్ర: temples that have history; a tap opens the temple page on that tab. పిల్లల కథలు: the stories themselves. */
export function Stories({ tab, go }: { tab: "hist" | "kids"; go: (v: View) => void }) {
  const temples = useTemples();
  const facts = useFacts();
  if (!temples.data || !facts.data) return <Wait q={temples.isError ? temples : facts} />;
  const all = facts.data;
  const list = temples.data.filter((t) => all[t.id]?.some((f) => f.b === tab));
  return (
    <div className="space-y-2">
      {list.map((t) =>
        tab === "hist" ? (
          <TempleRow key={t.id} t={t} onClick={() => openBank(go, { tb: t.id, tab })} />
        ) : (
          all[t.id]!.filter((f) => f.b === tab).map((f, i) => <Fact key={`${t.id}-${i}`} title={t.te ?? t.n} f={f} />)
        ),
      )}
    </div>
  );
}
