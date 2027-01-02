// దేవతలు · మహర్షులు · గురువులు (owner, 2 Jan 2027), inside సనాతన ధర్మం: search, 14 groups, the names of a group and one small
// page for a name. Data and rules: lib/temple-gods.ts.
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  SOURCE_TE,
  findGods,
  godAt,
  godSearch,
  groupOfGod,
  loadGodFacts,
  loadGods,
  type GodAt,
  type GodGroup,
  type GodRow,
} from "@/lib/temple-gods";
import { Mark, Wait } from "./space-bank";
import { SearchBox } from "./space-tools";
import { Card, Empty, Row, SOFT } from "./space-ui";

const STEP = 60;
type Open = (to: Partial<GodAt>) => void;

export function GodsView() {
  const [at, setAt] = useState<GodAt>(() => godAt(typeof window === "undefined" ? "" : window.location.search));
  const [q, setQ] = useState("");
  useEffect(() => {
    const read = () => setAt(godAt(window.location.search));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const gods = useQuery({ queryKey: ["gods"], queryFn: loadGods, staleTime: Infinity });
  const open: Open = (to) => {
    window.history.pushState(null, "", window.location.pathname + godSearch(window.location.search, to));
    setAt(godAt(window.location.search));
    window.scrollTo({ top: 0 });
  };
  if (!gods.data) return <Wait q={gods} />;
  if (at.n) return <GodPage key={at.n} groups={gods.data} id={at.n} />;
  const group = gods.data.find((g) => g.sl === at.g);
  if (group)
    return (
      <div className="space-y-2">
        <h2 className="text-xl font-bold">{group.te}</h2>
        <Names key={group.sl} list={group.l} open={open} />
      </div>
    );
  const on = q.trim().length >= 2;
  const hits = on ? findGods(gods.data, q) : [];
  return (
    <div className="space-y-2">
      <SearchBox value={q} onChange={setQ} placeholder="పేరు (ఉదా: అగస్త్యుడు)" />
      {!on && <p className="text-sm opacity-80">తెలుగు పేర్లు ఇంకా సరిచూడాలి.</p>}
      {on && hits.length === 0 && <Empty t="ఈ పేరు మా జాబితాలో లేదు" />}
      {on && <Names key={q} list={hits} open={open} />}
      {!on &&
        gods.data.map((g) => <Row key={g.sl} icon={g.ic} label={g.te} sub={`${g.l.length} పేర్లు`} onClick={() => open({ g: g.sl })} />)}
    </div>
  );
}

function Names({ list, open }: { list: GodRow[]; open: Open }) {
  const [max, setMax] = useState(STEP);
  return (
    <div className="space-y-2" data-testid="god-names">
      {list.slice(0, max).map((r) => (
        <Row key={r[0]} icon="🙏" label={r[1]} sub={r[2] + (r[4] ? " · సరిచూడాలి" : "")} onClick={() => open({ n: r[0] })} />
      ))}
      {list.length > max && (
        <button type="button" className={`${SOFT} w-full`} onClick={() => setMax(max + STEP)}>
          మరిన్ని ({list.length - max})
        </button>
      )}
    </div>
  );
}

const Part = ({ h, x }: { h: string; x?: string | undefined }) =>
  x ? (
    <Card>
      <h3 className="font-bold">{h}</h3>
      <p className="mt-1 leading-relaxed">{x}</p>
    </Card>
  ) : null;

function GodPage({ groups, id }: { groups: GodGroup[]; id: string }) {
  const group = groupOfGod(groups, id);
  const facts = useQuery({
    queryKey: ["god-facts", group?.sl],
    queryFn: () => loadGodFacts(group!.sl),
    staleTime: Infinity,
    enabled: !!group,
  });
  if (!group) return <Empty t="ఈ పేరు మా జాబితాలో లేదు" />;
  const r = group.l.find((x) => x[0] === id)!;
  const f = facts.data?.[id];
  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm opacity-80">{group.te}</p>
        <h2 className="text-2xl font-bold">
          {r[1]}
          <Mark q={r[4] ? "check" : undefined} />
        </h2>
        <p className="opacity-80">{r[2]}</p>
      </div>
      {!f ? (
        <Wait q={facts} />
      ) : (
        <>
          {f.w && <p className="text-lg leading-relaxed">{f.w}</p>}
          <Part h="పూజించే చోటు" x={f.p} />
          <Part h="కథలో వచ్చే చోటు" x={f.k} />
          <Part h="శిల్పం ఉన్న చోటు" x={f.c} />
          <Part h="పండుగ" x={f.f} />
          <Part h="గ్రంథం" x={f.b} />
          <Part h="ఇతర పేర్లు" x={f.o} />
          <p className="text-xs opacity-80">
            {SOURCE_TE[f.s]} తెలుగు పేరు ఇంకా సరిచూడాలి.{" "}
            <a className="underline" href={f.u} target="_blank" rel="noreferrer">
              మూలం
            </a>
          </p>
        </>
      )}
    </div>
  );
}
