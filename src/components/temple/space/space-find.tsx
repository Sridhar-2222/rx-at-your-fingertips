// పుణ్యక్షేత్రాలు search (owner, 2 Jan 2027, over the 16 Dec and 1 Jan screens): the plain search comes first, with its own button
// and the choice where to look (my district, my state, all India); 🔊 and the AI are small and come after it. The search looks
// in every temple of our lists (lib/temple-search.ts). The AI answer is unchanged: 5 parts with 🔊, sources, Google Maps route,
// a second AI as the alternative.
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { kbRead, webSearchUrl, type KbPlace } from "@/lib/temple-kb";
import {
  FIND_SECTIONS,
  directionsUrl,
  findErr,
  findQueryOk,
  placeMapUrl,
  type FindAnswer,
} from "@/lib/temple-find";
import { loadDistrict, type BankState } from "@/lib/temple-bank";
import {
  findAll,
  findMain,
  keepPlace,
  loadFindFile,
  loadFindMeta,
  nameWords,
  readPlace,
  type Place,
  type Scope,
} from "@/lib/temple-search";
import type { View } from "@/lib/sanatana";
import { BankLine, TempleRow, Wait, num, openBank, useStates, useTemples } from "./space-bank";
import { ListenButton, SearchBox } from "./space-tools";
import { Empty, FIELD, GO, Row, SOFT } from "./space-ui";

type State = { busy: boolean; error: string | null; answer: FindAnswer | null };

async function find(q: string, alt: boolean): Promise<FindAnswer> {
  const r = await fetch("/api/temple-find", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ q, alt }),
  });
  const j = (await r.json().catch(() => ({ ok: false, error: "provider_error" }))) as {
    ok: boolean;
    error?: string;
    answer?: FindAnswer;
  };
  if (!j.ok || !j.answer) throw new Error(j.error ?? "provider_error");
  return j.answer;
}

type Where = "d" | "s" | "i";
const WHERE: { id: Where; te: string }[] = [
  { id: "d", te: "నా జిల్లా" },
  { id: "s", te: "నా రాష్ట్రం" },
  { id: "i", te: "భారతదేశం" },
];
const STEP = 12;
const teOf = (x?: { te: string; en: string } | undefined) => x?.te || x?.en || "";

export function TempleFind({ speech, go }: { speech: string; go: (v: View) => void }) {
  // The words and the choice stay in the address, so Back from a temple page returns to the same results.
  const [q, setQ] = useState("");
  const [where, setWhere] = useState<Where>("i");
  const [place, setPlace] = useState<Place | null>(null);
  const [edit, setEdit] = useState(false);
  const results = useRef<HTMLDivElement>(null);
  const states = useStates();
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    setQ(u.get("q") ?? "");
    const p = readPlace();
    setPlace(p);
    const w = u.get("in");
    if (p && (w === "d" || w === "s")) setWhere(w);
  }, []);
  const keep = (words: string, w: Where) => {
    const u = new URLSearchParams(window.location.search);
    if (words.trim()) u.set("q", words);
    else u.delete("q");
    if (w === "i") u.delete("in");
    else u.set("in", w);
    window.history.replaceState(null, "", `${window.location.pathname}?${u.toString()}`);
  };
  const type = (words: string) => {
    setQ(words);
    keep(words, where);
  };
  const choose = (w: Where) => {
    setWhere(w);
    keep(q, w);
    setEdit(w !== "i" && !place);
  };
  const search = () => {
    (document.activeElement as HTMLElement | null)?.blur(); // closes the phone's keyboard
    results.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };
  const s = states.data?.find((x) => x.sl === place?.st);
  const d = s?.d.find((x) => x.sl === place?.d);
  const sub = { d: teOf(d), s: teOf(s), i: states.data ? `${states.data.length} రాష్ట్రాలు` : "" };
  const words = useDeferredValue(q.trim());
  const scope: Scope = where === "i" || !place ? {} : where === "s" ? { st: place.st } : place;

  return (
    <div className="space-y-3" data-testid="temple-find">
      <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-3">
        <SearchBox value={q} onChange={type} onEnter={search} placeholder="గుడి పేరు లేదా ఊరు" />
        <div>
          <p className="mb-1 text-sm font-semibold">ఎక్కడ వెతకాలి?</p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="ఎక్కడ వెతకాలి?">
            {WHERE.map((w) => (
              <button
                key={w.id}
                type="button"
                aria-pressed={where === w.id}
                className={`min-h-12 rounded-xl border px-1 py-2 text-center leading-tight ${where === w.id ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)]" : "border-[var(--line)]"}`}
                onClick={() => choose(w.id)}
              >
                <span className="block font-semibold">{w.te}</span>
                {sub[w.id] && <span className="block text-xs opacity-80">{sub[w.id]}</span>}
              </button>
            ))}
          </div>
        </div>
        {place && where !== "i" && !edit && (
          <button type="button" className="min-h-9 text-sm underline" onClick={() => setEdit(true)}>
            జిల్లా మార్చండి
          </button>
        )}
        {edit && where !== "i" && states.data && (
          <PlacePick
            states={states.data}
            place={place}
            onPick={(p) => {
              setPlace(p);
              keepPlace(p);
              setEdit(false);
            }}
          />
        )}
        <button type="button" className={`${GO} w-full text-lg`} onClick={search}>
          🔎 వెతకండి
        </button>
      </div>
      <div ref={results} className="scroll-mt-20 space-y-2">
        {words.length >= 2 ? (
          <Results key={`${words}|${scope.st}|${scope.d}`} q={words} scope={scope} go={go} />
        ) : (
          place &&
          where !== "i" &&
          s && (
            <Row
              icon="📍"
              label={`${where === "d" ? teOf(d) : teOf(s)} ఆలయాలు`}
              sub={`${num(where === "d" ? (d?.n ?? 0) : s.n)} ఆలయాలు`}
              onClick={() =>
                openBank(go, where === "d" ? { st: place.st, d: place.d } : { st: place.st })
              }
            />
          )
        )}
      </div>
      <AskAi q={words} speech={speech} />
    </div>
  );
}

