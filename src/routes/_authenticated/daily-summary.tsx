import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChemistShopPage, btn, btn2, field } from "@/components/chemist-shop-page";
import { Loading, LoadFailed } from "@/components/net-status";
import { NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { todayIst } from "@/lib/iso-date";
import { fetchAllExact } from "@/lib/paginate";
import { expiryBand } from "@/lib/shop-stock";
import { attendanceFor, dailySummary, summaryText, waShareLink, type Mark } from "@/lib/shop-accounts";
import { isAdminRole, loadActivity, loadEntries, loadMarks, loadRecoveries, loadStaff, type ChemistShop } from "@/lib/shop-accounts-data";

export const Route = createFileRoute("/_authenticated/daily-summary")({
  head: () => ({ meta: [
    { title: "Daily summary — Rx Fingertip" },
    { name: "description", content: "One day at the shop: sales, purchases, expenses, advances, cash estimate, staff and stock warnings." },
    { property: "og:title", content: "Daily summary — Rx Fingertip" },
    { property: "og:description", content: "Share the shop's day on WhatsApp in one tap." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: DailyPage,
});
const p = (en: string, te: string) => ({ en, te });
const ui = {
  title: p("Daily summary", "రోజువారీ సారాంశం"), intro: p("Today's shop numbers from Accounts, bills entered, attendance and stock.", "ఖాతాలు, నమోదైన బిల్లులు, హాజరు, స్టాక్ నుండి ఈ రోజు షాప్ లెక్కలు."),
  day: p("Day", "రోజు"), share: p("Share on WhatsApp", "వాట్సాప్‌లో పంచుకోండి"), copy: p("Copy text", "టెక్స్ట్ కాపీ"), copied: p("Copied.", "కాపీ అయింది."),
  admins: p("Only the shop owner or admin can see the daily summary.", "రోజువారీ సారాంశం షాప్ యజమాని లేదా అడ్మిన్ మాత్రమే చూడగలరు."),
  note: p("Cash in hand is an estimate: it assumes every entry that day was cash.", "చేతిలో నగదు అంచనా మాత్రమే: ఆ రోజు ప్రతి నమోదు నగదు అని భావిస్తుంది."),
};

function DailyPage() { return <ChemistShopPage title={ui.title} intro={ui.intro}>{(shop) => isAdminRole(shop.role) ? <Summary shop={shop} /> : <NotMember message={ui.admins} />}</ChemistShopPage>; }

function Summary({ shop }: { shop: ChemistShop }) {
  const { t, lang } = useLang(); const biz = shop.business_id; const today = todayIst();
  const [day, setDay] = useState(today), [copied, setCopied] = useState(false);
  const q = useQuery({ queryKey: ["daily-summary", biz, day], queryFn: async () => {
    const [entries, recoveries, acts, marks, staff, stock] = await Promise.all([
      loadEntries(biz, day, day), loadRecoveries(biz), loadActivity(biz, day, day), loadMarks(biz, day, day), loadStaff(biz),
      fetchAllExact("daily-stock", (a, b) => supabase.from("shop_stock_entries").select("id,quantity,expiry_date", { count: "exact" }).eq("business_id", biz).order("id").range(a, b)),
    ]);
    const status = staff.map((s) => attendanceFor(s.user_id, day, acts, marks as unknown as Mark[]).status);
    const inStock = stock.filter((s) => Number(s.quantity) > 0);
    return dailySummary({ day, entries, recoveries, billCount: acts.reduce((n, a) => n + a.bills, 0), present: status.filter((s) => s === "present").length, absent: status.filter((s) => s !== "present").length,
      lowStock: stock.length - inStock.length, expiringSoon: inStock.filter((s) => s.expiry_date && ["expired", "d30"].includes(expiryBand(s.expiry_date, day))).length });
  } });
  if (q.isPending) return <Loading />; if (q.error) return <LoadFailed onRetry={() => q.refetch()} />;
  const text = summaryText(q.data, shop.name, lang === "te" ? "te" : "en");
  return <div className="space-y-4">
    <label className="block space-y-1"><span className="font-semibold">{t(ui.day)}</span><input type="date" value={day} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} className={field} /></label>
    <pre className="whitespace-pre-wrap rounded-xl bg-secondary p-4 font-sans text-base">{text}</pre>
    <p className="text-sm">{t(ui.note)}</p>
    <div className="flex flex-wrap gap-2">
      <a href={waShareLink(text)} target="_blank" rel="noopener noreferrer" className={`${btn} inline-flex items-center`}>{t(ui.share)}</a>
      <button type="button" className={btn2} onClick={() => void navigator.clipboard?.writeText(text).then(() => setCopied(true))}>{t(ui.copy)}</button>
      {copied && <span role="status" className="self-center font-semibold text-primary">{t(ui.copied)}</span>}
    </div>
  </div>;
}
