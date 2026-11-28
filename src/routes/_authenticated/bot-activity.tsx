// Owner screen: everything the WhatsApp bot is doing (owner, 28 Nov 2026). Platform owner only; read only.
// Data: bot_admin_activity() (migration 20261128090000). No message text is stored by the bot, so none is shown.
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { ago, botUi as u, phoneShow, rowText, rowTone, RIDE_LABEL, statusWord, type Activity } from "@/lib/bot-activity";

export const Route = createFileRoute("/_authenticated/bot-activity")({
  head: () => ({ meta: [{ title: "Bot activity — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: BotActivity,
});

const TONE = { ok: "bg-green-100 text-green-900", wait: "bg-amber-100 text-amber-900", bad: "bg-red-100 text-red-900" };
const Tile = ({ label, value, bad }: { label: string; value: number | string; bad?: boolean }) => (
  <div className={`rounded-2xl border p-3 ${bad ? "border-red-300 bg-red-50" : ""}`}>
    <div className="text-2xl font-bold">{value}</div>
    <div className="text-sm text-muted-foreground">{label}</div>
  </div>
);

function BotActivity() {
  const { t } = useLang();
  const owner = usePlatformOwner();
  const q = useQuery({
    queryKey: ["bot-activity"], enabled: owner.isOwner, refetchInterval: 10000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("bot_admin_activity" as never);
      if (error) throw error;
      return data as unknown as Activity;
    },
  });
  const now = q.data ? Date.parse(q.data.at) : Date.now();
  const d = q.data;
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">📊 {t(u.title)}</h1>
        {owner.checking ? <Loading /> : !owner.isOwner ? <div className="rounded-2xl bg-muted p-4">{t(u.notOwner)}</div>
          : q.isLoading ? <Loading /> : q.error || !d ? <LoadFailed onRetry={() => void q.refetch()} /> : (
          <>
            <div className="text-sm text-muted-foreground">{t(u.refresh)}</div>
            <div className="grid grid-cols-2 gap-3">
              <Tile label={t(u.inbound)} value={d.in_24h} />
              <Tile label={t(u.outbound)} value={d.out_24h} />
              <Tile label={t(u.people)} value={d.people_24h} />
              <Tile label={t(u.newPeople)} value={d.new_people_24h} />
              <Tile label={t(u.allPeople)} value={d.people_total} />
              <Tile label={t(u.errors)} value={d.errors_24h} bad={d.errors_24h > 0} />
            </div>

            <section className="space-y-2">
              <h2 className="text-xl font-bold text-primary">🛺 {t(u.autos)}</h2>
              <div className="grid grid-cols-2 gap-3">
                <Tile label={t(u.driversFree)} value={d.autos.drivers_available} />
                <Tile label={t(u.driversBusy)} value={d.autos.drivers_busy} />
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(d.autos.rides_24h).map(([k, n]) => <span key={k} className="rounded-full bg-muted px-3 py-1 text-sm font-bold">{RIDE_LABEL[k] ?? k}: {n}</span>)}
                {!Object.keys(d.autos.rides_24h).length && <span className="text-sm">{t(u.none)}</span>}
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-xl font-bold text-primary">🏪 {t(u.shops)}</h2>
              <div className="grid grid-cols-2 gap-3">
                <Tile label={t(u.requests)} value={d.shops.requests_24h} />
                <Tile label={t(u.newReq)} value={d.shops.new_requests} bad={d.shops.new_requests > 0} />
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-xl font-bold text-primary">{t(u.parts)}</h2>
              {!d.by_intent.length && <div>{t(u.none)}</div>}
              <div className="flex flex-wrap gap-2">{d.by_intent.map((i) => <span key={i.intent} className="rounded-full bg-muted px-3 py-1 text-sm font-bold">{i.intent}: {i.n}</span>)}</div>
            </section>

            <section className="space-y-2">
              <h2 className="text-xl font-bold text-primary">{t(u.delivery)}</h2>
              <div className="flex flex-wrap gap-2">
                {Object.entries(d.out_by_status).map(([k, n]) => <span key={k} className="rounded-full bg-muted px-3 py-1 text-sm font-bold">{statusWord(k)}: {n}</span>)}
                {!Object.keys(d.out_by_status).length && <span className="text-sm">{t(u.none)}</span>}
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-xl font-bold text-primary">{t(u.recent)}</h2>
              <p className="text-xs text-muted-foreground">{t(u.note)}</p>
              {!d.recent.length && <div>{t(u.none)}</div>}
              {d.recent.slice(0, 80).map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-2 rounded-2xl border p-3 text-sm">
                  <span><b>{r.dir === "in" ? "⬇️" : "⬆️"} {phoneShow(r.who)}</b> · {rowText(r)} · {ago(r.at, now)}</span>
                  <span className={`rounded-full px-3 py-1 font-bold ${TONE[rowTone(r)]}`}>{statusWord(r.status)}</span>
                </div>
              ))}
            </section>
          </>
        )}
      </main>
    </SiteShell>
  );
}
