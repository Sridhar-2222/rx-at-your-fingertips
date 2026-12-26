// Rx Desk home (job card 4 Dec 2026; restructured 5 Dec 2026 "CHEMIST AI MASTER RESTRUCTURING"). Owner/admin: the AI business
// consultant, four quadrants with eight entries, today's top lines, staff work. The six goal pages stay (All tools).
// Staff: only their own assigned work (RLS: rxd_tasks rows where assigned_to = them) and simple actions.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { StaffTaskCard } from "@/components/rx-desk/task-cards";
import { ConsultBar } from "@/components/rx-desk/quadrants";
import { TierButtons } from "@/components/rx-desk/tier-buttons";
import { HOME_BUTTONS } from "@/lib/two-tier";
import { AiDoors } from "@/components/rx-desk/ai-parts";
import { ShopAlertsButton } from "@/components/rx-desk/shop-alerts";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { deskUi } from "@/lib/rx-desk";
import { isSetupMissing, loadTasks } from "@/lib/rx-desk-data";
import { supabase } from "@/integrations/supabase/client";
import { patientConnectCounts, psUi, requestsThisWeek } from "@/lib/patient-shops";

export const Route = createFileRoute("/_authenticated/rx-desk")({
  head: () => ({ meta: [{ title: "Rx Desk — Rx Fingertip" }, { name: "description", content: "The chemist owner's business consultant, four areas of the shop, staff work and today's briefing on one screen." }] }),
  component: RxDeskHome,
});

function RxDeskHome() {
  const { t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop, isAdmin } = useDeskShop(picked);
  return (
    <DeskShell back={false}>
      {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => shops.refetch()} /> : !shop ? (
        <div className={`${desk.card} space-y-3`}>
          <p className="text-lg font-bold">{t(deskUi.noShop)}</p>
          <Link to="/pharmacy" className={`${desk.btn} ${desk.green}`}>{t({ en: "Set up my shop", te: "నా షాప్ సెటప్" })}</Link>
        </div>
      ) : (
        <>
          <DeskShopPicker list={list} value={shop.business_id} onChange={setPicked} />
          <PatientConnectTile business={shop.business_id} />
          <ShopAlertsButton />
          {isAdmin ? <OwnerHome /> : <StaffHome business={shop.business_id} />}
        </>
      )}
    </DeskShell>
  );
}

/** Patient Connect first (issue #682 Stage 1.2): one tap to the patients' medicine requests, with how many wait for an answer. */
function PatientConnectTile({ business }: { business: string }) {
  const { lang, t } = useLang();
  const q = useQuery({
    queryKey: ["shop-preorders", business],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_shop_preorders", { p_business: business });
      if (error) throw error;
      return data ?? [];
    },
  });
  const n = q.data ? patientConnectCounts(q.data) : null;
  // One loop (owner, Approve G): the one number to watch, requests this week.
  const week = q.data ? requestsThisWeek(q.data) : null;
  const te = lang === "te";
  return (
    <Link to="/patient-orders" className={`${desk.card} flex items-center gap-3 border-2 border-[#2fbf71] transition hover:bg-[#2fbf71]/10`}>
      <span className="text-4xl" aria-hidden>📲</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-extrabold">{te ? "పేషెంట్ కనెక్ట్" : "Patient Connect"}</span>
        <span className="block text-sm">
          {n === null ? (te ? "పేషెంట్ల మందుల అభ్యర్థనలు" : "Patients' medicine requests")
            : n.waiting > 0 ? (te ? `${n.waiting} జవాబు కోసం వేచి ఉన్నాయి` : `${n.waiting} waiting for your answer`)
            : n.arranging > 0 ? (te ? `${n.arranging} తెప్పిస్తున్నారు` : `${n.arranging} being arranged`)
            : (te ? "కొత్త అభ్యర్థనలు లేవు" : "No new requests")}
        </span>
        {week !== null && (
          <span className="block text-sm font-bold text-[#2fbf71]">{t(psUi.weekAsked).replace("{n}", String(week))}</span>
        )}
      </span>
      {n !== null && n.waiting > 0 && <span className="rounded-full bg-[#d9773a] px-3 py-1 text-lg font-extrabold text-white">{n.waiting}</span>}
    </Link>
  );
}

function OwnerHome() {
  return (
    <>
      <TierButtons items={HOME_BUTTONS} first />
      <ConsultBar canDelegate />
    </>
  );
}

function StaffHome({ business }: { business: string }) {
  const { lang, t } = useLang();
  const tasks = useQuery({ queryKey: ["rxd-tasks", business], queryFn: () => loadTasks(business) });
  const mine = (tasks.data ?? []).filter((x) => x.status !== "cancelled" && x.status !== "completed" && x.status !== "verified");
  return (
    <>
      <h1 className="text-2xl font-extrabold">{t(deskUi.myWork)}</h1>
      <AiDoors />
      {tasks.isLoading ? <Loading /> : tasks.error ? (isSetupMissing(tasks.error) ? <Notice tone="warn" text={t(deskUi.notOn)} /> : <LoadFailed onRetry={() => tasks.refetch()} />) : mine.length ? (
        <div className="space-y-3">{mine.map((x) => <StaffTaskCard key={x.id} task={x} />)}</div>
      ) : <div className={desk.card}><p className="font-semibold">{lang === "te" ? "ఇప్పుడు మీకు పని ఏమీ లేదు. 👍" : "No work for you right now. 👍"}</p></div>}
      <section className={`${desk.card} space-y-2`}>
        <h2 className="font-extrabold">{lang === "te" ? "త్వరిత పనులు" : "Quick actions"}</h2>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <Link to="/shortages" className={`${desk.btn} ${desk.ghost}`}>📒 {lang === "te" ? "కొరత పుస్తకం" : "Shortage book"}</Link>
          <Link to="/shop-stock" className={`${desk.btn} ${desk.ghost}`}>🔎 {lang === "te" ? "మందు ఉందా" : "Is it in stock"}</Link>
          <Link to="/purchase-invoice" className={`${desk.btn} ${desk.ghost}`}>🧾 {lang === "te" ? "బిల్లు ఫోటో" : "Invoice photo"}</Link>
          <Link to="/stock-records" className={`${desk.btn} ${desk.ghost}`}>📦 {lang === "te" ? "స్టాక్ రికార్డులు" : "Stock records"}</Link>
        </div>
      </section>
      <Link to="/talk" className={`${desk.btn} ${desk.green} w-full`}>🎙️ {lang === "te" ? "AI ని అడగండి (మాట్లాడి)" : "Ask AI (speak)"}</Link>
    </>
  );
}
