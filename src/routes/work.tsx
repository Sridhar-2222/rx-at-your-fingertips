import { createFileRoute } from "@tanstack/react-router";
// Bharosa AI work home: the screen the bot's Jobs button opens. Dark, Telugu first. Only live tiles are active;
// /work?demo=1 also shows the planned ones, inert and marked, so the owner can see the whole plan on a phone.
import { useEffect, useState } from "react";
import { COMMON, DOORS, PILLARS, TABS, visible, type NavItem } from "@/lib/work-nav";
import { chatLink } from "@/lib/role-shell";

export const Route = createFileRoute("/work")({
  head: () => ({ meta: [{ title: "భరోసే AI" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#15181d" }] }),
  component: WorkHome,
});

const tile = "flex min-h-20 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#1f242b] p-3 text-center font-bold text-white";

function Tile({ item, big }: { item: NavItem; big?: boolean }) {
  const inner = (
    <>
      <span className={big ? "text-2xl" : "text-lg"}>{item.te}</span>
      <span className="text-xs font-semibold text-white/60">{item.sub ?? item.en}</span>
      {item.status === "planned" && <span className="mt-1 rounded bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">త్వరలో</span>}
    </>
  );
  if (item.status === "planned") return <div className={`${tile} opacity-60 ${big ? "min-h-28" : ""}`} aria-disabled="true">{inner}</div>;
  return <a href={item.href} className={`${tile} ${big ? "min-h-28 border-amber-400" : ""}`}>{inner}</a>;
}

function WorkHome() {
  const [demo, setDemo] = useState(false);
  useEffect(() => { document.documentElement.lang = "te"; setDemo(new URLSearchParams(window.location.search).get("demo") === "1"); }, []);
  const common = visible(COMMON, demo), pillars = visible(PILLARS, demo), tabs = visible(TABS, demo);
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-[#15181d] text-white">
      <header className="flex items-center justify-between px-4 pb-2 pt-4">
        <h1 className="text-2xl font-bold">భరోసే AI</h1>
        <a href={chatLink("JOBS")} className="flex min-h-11 items-center rounded-full bg-[#25a35a] px-4 text-sm font-bold">WhatsApp</a>
      </header>
      <div className="flex flex-1 flex-col gap-3 p-4">
        {common.length > 0 && <div className="grid grid-cols-2 gap-3">{common.map((i) => <Tile key={i.id} item={i} />)}</div>}
        <p className="text-sm font-semibold text-white/60">ఉద్యోగాలు · Jobs</p>
        <div className="grid grid-cols-2 gap-3">{DOORS.map((i) => <Tile key={i.id} item={i} big />)}</div>
        {pillars.length > 0 && <div className="grid grid-cols-2 gap-3">{pillars.map((i) => <Tile key={i.id} item={i} />)}</div>}
        <p className="text-sm text-white/60">అత్యవసర వైద్యం: 108 కి కాల్ చేయండి · ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి</p>
        {demo && <p className="rounded-xl bg-amber-400/15 p-3 text-sm text-amber-200">డెమో మోడ్: "త్వరలో" గుర్తు ఉన్నవి ఇంకా నిర్మించలేదు. అవి నొక్కినా ఏమీ జరగదు.</p>}
      </div>
      <nav className="sticky bottom-0 flex border-t border-white/10 bg-[#1d2229]" aria-label="Navigation">
        {tabs.map((t) => t.status === "planned"
          ? <span key={t.id} className="flex-1 py-3 text-center text-xs text-white/40" aria-disabled="true">{t.te}</span>
          : <a key={t.id} href={t.href} className={`flex-1 py-3 text-center text-xs font-semibold ${t.id === "home" ? "text-amber-400" : "text-white/70"}`}>{t.te}</a>)}
      </nav>
    </main>
  );
}
