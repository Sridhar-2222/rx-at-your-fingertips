// Rx Desk home (job card 4 Dec 2026; restructured 5 Dec 2026 "CHEMIST AI MASTER RESTRUCTURING"). Owner/admin: the AI business
// consultant, four quadrants with eight entries, today's top lines, staff work. The six goal pages stay (All tools).
// Staff: only their own assigned work (RLS: rxd_tasks rows where assigned_to = them) and simple actions.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { StaffTaskCard } from "@/components/rx-desk/task-cards";
import { ConsultBar, QuadrantGrid } from "@/components/rx-desk/quadrants";
import { AiDoors } from "@/components/rx-desk/ai-parts";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { deskUi } from "@/lib/rx-desk";
import { isSetupMissing, loadTasks } from "@/lib/rx-desk-data";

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
          {isAdmin ? <OwnerHome /> : <StaffHome business={shop.business_id} />}
        </>
      )}
    </DeskShell>
  );
}

function OwnerHome() {
  const { t } = useLang();
  return (
    <>
      <h1 className="text-2xl font-extrabold">{t(deskUi.hello)}</h1>
      {/* Chemist AI master structure (owner, 5 Dec 2026): one consultant, four quadrants, eight entries. */}
      <ConsultBar canDelegate />
      <QuadrantGrid />

      <section className="grid grid-cols-2 gap-3">
        <Link to="/rx-desk/tasks" className={`${desk.card} space-y-1`}>
          <p className="font-extrabold">👥 {t(deskUi.tasks)}</p>
        </Link>
        <Link to="/rx-desk/benefits" search={{}} className={`${desk.card} space-y-1`}>
          <p className="font-extrabold">₹ {t(deskUi.benefits)}</p>
        </Link>
      </section>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/rx-desk/tools" className={`${desk.btn} ${desk.ghost}`}>🧰 {t(deskUi.allTools)}</Link>
        <Link to="/rx-desk/start" className={`${desk.btn} ${desk.ghost}`}>🚀 {t(deskUi.start)}</Link>
      </div>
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
