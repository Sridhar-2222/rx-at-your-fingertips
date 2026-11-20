import { useMemo, useState } from "react";
import { Phone } from "lucide-react";
import { useCareListings } from "@/hooks/use-care-listings";
import { LoadError } from "@/components/load-error";
import { useLang } from "@/lib/i18n";
import { telHref } from "@/lib/modules";
import { psUi } from "@/lib/patient-shops";
import {
  clUi,
  filterListings,
  GROUPS,
  sideUi,
  HELPLINES,
  kindLabel,
  shortDate,
  verificationState,
  type Group,
  type Listing,
  type ListingKind,
} from "@/lib/care-listings";

export function VerifyBadge({ l }: { l: Listing }) {
  const { t } = useLang();
  const s = verificationState(l, Date.now());
  const cls =
    s === "verified"
      ? "bg-primary text-primary-foreground"
      : s === "recheck"
        ? "bg-accent text-accent-foreground"
        : "bg-muted text-foreground";
  const text =
    s === "verified"
      ? t(clUi.verifiedOn).replace("{date}", shortDate(l.verified_at!))
      : t(s === "recheck" ? clUi.recheck : clUi.unverified);
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${cls}`}>{text}</span>;
}

function Helplines() {
  const { t } = useLang();
  return (
    <section
      aria-labelledby="helplines"
      className="rounded-2xl border-2 border-destructive bg-destructive/5 p-4"
    >
      <h2 id="helplines" className="font-bold text-destructive">
        {t(clUi.helplines)}
      </h2>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {HELPLINES.map((h) => (
          <a
            key={h.number}
            href={`tel:${h.number}`}
            className="flex min-h-14 flex-col items-center justify-center rounded-xl bg-destructive font-bold text-white"
          >
            <span className="text-2xl leading-none">{h.number}</span>
            <span className="text-xs">{t(h.label)}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

/** Public list of labs or emergency services with search and filters. */
export function CareListings({ group, initialQuery = "" }: { group: Group; initialQuery?: string }) {
  const { t } = useLang();
  const data = useCareListings();
  const [q, setQ] = useState(initialQuery);
  const [district, setDistrict] = useState("");
  const [only24, setOnly24] = useState(group === "emergency");
  const [limit, setLimit] = useState(30);
  const rows = useMemo(() => data.data ?? [], [data.data]);
  const kinds = GROUPS[group] as readonly string[];
  const districts = useMemo(
    () =>
      [
        ...new Set(rows.filter((r) => r.active && kinds.includes(r.kind)).map((r) => r.district)),
      ].sort(),
    [rows, kinds],
  );
  const hits = useMemo(
    () => filterListings(rows, group, q, district, only24, Date.now()),
    [rows, group, q, district, only24],
  );
  const sel = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
  return (
    <div className="space-y-4">
      {(group === "emergency" || group === "transport") && <Helplines />}
      <p
        role="note"
        className="rounded-xl border-2 border-accent bg-accent/15 p-3 text-sm font-semibold"
      >
        {t(group === "labs" ? clUi.labsIntro : group === "transport" ? sideUi.notAmbulance : clUi.emergencyIntro)}
      </p>
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setLimit(30);
        }}
        placeholder={t(clUi.search)}
        aria-label={t(clUi.search)}
        className={sel}
      />
      <select
        aria-label={t(clUi.district)}
        value={district}
        onChange={(e) => setDistrict(e.target.value)}
        className={sel}
      >
        <option value="">
          {t(clUi.district)}: {t(clUi.all)}
        </option>
        {districts.map((d) => (
          <option key={d}>{d}</option>
        ))}
      </select>
      <label className="flex min-h-11 items-center gap-2 font-semibold">
        <input
          type="checkbox"
          checked={only24}
          onChange={(e) => setOnly24(e.target.checked)}
          className="h-5 w-5"
        />
        {t(clUi.only24)}
      </label>
      {data.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
      {data.error && <LoadError onRetry={() => data.refetch()} />}
      {data.data && (
        <p className="text-sm text-muted-foreground">
          {hits.length} {t(clUi.results)}
        </p>
      )}
      {data.data && hits.length === 0 && <p className="rounded-xl bg-muted p-4">{t(clUi.none)}</p>}
      <ul className="space-y-3">
        {hits.slice(0, limit).map((l) => (
          <ListingCard key={l.id} l={l} />
        ))}
      </ul>
      {hits.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + 30)}
          className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary"
        >
          {t(clUi.showMore)}
        </button>
      )}
    </div>
  );
}

export function ListingCard({ l, children }: { l: Listing; children?: React.ReactNode }) {
  const { t } = useLang();
  const tel = telHref(l.phone);
  return (
    <li className="rounded-2xl border-2 bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 break-words text-lg font-bold">{l.name}</h3>
        <VerifyBadge l={l} />
      </div>
      <p className="text-sm text-muted-foreground">
        {[t(kindLabel[l.kind as ListingKind] ?? kindLabel.lab), l.town, l.district].join(" · ")}
      </p>
      {l.address && <p className="mt-1 break-words text-sm">{l.address}</p>}
      <div className="mt-1 flex flex-wrap gap-1">
        {l.open_24x7 && (
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">
            {t(clUi.open24)}
          </span>
        )}
        {l.home_collection && (
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">
            {t(clUi.homeCollection)}
          </span>
        )}
      </div>
      {l.services && <p className="mt-1 break-words text-sm">{l.services}</p>}
      {l.timings && <p className="mt-1 break-words text-sm">{l.timings}</p>}
      {verificationState(l, Date.now()) !== "verified" && (
        <p className="mt-1 text-xs text-muted-foreground">{t(clUi.callFirst)}</p>
      )}
      {tel && (
        <a
          href={tel}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 font-bold text-accent-foreground"
        >
          <Phone className="h-4 w-4" aria-hidden /> {t(clUi.call)} {l.phone}
        </a>
      )}
      {children}
    </li>
  );
}
