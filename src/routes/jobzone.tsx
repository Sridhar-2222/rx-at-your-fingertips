import { createFileRoute } from "@tanstack/react-router";
// Jobs (owner job card, 2 Dec 2026): two doors — I want work (job seeker, dark green + lime) and I need workers
// (employer, purple + orange). Each door is its own home with its own tiles.
import { useEffect } from "react";
import { Person } from "@/components/role/art";
import { SWITCH_ROLE, THEMES, chatLink } from "@/lib/role-shell";

export const Route = createFileRoute("/jobzone")({
  head: () => ({ meta: [{ title: "ఉద్యోగాలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: JobsDoors,
});

function JobsDoors() {
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  const s = THEMES.seeker, e = THEMES.employer;
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col gap-4 bg-[#f6f6f2] p-4">
      <nav className="flex items-center gap-2" aria-label="Navigation">
        <a href={SWITCH_ROLE} className="flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-bold">పాత్ర మార్చు · Switch role</a>
        <a href={chatLink("JOBS")} className="ml-auto flex min-h-11 items-center rounded-full px-4 text-sm font-bold text-white" style={{ background: "#25a35a" }}>WhatsApp</a>
      </nav>
      <h1 className="text-3xl font-bold">ఉద్యోగాలు <span className="text-lg font-semibold opacity-70">Jobs</span></h1>
      <a href={chatLink("నాకు పని కావాలి")} className="flex items-center gap-3 rounded-[28px] p-5 text-white shadow-sm" style={{ background: s.band }}>
        <Person gesture="wave" className="h-28 w-28 flex-none" shirt={s.accent} />
        <span><b className="block text-3xl leading-tight">నాకు పని కావాలి</b><span className="text-lg" style={{ color: s.accent }}>I want work</span></span>
      </a>
      <a href="/jobzone/employer" className="flex items-center gap-3 rounded-[28px] p-5 text-white shadow-sm" style={{ background: e.band }}>
        <Person gesture="handshake" className="h-28 w-28 flex-none" shirt={e.accent} skin="#d9a477" />
        <span><b className="block text-3xl leading-tight">పనివారు కావాలి</b><span className="text-lg" style={{ color: e.accent }}>I need workers</span></span>
      </a>
      <p className="rounded-2xl bg-amber-50 p-3 text-sm font-semibold">ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి · Never pay money for a job</p>
    </main>
  );
}
