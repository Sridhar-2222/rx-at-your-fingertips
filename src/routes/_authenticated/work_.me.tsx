// Job seeker work page (owner, 6 Dec 2026: "our major function shifts to app" → app-page jobs). The bot's
// "ఉద్యోగం కావాలి" sends one signed-in link here (/go → /work/me). Resume, jobs and Apply all happen on this page.
import { createFileRoute } from "@tanstack/react-router";
import { useJobsPage } from "@/components/jobs/use-jobs-page";
import { OpenFromWhatsApp, SeekerPage } from "@/components/jobs/job-pages";
import { RoleShell } from "@/components/role/role-shell";
import { LoadFailed, Loading } from "@/components/net-status";
import { hj, problemOf } from "@/lib/hj-web";

export const Route = createFileRoute("/_authenticated/work_/me")({
  head: () => ({ meta: [{ title: "నాకు పని కావాలి" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#0f4d32" }] }),
  component: Page,
});

function Page() {
  const { me, failed, reload } = useJobsPage();
  return (
    <RoleShell role="seeker" title={{ te: "నాకు పని కావాలి", en: "I need a job" }}
      guide="మీ రెజ్యూమ్ సేవ్ చేసి, ఉద్యోగానికి అప్లై నొక్కండి.">
      {failed ? <LoadFailed onRetry={reload} /> : !me ? <Loading /> : !me.linked ? <OpenFromWhatsApp role="seeker" word="JOBS" /> : (
        <SeekerPage me={me} act={{
          saveProfile: async (p) => { try { await hj.saveProfile(p); reload(); return null; } catch (e) { return problemOf(e); } },
          apply: async (code) => { try { const r = await hj.apply(code); return r; } catch { return "failed"; } },
          answer: async (id, share) => { try { return await hj.answer(id, share); } catch { return false; } },
        }} />
      )}
    </RoleShell>
  );
}
