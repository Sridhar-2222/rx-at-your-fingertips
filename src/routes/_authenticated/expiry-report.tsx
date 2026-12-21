import { createFileRoute } from "@tanstack/react-router";
// Expiry report in three groups (owner "Join them", 21 Dec 2026; Pharmacy Pack "Expiry" card). Read only, from the
// shop's own stock rows; signed-in shop members only (RLS). Rules: lib/expiry-groups.ts. The shelf walk that builds the
// stock rows stays at /expiry-register.
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { useMyShops, ShopPicker } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { todayIst } from "@/lib/iso-date";
import { buildGroups, type GroupKey, type StockRow } from "@/lib/expiry-groups";

export const Route = createFileRoute("/_authenticated/expiry-report")({
  head: () => ({ meta: [{ title: "Expiry report — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: ExpiryReport,
});

const p = (en: string, te: string) => ({ en, te });
const r = {
  title: p("Expiry report", "గడువు నివేదిక"), asOf: p("As of", "ఈ తేదీ నాటికి"),
  expired: p("Expired", "గడువు దాటింది"), m3: p("0–3 months", "0–3 నెలలు"), m6: p("3–6 months", "3–6 నెలలు"),
  items: p("items", "రకాలు"), pieces: p("pieces", "ముక్కలు"), atMrp: p("at MRP", "MRP ధరకు"), noMrp: p("without MRP (not in value)", "MRP లేనివి (విలువలో లేవు)"),
  verified: p("Checked", "చూశారు"), review: p("Needs review", "చూడాలి"), batch: p("Batch", "బ్యాచ్"), qty: p("Qty", "సంఖ్య"),
  empty: p("No stock expires in the next 6 months.", "రాబోయే 6 నెలల్లో గడువు దాటే స్టాక్ లేదు."),
  note: p("Only stock rows of this shop. Needs review rows are not checked against the pack yet.", "ఈ షాప్ స్టాక్ లైన్ల నుండి మాత్రమే. 'చూడాలి' లైన్లు ఇంకా ప్యాక్‌తో చూడలేదు."),
  walk: p("Add stock by shelf walk", "షెల్ఫ్ వాక్‌తో స్టాక్ చేర్చండి"), papers: p("Licence and paper reminders: Bharose Store", "లైసెన్స్, పేపర్ రిమైండర్లు: భరోసే స్టోర్"),
};
const LABEL: Record<GroupKey, { en: string; te: string }> = { expired: r.expired, m3: r.m3, m6: r.m6 };
const rs = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const sixMonthsOn = (today: string) => { const d = new Date(today + "T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + 7); return d.toISOString().slice(0, 10); };

function ExpiryReport() {
  const { t } = useLang();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState<GroupKey | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id;
  const today = todayIst();
  const q = useQuery({
    queryKey: ["expiry-report", biz, today],
    enabled: !!biz,
    queryFn: async () => {
      const { data, error } = await supabase.from("shop_stock_entries")
        .select("product_name, batch, expiry_date, quantity, mrp, review_status, verified_at")
        .eq("business_id", biz!).gt("quantity", 0).not("expiry_date", "is", null).lte("expiry_date", sixMonthsOn(today))
        .order("expiry_date", { ascending: true }).limit(5000);
      if (error) throw error;
      return buildGroups((data ?? []) as StockRow[], today);
    },
  });
  const groups = q.data ?? [];
  return (
    <SiteShell>
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(r.title)}</h1>
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => void shops.refetch()} /> : !biz ? <NotMember message={{ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." }} /> : (
          <>
            <ShopPicker list={list} value={biz} onChange={setPicked} />
            <p className="text-muted-foreground">{t(r.asOf)} {new Date(today + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
            {q.isLoading ? <Loading /> : q.error ? <LoadFailed onRetry={() => void q.refetch()} /> : groups.every((g) => g.items === 0) ? <p className="font-semibold">{t(r.empty)}</p> : groups.map((g) => (
              <section key={g.key} className="rounded-xl border-2 border-input p-4">
                <button type="button" className="flex w-full items-center justify-between text-left" aria-expanded={open === g.key} onClick={() => setOpen(open === g.key ? null : g.key)}>
                  <span className="text-xl font-bold">{t(LABEL[g.key])}</span><span className="text-2xl font-bold tabular-nums">{g.items}</span>
                </button>
                <p className="mt-1">{t(r.items)} {g.items} · {t(r.pieces)} {g.pieces} · {rs(g.value)} {t(r.atMrp)}{g.noMrp ? ` · ${g.noMrp} ${t(r.noMrp)}` : ""}</p>
                <p className="mt-1 text-sm"><span className="font-semibold text-primary">{t(r.verified)} {g.verified}</span> · <span className="font-semibold text-destructive">{t(r.review)} {g.review}</span></p>
                {open === g.key && (
                  <ul className="mt-3 space-y-2">
                    {g.rows.map((x, i) => (
                      <li key={i} className="rounded-lg bg-muted/40 p-2">
                        <span className="font-semibold">{x.product_name}</span>
                        <span className="block text-sm text-muted-foreground">{x.batch ? `${t(r.batch)} ${x.batch} · ` : ""}{x.expiry_date} · {t(r.qty)} {String(x.quantity)}{x.mrp != null ? ` · MRP ${rs(Number(x.mrp))}` : ""} · {t(x.review_status === "verified" || x.verified_at ? r.verified : r.review)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            <p className="text-sm text-muted-foreground">{t(r.note)}</p>
            <div className="flex flex-wrap gap-3">
              <a href="/expiry-register" className="min-h-12 rounded-full border-2 border-input px-4 py-3 font-semibold">{t(r.walk)}</a>
              <a href="/vault/r/chemist" className="min-h-12 rounded-full border-2 border-input px-4 py-3 font-semibold">{t(r.papers)}</a>
            </div>
          </>
        )}
      </main>
    </SiteShell>
  );
}
