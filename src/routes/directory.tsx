import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Phone } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { filterDirectory, isVerified, mUi, telHref, type DirRow } from "@/lib/modules";
import { CareListings } from "@/components/care-listings";
import { clUi } from "@/lib/care-listings";

const TABS = ["hospitals", "labs", "emergency", "transport"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/directory")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab; q?: string } => ({
    ...(TABS.includes(s["tab"] as Tab) && s["tab"] !== "hospitals" ? { tab: s["tab"] as Tab } : {}),
    ...(typeof s["q"] === "string" && s["q"].trim() ? { q: s["q"].trim().slice(0, 200) } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Hospital directory — Rx Fingertip" },
      { name: "description", content: "Search hospitals, clinics and nursing homes in Telangana by town, district and specialty. Listings not yet verified." },
      { property: "og:title", content: "Hospital directory — Rx Fingertip" },
      { property: "og:description", content: "Public Telangana hospital list in Telugu and English. Call to confirm before visiting." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DirectoryPage,
});

function DirectoryPage() {
  const { t } = useLang();
  const { tab = "hospitals", q = "" } = Route.useSearch();
  const label = { hospitals: clUi.tabHospitals, labs: clUi.tabLabs, emergency: clUi.tabEmergency, transport: clUi.tabTransport } as const;
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(mUi.dirTitle)}</h1>
        <nav aria-label={t(mUi.dirTitle)} className="grid grid-cols-4 gap-1 rounded-xl bg-muted p-1">
          {TABS.map((k) => (
            <Link key={k} to="/directory" search={k === "hospitals" ? {} : { tab: k }} aria-current={tab === k ? "page" : undefined}
              className={`flex min-h-11 items-center justify-center rounded-lg text-sm font-bold ${tab === k ? "bg-background text-primary shadow" : ""} ${k === "emergency" ? "text-destructive" : ""}`}>
              {t(label[k])}
            </Link>
          ))}
        </nav>
        {tab === "hospitals" ? <HospitalList key={`hospitals:${q}`} initialQuery={q} /> : <CareListings key={`${tab}:${q}`} group={tab} initialQuery={q} />}
        <p className="pt-2 text-sm"><Link to="/directory-admin" className="underline">{t(clUi.editorLink)}</Link></p>
      </div>
    </SiteShell>
  );
}

function HospitalList({ initialQuery = "" }: { initialQuery?: string }) {
  const { t } = useLang();
  const [q, setQ] = useState(initialQuery); const [district, setDistrict] = useState(""); const [type, setType] = useState(""); const [limit, setLimit] = useState(30);
  const data = useQuery({
    queryKey: ["directory"],
    queryFn: async () => {
      const { data, error } = await supabase.from("telangana_healthcare_directory")
        .select("id, hospital_name, city_or_mandal, district, contact_number, facility_type, approved_insurance, speciality, verification_status")
        .order("hospital_name").limit(2000);
      if (error) throw error;
      return (data ?? []) as DirRow[];
    },
  });
  const rows = data.data ?? [];
  const districts = useMemo(() => [...new Set(rows.map((r) => r.district))].sort(), [rows]);
  const types = useMemo(() => [...new Set(rows.map((r) => r.facility_type).filter(Boolean) as string[])].sort(), [rows]);
  const hits = useMemo(() => filterDirectory(rows, q, district, type), [rows, q, district, type]);
  const sel = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
  return (
      <div className="space-y-4">
        <p role="note" className="rounded-xl border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">{t(mUi.dirIntro)}</p>
        <p className="text-sm font-bold text-destructive">{t(mUi.emergencyNote)}</p>
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(30); }} placeholder={t(mUi.searchDir)} aria-label={t(mUi.searchDir)} className={sel} />
        <div className="grid grid-cols-2 gap-2">
          <select aria-label={t(mUi.district)} value={district} onChange={(e) => setDistrict(e.target.value)} className={sel}>
            <option value="">{t(mUi.district)}: {t(mUi.all)}</option>
            {districts.map((d) => <option key={d}>{d}</option>)}
          </select>
          <select aria-label={t(mUi.type)} value={type} onChange={(e) => setType(e.target.value)} className={sel}>
            <option value="">{t(mUi.type)}: {t(mUi.all)}</option>
            {types.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        {data.isLoading && <p>…</p>}
        {data.error && <p role="alert" className="text-destructive">{t(mUi.loadFailed)}</p>}
        {data.data && <p className="text-sm text-muted-foreground">{hits.length} {t(mUi.results)}</p>}
        <ul className="space-y-3">
          {hits.slice(0, limit).map((r) => {
            const tel = telHref(r.contact_number);
            return (
              <li key={r.id} className="rounded-2xl border-2 bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="min-w-0 break-words text-lg font-bold">{r.hospital_name}</h2>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${isVerified(r.verification_status) ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                    {t(isVerified(r.verification_status) ? mUi.verified : mUi.unverified)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{[r.facility_type, r.city_or_mandal, r.district].filter(Boolean).join(" · ")}</p>
                {r.speciality && <p className="mt-1 text-sm">{r.speciality}</p>}
                {r.approved_insurance && <p className="mt-1 text-sm"><span className="font-semibold">{t(mUi.insurance)}:</span> {r.approved_insurance}</p>}
                {tel && (
                  <a href={tel} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 font-bold text-accent-foreground">
                    <Phone className="h-4 w-4" aria-hidden /> {t(mUi.call)} {r.contact_number}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
        {hits.length > limit && <button type="button" onClick={() => setLimit((l) => l + 30)} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary">{t(mUi.showMore)}</button>}
      </div>
  );
}
