// Admin live view of Fingertip Auto drivers, passengers and rides (platform owner only).
// 26 Nov 2026: plus "Flagged numbers" (components/wa-guard-panel.tsx), the bot's scam guard list.
// 26 Nov 2026: plus "Add people" (components/auto-people.tsx) so the owner adds drivers / customers without Supabase.
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { AutoPeople, PersonActions } from "@/components/auto-people";
import { WaGuardPanel } from "@/components/wa-guard-panel";
import { ago, gpsFresh, liveUi as u, mapLink, phoneShow, rideState, type Live } from "@/lib/auto-live";

export const Route = createFileRoute("/_authenticated/auto-live")({
  head: () => ({ meta: [{ title: "Autos live — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: AutoLive,
});

const TONE = { wait: "bg-amber-100 text-amber-900", go: "bg-green-100 text-green-900", done: "bg-blue-100 text-blue-900", bad: "bg-red-100 text-red-900" };

function AutoLive() {
  const { t, lang } = useLang();
  const owner = usePlatformOwner();
  const q = useQuery({
    queryKey: ["auto-live"],
    enabled: owner.isOwner,
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("auto_admin_live");
      if (error) throw error;
      return data as unknown as Live;
    },
  });
  const now = q.data ? Date.parse(q.data.at) : Date.now();
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">🛺 {t(u.title)}</h1>
        {owner.checking ? <Loading /> : !owner.isOwner ? <div className="rounded-2xl bg-muted p-4">{t(u.notOwner)}</div>
          : q.isLoading ? <Loading /> : q.error || !q.data ? <LoadFailed onRetry={() => void q.refetch()} /> : (
          <>
            <div className="text-sm text-muted-foreground">{t(u.refresh)} · {t(u.radius)}: {q.data.radius_m / 1000} km</div>

            <section className="space-y-2">
              <h2 className="text-xl font-bold text-primary">{t(u.rides)}</h2>
              {!q.data.rides.length && <div>{t(u.none)}</div>}
              {q.data.rides.map((r) => {
                const s = rideState(r);
                const map = mapLink(r.pickup_lat, r.pickup_lng);
                return (
                  <div key={r.id} className="space-y-1 rounded-2xl border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{phoneShow(r.passenger_phone)} · {r.source === "app" ? "App" : "WhatsApp"}</span>
                      <span className={`rounded-full px-3 py-1 text-sm font-bold ${TONE[s.tone]}`}>{lang === "te" ? s.te : s.en}</span>
                    </div>
                    <div className="text-sm">➡️ {r.destination ?? "—"} · {ago(r.created_at, now)} · {r.pinged} 🔔</div>
                    {r.driver && <div className="text-sm">🛺 {r.driver} · {r.auto_number}</div>}
                    {map && <a className="text-sm text-primary underline" href={map} target="_blank" rel="noreferrer">📍 {t(u.map)}</a>}
                  </div>
                );
              })}
            </section>

            <section className="space-y-2">
              <h2 className="text-xl font-bold text-primary">{t(u.drivers)}</h2>
              {!q.data.drivers.length && <div>{t(u.none)}</div>}
              {q.data.drivers.map((d) => {
                const fresh = gpsFresh(d.last_ping_at, now);
                const map = mapLink(d.lat, d.lng);
                return (
                  <div key={d.phone} className="space-y-1 rounded-2xl border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{d.name} · {d.auto_number}</span>
                      <span className={`rounded-full px-3 py-1 text-sm font-bold ${d.status === "AVAILABLE" ? TONE.go : d.status === "BUSY" ? TONE.wait : "bg-muted"}`}>{d.status}</span>
                    </div>
                    <div className="text-sm">
                      📱 {phoneShow(d.phone)} · {d.joined ? `✅ ${t(u.joined)}` : `⏳ ${t(u.notJoined)}`} ·{" "}
                      {d.last_ping_at ? <span className={fresh ? "text-green-800" : "text-red-800"}>{t(u.gpsAgo)} {ago(d.last_ping_at, now)}</span> : t(u.gpsNever)}
                    </div>
                    {map && <a className="text-sm text-primary underline" href={map} target="_blank" rel="noreferrer">📍 {t(u.map)}</a>}
                    {!d.active && <div className="text-sm font-bold text-red-800">⛔ {t(u.removed)}</div>}
                    <PersonActions role="driver" phone={d.phone} name={d.name} active={d.active} />
                  </div>
                );
              })}
            </section>

            <section className="space-y-2">
              <h2 className="text-xl font-bold text-primary">{t(u.passengers)}</h2>
              {!q.data.passengers.length && <div>{t(u.none)}</div>}
              {q.data.passengers.map((p) => (
                <div key={p.phone} className="space-y-2 rounded-2xl border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{p.name} · {phoneShow(p.phone)}</span>
                    <span>{!p.active ? `⛔ ${t(u.removed)}` : p.joined ? `✅ ${t(u.joined)}` : `⏳ ${t(u.notJoined)}`}</span>
                  </div>
                  <PersonActions role="passenger" phone={p.phone} name={p.name} active={p.active} />
                </div>
              ))}
            </section>

            <AutoPeople />

            <WaGuardPanel />
          </>
        )}
      </main>
    </SiteShell>
  );
}
