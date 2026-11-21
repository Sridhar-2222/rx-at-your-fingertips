import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Ambulance, Car, Hospital, Phone, Truck } from "lucide-react";
import { useCareListings } from "@/hooks/use-care-listings";
import { useLang } from "@/lib/i18n";
import { telHref } from "@/lib/modules";
import {
  AMBULANCE_LINES,
  EMERGENCY_FACILITY_TYPES,
  emergencyHospitals,
  sideList,
  sideUi as u,
  type DirHospital,
  type Listing,
} from "@/lib/care-listings";

/** Transport side button on every page (owner, 20 Nov 2026: "it is a transport page where autos, heavy vehicles
 *  and hospital emergency numbers are part"): autos, heavy/goods vehicles, then ambulance + hospital emergency. Only Call buttons: no booking, nothing saved. Listings are the public
 *  directory (care_listings, editor-maintained, verification shown). */
/** Rx Transport app content (owner, 20 Nov 2026: "develop the transport app as a separate app"): village autos,
 *  heavy/goods vehicles, then ambulance and hospital emergency numbers. Call buttons only; nothing saved. */
export function TransportContent() {
  const { t } = useLang();
  const data = useCareListings();
  const rows = data.data ?? [];
  return (
    <div>
      <Group
        icon={<Car aria-hidden className="h-5 w-5" />}
        title={t(u.transport)}
        rows={sideList(rows, "transport", 50)}
        loading={data.isPending}
        link="transport"
      />
      <Group
        icon={<Truck aria-hidden className="h-5 w-5" />}
        title={t(u.heavy)}
        rows={sideList(rows, "heavy_vehicle", 50)}
        loading={data.isPending}
        link="transport"
      />
      <h2 className="mt-6 border-t pt-4 font-display text-xl font-semibold text-destructive">
        {t(u.emergencyHead)}
      </h2>
      <ul className="mt-2 space-y-2">
        {AMBULANCE_LINES.map((l) => (
          <li key={l.number}>
            <a
              href={telHref(l.number) ?? undefined}
              className="flex min-h-14 items-center gap-3 rounded-xl bg-destructive px-3 font-bold text-destructive-foreground"
            >
              <Phone aria-hidden className="h-5 w-5 shrink-0" />
              <span className="text-2xl">{l.number}</span>
              <span className="text-sm">{t(l.label)}</span>
            </a>
          </li>
        ))}
      </ul>
      <Group
        icon={<Ambulance aria-hidden className="h-5 w-5" />}
        title={t(u.ambulances)}
        rows={sideList(rows, "ambulance", 30)}
        loading={data.isPending}
        link="emergency"
      />
      <Group
        icon={<Hospital aria-hidden className="h-5 w-5" />}
        title={t(u.hospitals)}
        rows={sideList(rows, "emergency", 30)}
        loading={data.isPending}
        link="emergency"
        hideEmpty
      />
      <HospitalNumbers />
    </div>
  );
}

export function Group({
  icon,
  title,
  note,
  rows,
  loading,
  link,
  hideEmpty,
}: {
  icon: React.ReactNode;
  title: string;
  note?: string;
  rows: Listing[];
  loading: boolean;
  link: "emergency" | "transport";
  hideEmpty?: boolean;
}) {
  const { t } = useLang();
  if (hideEmpty && !loading && rows.length === 0) return null;
  return (
    <div className="mt-4">
      {title && (
        <h3 className="flex items-center gap-2 font-semibold">
          {icon}
          {title}
        </h3>
      )}
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      {loading ? (
        <p className="py-2 text-sm">…</p>
      ) : rows.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">{t(u.none)}</p>
      ) : (
        <ul className="mt-1 space-y-1">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-2 rounded-xl border p-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold">{r.name}</p>
                <p className="text-xs text-muted-foreground">
                  {r.town}
                  {r.open_24x7 ? ` · ${t(u.night)}` : ""}
                  {r.verification_status !== "verified" ? ` · ${t(u.unverified)}` : ""}
                </p>
                {(r.services || r.timings) && (
                  <p className="text-xs">{[r.services, r.timings].filter(Boolean).join(" · ")}</p>
                )}
              </div>
              <a
                href={telHref(r.phone ?? "") ?? undefined}
                className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 font-bold text-primary-foreground"
              >
                <Phone aria-hidden className="h-4 w-4" />
                {t(u.call)}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const DISTRICT_KEY = "rxf-emergency-district";
function savedDistrict(): string {
  try {
    return localStorage.getItem(DISTRICT_KEY) || "Karimnagar";
  } catch {
    return "Karimnagar";
  }
}

/** Hospital phone numbers by district from the public Telangana directory (read only). */
export function HospitalNumbers() {
  const { t } = useLang();
  const [district, setDistrict] = useState(savedDistrict);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(10);
  const districts = useQuery({
    queryKey: ["emergency-districts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("telangana_healthcare_directory")
        .select("district")
        .limit(3000);
      if (error) throw error;
      return [
        ...new Set((data ?? []).map((r) => r.district).filter((d): d is string => !!d)),
      ].sort();
    },
    staleTime: 3_600_000,
  });
  const list = useQuery({
    queryKey: ["emergency-hospitals", district],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("telangana_healthcare_directory")
        .select(
          "id, hospital_name, city_or_mandal, district, contact_number, facility_type, verification_status",
        )
        .eq("district", district)
        .in("facility_type", [...EMERGENCY_FACILITY_TYPES])
        .limit(1000);
      if (error) throw error;
      return (data ?? []) as DirHospital[];
    },
    staleTime: 600_000,
  });
  const hits = emergencyHospitals(list.data ?? [], q);
  const sel = "min-h-11 w-full rounded-lg border-2 border-input bg-background px-2 text-sm";
  return (
    <div className="mt-4">
      <div className="mt-2 grid grid-cols-2 gap-2">
        <select
          aria-label={t(u.district)}
          value={district}
          className={sel}
          onChange={(e) => {
            setDistrict(e.target.value);
            setLimit(10);
            try {
              localStorage.setItem(DISTRICT_KEY, e.target.value);
            } catch {
              /* private mode */
            }
          }}
        >
          {(districts.data?.length ? districts.data : [district]).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(10);
          }}
          placeholder={t(u.searchHospital)}
          aria-label={t(u.searchHospital)}
          className={sel}
        />
      </div>
      {list.isPending ? (
        <p className="py-2 text-sm">…</p>
      ) : list.isError ? (
        <p className="py-2 text-sm text-destructive">{t(u.failed)}</p>
      ) : hits.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">{t(u.none)}</p>
      ) : (
        <ul className="mt-1 space-y-1">
          {hits.slice(0, limit).map((h) => (
            <li key={h.id} className="flex items-center gap-2 rounded-xl border p-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold">{h.hospital_name}</p>
                <p className="text-xs text-muted-foreground">
                  {[h.city_or_mandal, h.facility_type].filter(Boolean).join(" · ")}
                  {h.verification_status !== "verified" ? ` · ${t(u.unverified)}` : ""}
                </p>
              </div>
              <a
                href={telHref(h.contact_number ?? "") ?? undefined}
                className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 font-bold text-primary-foreground"
              >
                <Phone aria-hidden className="h-4 w-4" />
                {t(u.call)}
              </a>
            </li>
          ))}
        </ul>
      )}
      {hits.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + 10)}
          className="mt-1 min-h-11 text-sm font-semibold underline"
        >
          {t(u.more)}
        </button>
      )}
    </div>
  );
}
