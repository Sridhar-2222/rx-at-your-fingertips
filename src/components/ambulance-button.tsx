import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Ambulance, Car, Phone, X } from "lucide-react";
import { useCareListings } from "@/hooks/use-care-listings";
import { useLang } from "@/lib/i18n";
import { telHref } from "@/lib/modules";
import { AMBULANCE_LINES, sideList, sideUi as u, type Listing } from "@/lib/care-listings";

/** Red side button on every page (owner, 20 Nov 2026): ambulance first (108, 102, private ambulances), then
 *  transport vehicles for patients. Only Call buttons: no booking, nothing saved. Listings are the public
 *  directory (care_listings, editor-maintained, verification shown). */
export function AmbulanceButton() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const data = useCareListings();
  const rows = data.data ?? [];
  return (
    <div className="fixed bottom-24 left-0 z-50">
      {open && (
        <section aria-label={t(u.title)} className="absolute bottom-0 left-2 max-h-[75dvh] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl border bg-background p-3 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-destructive">{t(u.title)}</h2>
            <button type="button" aria-label={t(u.close)} onClick={() => setOpen(false)} className="grid h-12 w-12 place-items-center rounded-full"><X /></button>
          </div>
          <ul className="mt-2 space-y-2">
            {AMBULANCE_LINES.map((l) => (
              <li key={l.number}>
                <a href={telHref(l.number) ?? undefined} className="flex min-h-14 items-center gap-3 rounded-xl bg-destructive px-3 font-bold text-destructive-foreground">
                  <Phone aria-hidden className="h-5 w-5 shrink-0" /><span className="text-2xl">{l.number}</span><span className="text-sm">{t(l.label)}</span>
                </a>
              </li>
            ))}
          </ul>
          <Group icon={<Ambulance aria-hidden className="h-5 w-5" />} title={t(u.ambulances)} rows={sideList(rows, "ambulance")} loading={data.isPending} link="emergency" />
          <Group icon={<Car aria-hidden className="h-5 w-5" />} title={t(u.transport)} note={t(u.notAmbulance)} rows={sideList(rows, "transport")} loading={data.isPending} link="transport" />
        </section>
      )}
      <button type="button" aria-label={t(u.title)} title={t(u.title)} onClick={() => setOpen((v) => !v)}
        className="flex min-h-14 items-center gap-1 rounded-r-2xl bg-destructive py-2 pl-2 pr-3 text-xs font-bold text-destructive-foreground shadow-lg">
        <Ambulance aria-hidden className="h-6 w-6" /><span className="sr-only sm:not-sr-only">{t(u.button)}</span>
      </button>
    </div>
  );
}

function Group({ icon, title, note, rows, loading, link }: { icon: React.ReactNode; title: string; note?: string; rows: Listing[]; loading: boolean; link: "emergency" | "transport" }) {
  const { t } = useLang();
  return (
    <div className="mt-4">
      <h3 className="flex items-center gap-2 font-semibold">{icon}{title}</h3>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      {loading ? <p className="py-2 text-sm">…</p> : rows.length === 0 ? <p className="py-2 text-sm text-muted-foreground">{t(u.none)}</p> : (
        <ul className="mt-1 space-y-1">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-2 rounded-xl border p-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.town}{r.open_24x7 ? ` · ${t(u.night)}` : ""}{r.verification_status !== "verified" ? ` · ${t(u.unverified)}` : ""}</p>
              </div>
              <a href={telHref(r.phone ?? "") ?? undefined} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 font-bold text-primary-foreground"><Phone aria-hidden className="h-4 w-4" />{t(u.call)}</a>
            </li>
          ))}
        </ul>
      )}
      <Link to="/directory" search={{ tab: link }} className="mt-1 inline-block text-sm font-semibold underline">{t(u.all)}</Link>
    </div>
  );
}
