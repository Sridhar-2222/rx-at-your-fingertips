import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  actionText, countAccuracy, reviewStock, srUi,
  type Action, type ProductReview, type ReviewCheck, type ReviewEntry, type ReviewMove, type ReviewShortage,
} from "@/lib/stock-review";

export const Route = createFileRoute("/_authenticated/stock-review")({
  head: () => ({
    meta: [
      { title: "Stock review — Rx Fingertip" },
      { name: "description", content: "Shortages, excess, slow-moving and expiring stock from your shop's own records." },
      { property: "og:title", content: "Stock review — Rx Fingertip" },
      { property: "og:description", content: "Stock review for pharmacy members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StockReviewPage,
});

const isoDaysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString().slice(0, 10);

function StockReviewPage() {
  const { t } = useLang();
  const shops = useQuery({
    queryKey: ["my-shops"],
    queryFn: async () => {
      const { data, error } = await supabase.from("business_members").select("business_id, businesses(legal_name)");
      if (error) throw error;
      return data ?? [];
    },
  });
  const [picked, setPicked] = useState<string | null>(null);
  if (shops.isLoading) return <SiteShell><Loading className="p-8" /></SiteShell>;
  if (shops.error) return <SiteShell><LoadFailed className="p-8" message={srUi.loadFailed} onRetry={() => shops.refetch()} /></SiteShell>;
  const list = shops.data!;
  const biz = picked ?? list[0]?.business_id;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(srUi.title)}</h1>
        <p>{t(srUi.intro)}</p>
        <p className="rounded-lg bg-secondary p-3 text-sm">📷 {t(srUi.photoNote)}</p>
        {!biz ? (
          <NotMember message={srUi.noShop} />
        ) : (
          <>
            {list.length > 1 ? (
              <select aria-label="Pharmacy" value={biz} onChange={(e) => setPicked(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 font-semibold">
                {list.map((s) => <option key={s.business_id} value={s.business_id}>{s.businesses?.legal_name}</option>)}
              </select>
            ) : (
              <p className="text-lg font-semibold">{list[0]?.businesses?.legal_name}</p>
            )}
            <Review key={biz} businessId={biz} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Review({ businessId }: { businessId: string }) {
  const { t } = useLang();
  const [filter, setFilter] = useState<Action | "all">("all");
  const q = useQuery({
    queryKey: ["stock-review", businessId],
    queryFn: async () => {
      const since = isoDaysAgo(120);
      const [entries, moves, checks, shortages] = await Promise.all([
        supabase.from("shop_stock_entries")
          .select("id, product_name, pack, batch, expiry_date, quantity, created_at, front_photo_path, back_photo_path, review_status")
          .eq("business_id", businessId).limit(2000),
        supabase.from("stock_movements").select("entry_id, kind, qty, moved_on, invoice_ref")
          .eq("business_id", businessId).gte("moved_on", since).order("moved_on", { ascending: false }).limit(5000),
        supabase.from("stock_checks").select("entry_id, counted_qty, expected_qty, created_at")
          .eq("business_id", businessId).gte("created_at", since).order("created_at", { ascending: false }).limit(5000),
        supabase.from("shortage_items").select("product_name, qty, created_at").eq("business_id", businessId).eq("status", "open").limit(500),
      ]);
      for (const r of [entries, moves, checks, shortages]) if (r.error) throw r.error;
      return {
        entries: (entries.data ?? []) as ReviewEntry[],
        moves: (moves.data ?? []) as ReviewMove[],
        checks: (checks.data ?? []) as ReviewCheck[],
        shortages: (shortages.data ?? []) as ReviewShortage[],
      };
    },
  });
  if (q.isLoading) return <Loading />;
  if (q.error) return <LoadFailed message={srUi.loadFailed} onRetry={() => q.refetch()} />;
  const d = q.data!;
  if (!d.entries.length) return (
    <div className="space-y-2 rounded-lg border-2 border-dashed p-4">
      <p>{t(srUi.empty)}</p>
      <Link to="/shop-stock" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-bold text-primary-foreground">{t(srUi.addProduct)}</Link>
    </div>
  );
  const today = new Date().toISOString().slice(0, 10);
  const rows = reviewStock(d.entries, d.moves, d.checks, d.shortages, today);
  const recent = d.checks.filter((c) => c.created_at.slice(0, 10) >= isoDaysAgo(30));
  const acc = countAccuracy(recent);
  const counts = rows.reduce<Record<string, number>>((m, r) => ((m[r.action] = (m[r.action] ?? 0) + 1), m), {});
  const actions: Action[] = ["replenish", "count", "retake", "hold", "ok"];
  const shown = filter === "all" ? rows : rows.filter((r) => r.action === filter);
  return (
    <>
      <section className="rounded-xl border-2 p-3">
        <h2 className="font-bold">{t(srUi.accuracyTitle)}</h2>
        <p className="text-sm">
          {acc.counted
            ? t(srUi.accuracy).replace("{c}", String(acc.counted)).replace("{m}", String(acc.matched)).replace("{w}", String(acc.within10))
            : t(srUi.noCounts)}
        </p>
      </section>
      <div className="flex flex-wrap gap-2" role="group">
        <Chip on={filter === "all"} onClick={() => setFilter("all")}>{t(srUi.all)} {rows.length}</Chip>
        {actions.filter((a) => counts[a]).map((a) => (
          <Chip key={a} on={filter === a} onClick={() => setFilter(a)}>{t(actionText[a])} {counts[a]}</Chip>
        ))}
      </div>
      <ul className="space-y-3">
        {shown.map((r) => <ProductCard key={r.key} r={r} />)}
      </ul>
    </>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`min-h-11 rounded-full border-2 px-4 text-sm font-bold ${on ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
      {children}
    </button>
  );
}

const tone: Record<Action, string> = {
  replenish: "bg-destructive text-destructive-foreground",
  count: "bg-accent text-accent-foreground",
  retake: "bg-accent text-accent-foreground",
  hold: "bg-secondary text-primary",
  ok: "bg-muted text-muted-foreground",
};
const actionLink: Partial<Record<Action, "/shop-stock" | "/stock-records" | "/shortages">> = { count: "/stock-records", retake: "/shop-stock", replenish: "/shortages" };

function ProductCard({ r }: { r: ProductReview }) {
  const { t } = useLang();
  const link = actionLink[r.action];
  return (
    <li className="space-y-2 rounded-xl border-2 bg-card p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words text-lg font-bold">{r.name}</p>
          <p className="text-sm text-muted-foreground">
            {t(srUi.strength)}: {r.strength ?? "?"} · {t(srUi.pack)}: {r.pack ?? "?"} · {r.batches} {t(srUi.batches)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${tone[r.action]}`}>{t(actionText[r.action])}</span>
      </div>
      <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
        <div className="rounded-lg border-2 border-primary p-2">
          <dt className="font-semibold">✔ {t(srUi.verified)}</dt>
          <dd className="text-lg font-bold">
            {r.verified ? <>{r.verified.qty} <span className="text-xs font-normal">({r.verified.lastCounted}{r.verified.countedBatches < r.batches ? `, ${r.verified.countedBatches}/${r.batches} ${t(srUi.partCounted)}` : ""})</span></> : <span className="text-sm font-normal">{t(srUi.notCounted)}</span>}
          </dd>
        </div>
        <div className="rounded-lg border p-2">
          <dt className="font-semibold">{t(srUi.recorded)}</dt>
          <dd className="text-lg font-bold">{r.recorded}</dd>
        </div>
        <div className="rounded-lg border border-dashed p-2">
          <dt className="font-semibold">≈ {t(srUi.estimate)}</dt>
          <dd>
            {r.estimate
              ? <>{r.estimate.perDay} {t(srUi.perDay)}{r.estimate.daysLeft != null && <> · <b>{r.estimate.daysLeft}</b> {t(srUi.daysLeft)}</>}</>
              : t(srUi.noSales)}
          </dd>
        </div>
      </dl>
      {r.reasons.length > 0 && (
        <div>
          <p className="text-sm font-bold">{t(srUi.why)}</p>
          <ul className="list-disc pl-5 text-sm">{r.reasons.map((x, i) => <li key={i}>{t(x.text)}</li>)}</ul>
        </div>
      )}
      {r.evidence.length > 0 && (
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer font-semibold">{t(srUi.records)} ({r.evidence.length})</summary>
          <ul className="list-disc pl-5">{r.evidence.map((x, i) => <li key={i}>{t(x)}</li>)}</ul>
        </details>
      )}
      {link && (
        <Link to={link} className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-bold text-primary-foreground">
          {t(actionText[r.action])} → {t(srUi.open)}
        </Link>
      )}
    </li>
  );
}
