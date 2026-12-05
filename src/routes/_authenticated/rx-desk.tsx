// Rx Desk home (job card 4 Dec 2026). Owner/admin: voice assistant, six goal buttons, today's top lines, staff work.
// Staff: only their own assigned work (RLS: rxd_tasks rows where assigned_to = them) and simple actions.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { StaffTaskCard } from "@/components/rx-desk/task-cards";
import { ToolLink, VoiceBar } from "@/components/rx-desk/voice-bar";
import { AiDoors } from "@/components/rx-desk/ai-parts";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { boardGroups, deskUi, GOALS } from "@/lib/rx-desk";
import { isSetupMissing, loadBriefing, loadTasks } from "@/lib/rx-desk-data";

export const Route = createFileRoute("/_authenticated/rx-desk")({
  head: () => ({ meta: [{ title: "Rx Desk — Rx Fingertip" }, { name: "description", content: "The chemist owner's six goals, staff work and today's briefing on one screen." }] }),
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
          {isAdmin ? <OwnerHome business={shop.business_id} shopName={shop.businesses?.legal_name ?? ""} /> : <StaffHome business={shop.business_id} />}
        </>
      )}
    </DeskShell>
  );
}

function OwnerHome({ business, shopName }: { business: string; shopName: string }) {
  const { lang, t } = useLang();
  const brief = useQuery({ queryKey: ["rxd-brief", business], queryFn: () => loadBriefing(business, shopName, true), staleTime: 60_000 });
  const next = brief.data?.sections.find((s) => s.id === "next")?.lines ?? [];
  const g = brief.data?.tasks ? boardGroups(brief.data.tasks) : null;
  return (
    <>
      <h1 className="text-2xl font-extrabold">{t(deskUi.hello)}</h1>
      <AiDoors />
      <VoiceBar canDelegate />
      <section className="grid grid-cols-2 gap-3" aria-label="Goals">
        {GOALS.map((goal) => (
          <Link key={goal.id} to="/rx-desk/goal/$goal" params={{ goal: goal.id }} className={`${desk.card} flex min-h-28 flex-col justify-between gap-2 transition hover:border-[#2fbf71]`}>
            <span className="text-2xl" aria-hidden>{goal.icon}</span>
            <span className="text-base font-extrabold leading-tight">{goal.title[lang]}</span>
            <span className={`text-xs ${desk.soft}`}>{goal.title[lang === "te" ? "en" : "te"]}</span>
          </Link>
        ))}
      </section>

      <section className={`${desk.card} space-y-2`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">{t(deskUi.brief)}</h2>
          <Link to="/rx-desk/brief" className="text-sm font-bold text-[#2fbf71]">{lang === "te" ? "పూర్తిగా →" : "Full →"}</Link>
        </div>
        {brief.isLoading ? <Loading /> : brief.error ? <LoadFailed onRetry={() => brief.refetch()} /> : next.length ? (
          <ul className="space-y-2">{next.map((l, i) => (
            <li key={i}>{l.to ? <ToolLink to={l.to} className={`block rounded-lg bg-[#0b110f] px-3 py-2 text-sm ${l.level === "must" ? desk.must : desk.should}`}>{l.text[lang]}</ToolLink> : <p className="text-sm">{l.text[lang]}</p>}</li>
          ))}</ul>
        ) : <p className={`text-sm ${desk.soft}`}>{lang === "te" ? "ఈరోజు అత్యవసరం ఏమీ లేదు." : "Nothing urgent today."}</p>}
        {brief.data?.unread.length ? <p className={`text-xs ${desk.soft}`}>{t(deskUi.couldNotRead)}: {brief.data.unread.map((u) => u[lang]).join(", ")}</p> : null}
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Link to="/rx-desk/tasks" className={`${desk.card} space-y-1`}>
          <p className="font-extrabold">👥 {t(deskUi.tasks)}</p>
          <p className={`text-sm ${desk.soft}`}>{g ? `${g.exceptions.length + g.toVerify.length} ${lang === "te" ? "చూడాలి" : "to check"} · ${g.overdue.length} ${lang === "te" ? "ఆలస్యం" : "late"}` : brief.isLoading ? "…" : t({ en: "Not switched on yet", te: "ఇంకా ప్రారంభించలేదు" })}</p>
        </Link>
        <Link to="/rx-desk/benefits" search={{}} className={`${desk.card} space-y-1`}>
          <p className="font-extrabold">₹ {t(deskUi.benefits)}</p>
          <p className={`text-sm ${desk.soft}`}>{lang === "te" ? "అంచనా, నిజమైనవి వేర్వేరుగా" : "Estimated and realised, apart"}</p>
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
      <p className={`text-sm ${desk.soft}`}>{t(deskUi.staffOnlyAssigned)}</p>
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
        <p className={`text-xs ${desk.soft}`}>{lang === "te" ? "ఈ స్క్రీన్లు మీ షాప్ అనుమతులనే పాటిస్తాయి." : "These screens follow your shop permissions."}</p>
      </section>
      <Link to="/talk" className={`${desk.btn} ${desk.green} w-full`}>🎙️ {lang === "te" ? "AI ని అడగండి (మాట్లాడి)" : "Ask AI (speak)"}</Link>
    </>
  );
}
