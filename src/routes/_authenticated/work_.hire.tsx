// Direct Jobs actions for the existing Work screens. No new tables or identity system.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useJobsPage } from "@/components/jobs/use-jobs-page";
import { HirePage, SeekerSection, OpenFromWhatsApp, type SeekerView, type SeekerActions } from "@/components/jobs/job-pages";
import { RoleShell } from "@/components/role/role-shell";
import { LoadFailed, Loading } from "@/components/net-status";
import { hj, problemOf, type HjProfile } from "@/lib/hj-web";
import { parseJobWorkSearch, resumeText } from "@/lib/jobs-business-actions";

export const Route = createFileRoute("/_authenticated/work_/hire")({
  validateSearch: parseJobWorkSearch,
  head: () => ({ meta: [{ title: "భరోసే Jobs" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#4b1f78" }] }),
  component: Page,
});

const seekerTitles: Record<SeekerView | "download", { te: string; en: string }> = {
  jobs: { te: "ఉద్యోగ అవకాశాలు", en: "Find jobs" },
  resume: { te: "నా రెస్యూమ్", en: "My resume" },
  code: { te: "నా అభ్యర్థి కోడ్", en: "My candidate code" },
  applied: { te: "నా దరఖాస్తులు", en: "My applications" },
  shortlisted: { te: "షార్ట్‌లిస్ట్", en: "Shortlisted" },
  download: { te: "రెస్యూమ్ డౌన్‌లోడ్", en: "Download resume" },
};

function DownloadResume({ profile, onCreate }: { profile?: HjProfile | undefined; onCreate: () => void }) {
  function download() {
    if (!profile) return;
    const url = URL.createObjectURL(new Blob(["\\uFEFF", resumeText(profile)], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "Bharose-Resume.txt";
    document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="space-y-3 rounded-2xl bg-white p-4">
    {profile ? <><pre className="whitespace-pre-wrap break-words font-sans text-sm">{resumeText(profile)}</pre>
      <button type="button" onClick={download} className="min-h-12 w-full rounded-xl bg-[#2159a2] px-4 font-bold text-white">డౌన్‌లోడ్ (TXT)</button></> :
      <><p>ముందు మీ రెస్యూమ్ తయారు చేయండి.</p><button type="button" onClick={onCreate} className="min-h-12 w-full rounded-xl bg-[#2159a2] px-4 font-bold text-white">రెస్యూమ్ తయారు చేయండి</button></>}
  </section>;
}

function Page() {
  const { me, failed, reload } = useJobsPage();
  const search = Route.useSearch();
  const nav = useNavigate();
  const seeker = search.role === "seeker";
  const sView = seeker ? (search.view as SeekerView | "download") : "jobs";
  const goResume = () => void nav({ to: "/work/hire", search: { role: "seeker", view: "resume" } });
  const act: SeekerActions = {
    saveProfile: async (p) => { try { await hj.saveProfile(p); reload(); return null; } catch (e) { return problemOf(e); } },
    apply: async (code) => { try { const result = await hj.apply(code); reload(); return result; } catch { return "failed"; } },
    answer: async (id, share) => { try { const result = await hj.answer(id, share); reload(); return result; } catch { return false; } },
  };
  const title = seeker ? seekerTitles[sView] : search.view === "post" ? { te: "ఉద్యోగం పెట్టండి", en: "Post a job" } : search.view === "posted" ? { te: "నా ఉద్యోగాలు", en: "My jobs and applicants" } : { te: "పనివారు కావాలి", en: "I want to hire" };
  return <RoleShell key={seeker ? "seeker" : "employer"} role={seeker ? "seeker" : "employer"} title={title}
    guide={seeker ? "మీ వివరాలు నమోదు చేయండి. ఉద్యోగాలు చూసి దరఖాస్తు చేయండి." : "ఉద్యోగం పెట్టండి. అప్లై చేసినవారిని చూసి షార్ట్‌లిస్ట్ చేయండి."}
    homeHref={seeker || search.view ? "/work?s=02" : undefined} backHref={seeker ? "/work?s=03" : search.view ? "/work?s=07" : undefined}>
    {failed ? <LoadFailed onRetry={reload} /> : !me ? <Loading /> : !me.linked ? <OpenFromWhatsApp role={seeker ? "seeker" : "employer"} word={seeker ? "ఉద్యోగం కావాలి" : "POST JOB"} /> : seeker ? (
      sView === "download" ? <DownloadResume profile={me.profile?.profile} onCreate={goResume} /> :
        <section className="rounded-3xl bg-white p-4"><SeekerSection key={sView} view={sView} me={me} act={act} onNeedResume={goResume} /></section>
    ) : <HirePage me={me} mode={search.view === "post" || search.view === "posted" ? search.view : "all"} act={{
      postJob: async (j) => { try { await hj.postJob(j); reload(); return null; } catch (e) { return problemOf(e); } },
      closeJob: async (code) => { try { return await hj.closeJob(code); } catch { return false; } },
      applicants: (code) => hj.applicants(code),
      shortlist: async (id) => { try { return await hj.shortlist(id); } catch { return false; } },
    }} />}
  </RoleShell>;
}
