// Employer work page (owner, 6 Dec 2026: "Post a job" opens the page where the work is done, not chat typing).
// The bot's "ఉద్యోగం ఇవ్వాలి" sends one signed-in link here (/go → /work/hire): post, see applicants, shortlist, call.
import { createFileRoute } from "@tanstack/react-router";
import { useJobsPage } from "@/components/jobs/use-jobs-page";
import { HirePage, OpenFromWhatsApp } from "@/components/jobs/job-pages";
import { RoleShell } from "@/components/role/role-shell";
import { LoadFailed, Loading } from "@/components/net-status";
import { hj, problemOf } from "@/lib/hj-web";

export const Route = createFileRoute("/_authenticated/work_/hire")({
  head: () => ({ meta: [{ title: "పనివారు కావాలి" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#4b1f78" }] }),
  component: Page,
});

function Page() {
  const { me, failed, reload } = useJobsPage();
  return (
    <RoleShell role="employer" title={{ te: "పనివారు కావాలి", en: "I want to hire" }}
      guide="ఉద్యోగం పెట్టండి. అప్లై చేసినవారిని చూసి షార్ట్‌లిస్ట్ చేయండి.">
      {failed ? <LoadFailed onRetry={reload} /> : !me ? <Loading /> : !me.linked ? <OpenFromWhatsApp role="employer" word="POST JOB" /> : (
        <HirePage me={me} act={{
          postJob: async (j) => { try { await hj.postJob(j); reload(); return null; } catch (e) { return problemOf(e); } },
          closeJob: async (code) => { try { return await hj.closeJob(code); } catch { return false; } },
          applicants: (code) => hj.applicants(code),
          shortlist: async (id) => { try { return await hj.shortlist(id); } catch { return false; } },
        }} />
      )}
    </RoleShell>
  );
}
