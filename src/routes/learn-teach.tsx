import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { LearnTeach } from "@/components/learn-teach/learn-teach";

// Learn & Teach (owner, 30 Nov 2026): one page, a Learner door and a Teacher / sharer door. Public to browse; asking,
// announcing and answering need sign-in. Data: migration 20261130094117_learn_teach (lt_* functions only).
// Stays open in bot-only mode (lib/bot-only.ts KEPT_SECTIONS).
export const Route = createFileRoute("/learn-teach")({
  head: () => ({
    meta: [
      { title: "Learn & Teach — Fingertip" },
      {
        name: "description",
        content:
          "Music, dance, school lessons, crafts, sports and stories from people near you. Learners ask; teachers announce.",
      },
    ],
  }),
  component: LearnTeachPage,
});

function LearnTeachPage() {
  return (
    <SiteShell>
      <main className="min-h-screen bg-gradient-to-b from-indigo-50/60 via-rose-50/40 to-amber-50/60 px-4 py-5 text-slate-900">
        <div className="mx-auto max-w-2xl">
          <LearnTeach />
        </div>
      </main>
    </SiteShell>
  );
}
