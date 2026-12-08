import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { TrainHome } from "@/components/biz-exec/train-centre";
// 🟩 BX AI Training Centre: the signed-in owner's businesses (owner "build it", 7 Dec 2026).
export const Route = createFileRoute("/_authenticated/biz-exec")({
  head: () => ({ meta: [{ title: "AI Training Centre — Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <SiteShell>
      <main className="mx-auto max-w-md space-y-3 p-4"><BackHome /><TrainHome /></main>
    </SiteShell>
  ),
});
