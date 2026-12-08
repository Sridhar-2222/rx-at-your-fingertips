// Door A — ఉద్యోగాలు / పని కొరకు (roadmap version 1, owner "keep", 7 Dec 2026). The bot's Jobs button sends one
// signed-in link here (/go → /work/me). Every page under A is drawn from lib/roadmap.ts with ONE layout (RoadPage):
// /work/me = A, /work/me?p=A1 = Find jobs, /work/me?p=A1.1 = Regular jobs (the list itself) … Back always goes one
// level up, Home goes to A. Last-level pages that work here show their part of the old page (SeekerSection);
// others open their page or WhatsApp, or say "Coming soon" — never a dead button.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useJobsPage } from "@/components/jobs/use-jobs-page";
import { OpenFromWhatsApp, SeekerSection, type SeekerActions } from "@/components/jobs/job-pages";
import { MockInterview } from "@/components/jobs/mock-interview";
import { LeafAction, RoadPage } from "@/components/roadmap/road-page";
import { LoadFailed, Loading } from "@/components/net-status";
import { hj, problemOf } from "@/lib/hj-web";
import { findNode, isUnder, pathTo, type RoadNode } from "@/lib/roadmap";
import { chatLink } from "@/lib/role-shell";

const DOOR = "A";
type Search = { p?: string };

export const Route = createFileRoute("/_authenticated/work_/me")({
  head: () => ({ meta: [{ title: "ఉద్యోగాలు / పని కొరకు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#2f55c9" }] }),
  validateSearch: (s: Record<string, unknown>): Search => {
    const p = typeof s["p"] === "string" ? s["p"] : "";
    return p && p !== DOOR && isUnder(p, DOOR) && findNode(p) ? { p } : {};
  },
  component: Page,
});

function Page() {
  const { p } = Route.useSearch();
  const nav = useNavigate();
  const [help, setHelp] = useState(false);
  const { me, failed, reload } = useJobsPage();
  // Only pages under door A open here (checked again here, not only in validateSearch).
  const node = (p && isUnder(p, DOOR) ? findNode(p) : null) ?? findNode(DOOR)!;
  const go = (id: string) => void nav({ to: "/work/me", search: id === DOOR ? {} : { p: id } });
  const back = () => {
    const trail = pathTo(node.id) ?? [];
    const up = trail[trail.length - 2];
    if (!up || up.id === "0") window.location.href = chatLink("Hi"); // above A is the WhatsApp card
    else go(up.id);
  };
  const act: SeekerActions = {
    saveProfile: async (x) => { try { await hj.saveProfile(x); reload(); return null; } catch (e) { return problemOf(e); } },
    apply: async (code) => { try { return await hj.apply(code); } catch { return "failed"; } },
    answer: async (id, share) => { try { return await hj.answer(id, share); } catch { return false; } },
  };
  return (
    <RoadPage node={node} onOpen={(k: RoadNode) => go(k.id)} onBack={back} onHome={() => go(DOOR)}
      helpOpen={help} onHelp={() => setHelp((h) => !h)} chatWord="JOBS">
      {!node.kids && <Leaf node={node} me={me} failed={failed} reload={reload} act={act} go={go} />}
    </RoadPage>
  );
}

function Leaf({ node, me, failed, reload, act, go }: {
  node: RoadNode; me: ReturnType<typeof useJobsPage>["me"]; failed: boolean; reload: () => void; act: SeekerActions; go: (id: string) => void;
}) {
  const t = node.go ?? { kind: "soon" as const };
  if (t.kind === "here") {
    if (failed) return <LoadFailed onRetry={reload} />;
    if (!me) return <Loading />;
    if (!me.linked) return <OpenFromWhatsApp role="seeker" word="JOBS" />;
    return <SeekerSection view={t.view} me={me} act={act} onNeedResume={() => go("A2.1")} />;
  }
  if (t.kind === "app") return <MockInterview />;
  if (t.kind === "page") return <LeafAction node={node} href={t.to} />;
  if (t.kind === "chat") return <LeafAction node={node} href={chatLink(t.word)} />;
  if (t.kind === "node") return <LeafAction node={node} href={null} onNode={() => go(t.id)} />;
  return <LeafAction node={node} href={null} />;
}
