// నా ఊరు: the places of worship of one town or village, picked once together with its district (owner, 2 Jan 2027).
import { useMemo, useState } from "react";
import {
  ONE_CITY,
  findTowns,
  inTown,
  townOrder,
  townsOf,
  wideCity,
  withWords,
  type Town,
} from "@/lib/temple-town";
import type { BankRow, BankState, Cities, Popular } from "@/lib/temple-bank";
import type { Place, Scope } from "@/lib/temple-search";
import type { View } from "@/lib/sanatana";
import { BankLine, TypedList, Wait, num, openBank } from "./space-bank";
import { SearchBox } from "./space-tools";
import { Empty, SOFT } from "./space-ui";

const FEW = 6;
const STEP = 12;
type Mine = { wait: { isError: boolean; refetch: () => unknown } | undefined; lines: Popular[] };
export const cityOf = (scope: Scope, states: BankState[]) =>
  ONE_CITY.has(`${scope.st}/${scope.d}`)
    ? (states
        .find((s) => s.sl === scope.st)
        ?.d.find((d) => d.sl === scope.d)
        ?.en.replace(/ (City|Suburban)$/, "") ?? "")
    : "";

/** Type or say the town; the names that fit come below. */
export function TownPick({
  mine,
  city,
  cities,
  st,
  onPick,
  toDistrict,
}: {
  mine: Mine;
  city: string;
  cities: Cities | undefined;
  st: string | undefined;
  onPick: (t: Town) => void;
  toDistrict: () => void;
}) {
  const [q, setQ] = useState("");
  const all = useMemo(
    () =>
      townsOf(
        mine.lines.map((x) => x.r),
        city,
      ),
    [mine.lines, city],
  );
  if (mine.wait) return <Wait q={mine.wait} />;
  const list = findTowns(all, q);
  return (
    <div className="space-y-2" data-testid="town-pick">
      <SearchBox
        value={q}
        onChange={setQ}
        onEnter={() => list[0] && onPick(list[0])}
        placeholder="మీ ఊరి పేరు"
      />
      <div className="flex flex-wrap gap-2">
        {list.slice(0, FEW).map((t) => (
          <button key={t.k} type="button" className={`${SOFT} !py-2`} onClick={() => onPick(t)}>
            {t.name} ({num((wideCity(cities, st, t.k)?.n ?? t.n) + t.rest)})
          </button>
        ))}
      </div>
      {list.length === 0 && <NotHere t="ఈ ఊరు మా జాబితాలో ఇంకా లేదు" toDistrict={toDistrict} />}
    </div>
  );
}

const NotHere = ({ t, toDistrict }: { t: string; toDistrict: () => void }) => (
  <>
    <Empty t={t} />
    <button type="button" className={`${SOFT} w-full`} onClick={toDistrict}>
      నా జిల్లాలో చూడండి
    </button>
  </>
);

/** My town: the known ones first, then the checked, then the rest; after them the others of the mandal with the same name. */
export function MyTown({
  place,
  scope,
  states,
  mine,
  city,
  q,
  go,
  toDistrict,
}: {
  place: Place;
  scope: Scope;
  states: BankState[];
  mine: Mine;
  city: string;
  q: string;
  go: (v: View) => void;
  toDistrict: () => void;
}) {
  if (mine.wait) return <Wait q={mine.wait} />;
  const k = place.v!;
  const s = states.find((x) => x.sl === scope.st);
  const from = new Map(mine.lines.map((x) => [x.r, x.d]));
  const part = (n: 1 | 2) =>
    withWords(
      mine.lines.map((x) => x.r).filter((r) => inTown(r, k, city) === n),
      q,
    ).sort(townOrder);
  const here = part(1);
  const rows = [...here, ...part(2)];
  const own = new Set(here);
  const known = here.some((r) => r[7] || r[6]);
  const area = scope.st === "telangana" || scope.st === "andhra-pradesh" ? "మండలంలో" : "తాలూకాలో";
  const group = (r: BankRow) =>
    !own.has(r)
      ? `${place.vn} ${area} మిగతావి`
      : r[7] || r[6]
        ? "ప్రసిద్ధ ఆలయాలు"
        : known
          ? "మిగతా ఆలయాలు"
          : "అన్ని ఆలయాలు";
  if (!rows.length)
    return (
      <NotHere
        t={q ? `“${q}” ఈ ఊరిలో దొరకలేదు` : "ఈ ఊరిలో గుడి ఇంకా మా జాబితాలో లేదు"}
        toDistrict={toDistrict}
      />
    );
  return (
    <TypedList
      key={q}
      rows={rows}
      first={STEP}
      title={place.vn ?? ""}
      group={group}
      line={(r) => (
        <BankLine
          r={r}
          district={s?.d.find((x) => x.sl === from.get(r))?.en ?? ""}
          state={s?.en ?? ""}
          onOpen={(tb) => openBank(go, { tb })}
        />
      )}
    />
  );
}