/** My district: picked once, kept on this phone. */
function PlacePick({
  states,
  place,
  onPick,
}: {
  states: BankState[];
  place: Place | null;
  onPick: (p: Place) => void;
}) {
  const [st, setSt] = useState(place?.st ?? "");
  const s = states.find((x) => x.sl === st);
  return (
    <div className="grid grid-cols-2 gap-2">
      <select
        className={FIELD}
        aria-label="రాష్ట్రం"
        value={st}
        onChange={(e) => setSt(e.target.value)}
      >
        <option value="">రాష్ట్రం</option>
        {states.map((x) => (
          <option key={x.sl} value={x.sl}>
            {teOf(x)}
          </option>
        ))}
      </select>
      <select
        className={FIELD}
        aria-label="జిల్లా"
        disabled={!s}
        value={s && s.sl === place?.st ? place.d : ""}
        onChange={(e) => e.target.value && onPick({ st, d: e.target.value })}
      >
        <option value="">జిల్లా</option>
        {s?.d.map((x) => (
          <option key={x.sl} value={x.sl}>
            {teOf(x)}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Main temples first, then every other temple with these words, and how many each state (or district) has. */
function Results({ q, scope, go }: { q: string; scope: Scope; go: (v: View) => void }) {
  const qc = useQueryClient();
  const [only, setOnly] = useState<Scope>({});
  const [max, setMax] = useState(STEP);
  const temples = useTemples();
  const states = useStates();
  const ok = nameWords(q).length > 0;
  const all = useQuery({
    queryKey: ["bank-find", q, scope.st, scope.d],
    enabled: ok && !!states.data,
    queryFn: async () =>
      findAll(
        q,
        scope,
        await qc.fetchQuery({
          queryKey: ["bank-find-meta"],
          queryFn: loadFindMeta,
          staleTime: Infinity,
        }),
        states.data!,
        (k) =>
          qc.fetchQuery({
            queryKey: ["bank-find-file", k],
            queryFn: () => loadFindFile(k),
            staleTime: Infinity,
          }),
      ),
    staleTime: Infinity,
  });
  const own = useQuery({
    queryKey: ["bank-district", scope.st, scope.d],
    enabled: !!scope.d,
    queryFn: () => loadDistrict(scope.st!, scope.d!),
    staleTime: Infinity,
  });
  const inside = (h: { st: string; d: string }) =>
    (!only.st || h.st === only.st) && (!only.d || h.d === only.d);
  const hits = (all.data?.hits ?? []).filter(inside);
  const show = hits.slice(0, max);
  const need = [...new Set(show.map((h) => `${h.st}/${h.d}`))].map(
    (x) => x.split("/") as [string, string],
  );
  const lists = useQueries({
    queries: need.map(([st, d]) => ({
      queryKey: ["bank-district", st, d],
      queryFn: () => loadDistrict(st, d),
      staleTime: Infinity,
    })),
  });
  if (!ok) return <Empty t="గుడి పేరు లేదా ఊరు పేరు కూడా రాయండి" />;
  if (!temples.data || !states.data || !all.data || (scope.d && !own.data))
    return <Wait q={[temples, states, all, own].find((x) => x.isError) ?? all} />;
  const main = findMain(
    temples.data,
    q,
    scope,
    new Set(own.data?.flatMap((r) => r[6] ?? [])),
  ).filter((t) => !only.st || (t.sl === only.st && !only.d));
  const total = main.length + hits.length;
  const stateOf = (sl: string) => states.data.find((x) => x.sl === sl);
  const districtOf = (st: string, d: string) => stateOf(st)?.d.find((x) => x.sl === d);
  const byDistrict = !!(scope.st ?? only.st);
  const count = new Map<string, number>();
  for (const b of all.data.by)
    if (!byDistrict || b.st === (scope.st ?? only.st))
      count.set(byDistrict ? b.d : b.st, (count.get(byDistrict ? b.d : b.st) ?? 0) + b.n);
  const chips = [...count].sort((a, b) => b[1] - a[1]);
  const pick = (to: Scope) => {
    setOnly(to);
    setMax(STEP);
  };
  const chip = "min-h-10 shrink-0 rounded-full border border-[var(--line)] px-3 text-sm";
  return (
    <div className="space-y-2" data-testid="find-results">
      <p className="font-semibold" role="status">
        “{q}” · {num(total)} ఆలయాలు
      </p>
      {!scope.d && (chips.length > 1 || only.st) && (
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label={byDistrict ? "జిల్లా వారీగా" : "రాష్ట్రం వారీగా"}
        >
          {only.st && (
            <button
              type="button"
              className={`${chip} bg-[var(--accent)] text-[var(--accent-text)]`}
              onClick={() => pick(only.d ? { st: only.st } : {})}
            >
              ✕ {only.d ? teOf(districtOf(only.st, only.d)) : teOf(stateOf(only.st))}
            </button>
          )}
          {!only.d &&
            chips.map(([sl, n]) => (
              <button
                key={sl}
                type="button"
                className={`${chip} bg-[var(--card)]`}
                onClick={() => pick(byDistrict ? { st: scope.st ?? only.st, d: sl } : { st: sl })}
              >
                {teOf(byDistrict ? districtOf((scope.st ?? only.st)!, sl) : stateOf(sl))} ({num(n)})
              </button>
            ))}
        </div>
      )}
      {total === 0 && <Empty t="ఈ పేరుతో గుడి దొరకలేదు" />}
      {main.length > 0 && <h3 className="pt-1 font-bold">ముఖ్య క్షేత్రాలు</h3>}
      {main.slice(0, max).map((t) => (
        <TempleRow key={t.id} t={t} onClick={() => openBank(go, { tb: t.id })} />
      ))}
      {main.length > 0 && hits.length > 0 && <h3 className="pt-1 font-bold">మిగతా ఆలయాలు</h3>}
      {show.map((h) => {
        const list = lists[need.findIndex(([st, d]) => st === h.st && d === h.d)];
        const r = list?.data?.[h.row];
        const d = districtOf(h.st, h.d);
        const st = stateOf(h.st);
        return r ? (
          <BankLine
            key={`${h.st}/${h.d}/${h.row}`}
            r={r}
            district={d?.en ?? ""}
            state={st?.en ?? ""}
            place={`${teOf(d)}, ${teOf(st)}`}
            onOpen={(tb) => openBank(go, { tb })}
          />
        ) : null;
      })}
      {lists.some((l) => !l.data) && (
        <Wait q={lists.find((l) => l.isError) ?? lists.find((l) => !l.data)!} />
      )}
      {Math.max(main.length, hits.length) > max && (
        <button type="button" className={`${SOFT} w-full`} onClick={() => setMax(max + STEP)}>
          మరిన్ని
        </button>
      )}
    </div>
  );
}

/** Second to the search: 🔊 what is here, and the AI for a temple that our lists do not have. */
function AskAi({ q, speech }: { q: string; speech: string }) {
  const [asked, setAsked] = useState("");
  const [st, setSt] = useState<State>({ busy: false, error: null, answer: null });
  const ours = useQuery({
    queryKey: ["kb-search", false, asked],
    enabled: asked.length >= 2,
    queryFn: () => kbRead<KbPlace[]>("search", { q: asked }),
  });
  const run = async (text: string, alt = false) => {
    const t = text.trim();
    setAsked(t);
    if (!findQueryOk(t)) {
      setSt({ busy: false, error: findErr("bad_input"), answer: null });
      return;
    }
    setSt({ busy: true, error: null, answer: alt ? st.answer : null });
    try {
      setSt({ busy: false, error: null, answer: await find(t, alt) });
    } catch (e) {
      setSt({ busy: false, error: findErr(e instanceof Error ? e.message : ""), answer: null });
    }
  };
  useEffect(() => setSt((x) => (x.busy ? x : { busy: false, error: null, answer: null })), [q]);

  const a = st.answer;
  const small =
    "min-h-11 rounded-full border border-[var(--line)] px-4 text-sm disabled:opacity-50";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-center gap-2">
        {!q && <ListenButton text={speech} className={small} />}
        {q && (
          <button type="button" className={small} disabled={st.busy} onClick={() => void run(q)}>
            {st.busy ? "⏳ AI వెతుకుతోంది…" : "AI తో అడగండి"}
          </button>
        )}
      </div>
      {st.error && (
        <div className="space-y-2 text-center text-sm">
          <p role="alert">{st.error}</p>
          {asked && (
            <a className={SOFT} href={webSearchUrl(asked)} target="_blank" rel="noreferrer">
              Google లో చూడండి
            </a>
          )}
        </div>
      )}
      {asked && a && ours.data?.[0] && (
        <p className="text-sm">
          ✅ మా జాబితాలో కూడా ఉంది: <b>{ours.data[0]!.name_te}</b> — "క్షేత్ర సముదాయాలు" లో వెతకండి.
        </p>
      )}
      {a && (
        <div className="space-y-3">
          <h4 className="text-lg font-bold">{a.name}</h4>
          <div className="grid grid-cols-2 gap-2">
            <a className={GO} href={directionsUrl(a.mapQuery)} target="_blank" rel="noreferrer">
              🧭 Google Maps దారి
            </a>
            <a className={SOFT} href={placeMapUrl(a.mapQuery)} target="_blank" rel="noreferrer">
              🗺 మ్యాప్‌లో చూడండి
            </a>
          </div>
          {a.sections.map((s) => (
            <div key={s.key} className="rounded-xl border border-[var(--line)] p-3">
              <div className="flex items-center justify-between gap-2">
                <b>
                  {s.icon} {s.te}
                </b>
                <ListenButton text={`${s.te}. ${s.text}`} />
              </div>
              <p className="mt-1 whitespace-pre-line leading-relaxed">{s.text}</p>
            </div>
          ))}
          <ListenButton
            text={[a.name, ...a.sections.map((s) => `${s.te}. ${s.text}`)].join(". ")}
          />
          <p className="text-sm font-semibold">
            ⚠️ AI సమాధానం — వెళ్లే ముందు సరిచూసుకోండి. దారి కోసం ఎప్పుడూ Google Maps వాడండి.
          </p>
          {a.sources.length > 0 && (
            <div className="text-sm">
              <b>సమాచారం వచ్చిన చోట్లు:</b>
              <ul className="ml-4 list-disc">
                {a.sources.map((s) => (
                  <li key={s.url}>
                    <a className="underline" href={s.url} target="_blank" rel="noreferrer">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={SOFT}
              disabled={st.busy}
              onClick={() => void run(asked, true)}
            >
              🔁 రెండో AI తో అడగండి
            </button>
            <a className={SOFT} href={webSearchUrl(asked)} target="_blank" rel="noreferrer">
              🔎 Google లో చూడండి
            </a>
          </div>
          {a.model === "second" && <p className="text-sm">ఇది రెండో AI ఇచ్చిన సమాధానం.</p>}
        </div>
      )}
    </div>
  );
}
