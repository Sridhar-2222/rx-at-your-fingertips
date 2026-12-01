import { createFileRoute } from "@tanstack/react-router";
// Jobs screen (contract #507): open jobs for everyone; apply, resume and post all continue in the WhatsApp chat.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { POST_LINK, RESUME_LINK, applyLink, cleanJobs, type OpenJob } from "@/lib/jobzone-screen";

export const Route = createFileRoute("/jobzone")({
  head: () => ({ meta: [{ title: "ఉద్యోగాలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: JobsPage,
});
function JobsPage() {
  const [jobs, setJobs] = useState<OpenJob[] | null>(null); const [err, setErr] = useState(false);
  const load = async () => {
    setErr(false);
    const { data, error } = await (supabase as unknown as { rpc: (f: string) => Promise<{ data: unknown; error: unknown }> }).rpc("hj_web_open_jobs");
    if (error) { setErr(true); return; } setJobs(cleanJobs(data));
  };
  useEffect(() => { document.documentElement.lang = "te"; void load(); }, []);
  const big = "block rounded-xl p-3 text-center text-lg font-semibold";
  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">ఉద్యోగాలు</h1>
      <a className={`${big} bg-green-700 text-white`} href={RESUME_LINK}>నా రెజ్యూమె పంపండి</a>
      <a className={`${big} border`} href={POST_LINK}>ఉద్యోగం ఇవ్వండి</a>
      {err && <p role="status">లోడ్ కాలేదు. <button type="button" className="underline" onClick={() => void load()}>మళ్ళీ ప్రయత్నించండి</button></p>}
      {jobs === null && !err && <p>లోడ్ అవుతోంది…</p>}
      {jobs?.length === 0 && <p>ఇప్పుడు ఖాళీలు లేవు.</p>}
      {jobs?.map((j) => (
        <section key={j.code} className="space-y-1 rounded-2xl border p-3">
          <p className="text-lg font-semibold">{j.title}</p>
          <p>{[j.place, j.pay && `జీతం ${j.pay}`].filter(Boolean).join(" · ")}</p>
          {j.note && <p className="text-sm">{j.note}</p>}
          <a className="block rounded-lg border p-2 text-center font-semibold" href={applyLink(j.code) ?? "#"}>WhatsApp లో దరఖాస్తు ({j.code})</a>
        </section>))}
      <p className="text-xs">జీతం ముందు డబ్బు అడిగే ఉద్యోగాలకు స్పందించకండి. ఫోన్ నంబర్ ఎంపికైన తర్వాత, మీ అనుమతితో మాత్రమే.</p>
    </main>
  );
}
