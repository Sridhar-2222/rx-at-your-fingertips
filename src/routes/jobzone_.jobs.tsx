import { createFileRoute } from "@tanstack/react-router";
// Nearby jobs: the public open-jobs list (hj_web_open_jobs, no employer numbers). Filter by place or by "my skills"
// (kept on this phone). Applying happens in the WhatsApp chat ("APPLY JB-n").
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loading, LoadFailed } from "@/components/net-status";
import { RoleShell } from "@/components/role/role-shell";
import { THEMES } from "@/lib/role-shell";
import { applyLink, cleanJobs, jobMatches, type OpenJob } from "@/lib/jobzone-screen";
import { BOOK_KEYS, readBook } from "@/lib/phone-books";

export const Route = createFileRoute("/jobzone_/jobs")({
  head: () => ({ meta: [{ title: "దగ్గర్లో ఉద్యోగాలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});

function Page() {
  const th = THEMES.seeker;
  const [jobs, setJobs] = useState<OpenJob[] | null>(null);
  const [err, setErr] = useState(false);
  const [q, setQ] = useState("");
  const [mine, setMine] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const load = async () => {
    setErr(false); setJobs(null);
    const { data, error } = await (supabase as unknown as { rpc: (f: string) => Promise<{ data: unknown; error: unknown }> }).rpc("hj_web_open_jobs");
    if (error) { setErr(true); return; } setJobs(cleanJobs(data));
  };
  useEffect(() => { setSkills(readBook<string[]>(BOOK_KEYS.skills, [])); void load(); }, []);
  const shown = useMemo(() => (jobs ?? []).filter((j) => jobMatches(j, q.trim() ? q.trim().split(/\s+/) : [])).filter((j) => !mine || jobMatches(j, skills)), [jobs, q, mine, skills]);
  return (
    <RoleShell role="seeker" title={{ te: "దగ్గర్లో ఉద్యోగాలు", en: "Nearby jobs" }} guide="ఊరి పేరు రాసి వెతకండి. దరఖాస్తు నొక్కితే WhatsApp లో అప్లై అవుతుంది.">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ఊరు లేదా పని · Town or work" aria-label="Search" className="min-h-14 w-full rounded-2xl border-2 border-black/10 bg-white px-4 text-lg" />
      {skills.length > 0 && (
        <label className="flex min-h-12 items-center gap-3 rounded-2xl bg-white px-4 font-semibold"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} className="h-6 w-6" />నా నైపుణ్యాలకు సరిపోయేవి · Match my skills</label>
      )}
      {err && <LoadFailed onRetry={() => void load()} />}
      {jobs === null && !err && <Loading />}
      {jobs && shown.length === 0 && <p className="rounded-2xl bg-white p-4 text-lg">ఇప్పుడు సరిపోయే ఉద్యోగాలు లేవు · No matching jobs right now</p>}
      {shown.map((j) => (
        <section key={j.code} className="space-y-2 rounded-3xl bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xl font-bold leading-tight">{j.title}</p>
            <span className="rounded-lg px-2 py-0.5 text-xs font-bold" style={{ background: "#e6f4d8" }}>{j.code}</span>
          </div>
          <p className="text-base">{[j.place, j.pay && `జీతం ${j.pay}`].filter(Boolean).join(" · ")}</p>
          {j.note && <p className="text-sm opacity-80">{j.note}</p>}
          <a className="flex min-h-14 items-center justify-center rounded-2xl text-lg font-bold" style={{ background: th.accent, color: th.accentText }} href={applyLink(j.code) ?? "#"}>దరఖాస్తు · Apply in WhatsApp</a>
        </section>
      ))}
      <p className="rounded-2xl bg-amber-50 p-3 text-sm font-semibold">ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి · Never pay money for a job. ఎంపికైన తర్వాత, మీ అనుమతితోనే నంబర్ · Your number is shared only after shortlist, with your OK.</p>
    </RoleShell>
  );
}
