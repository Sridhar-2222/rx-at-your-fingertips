// One owner goal: what it promises, the EXISTING screens that do it, and the work that can be handed to staff.
import { createFileRoute, Link } from "@tanstack/react-router";
import { DeskShell, desk, Notice } from "@/components/rx-desk/desk-shell";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { useLang } from "@/lib/i18n";
import { deskUi, goalOf, TASK_KINDS } from "@/lib/rx-desk";

export const Route = createFileRoute("/_authenticated/rx-desk_/goal/$goal")({
  head: () => ({ meta: [{ title: "Rx Desk goal — Rx Fingertip" }] }),
  component: GoalPage,
});

function GoalPage() {
  const { goal: id } = Route.useParams();
  const { lang, t } = useLang();
  const goal = goalOf(id);
  if (!goal) return <DeskShell><Notice tone="bad" text={lang === "te" ? "ఈ లక్ష్యం లేదు." : "No such goal."} /></DeskShell>;
  return (
    <DeskShell title={`${goal.icon} ${goal.title[lang]}`}>
      <p className="text-lg">{t(goal.promise)}</p>
      <section className="space-y-2">
        <h2 className={`text-sm font-bold uppercase tracking-wide ${desk.soft}`}>{lang === "te" ? "మీరే చేయండి" : "Do it yourself"}</h2>
        {goal.tools.map((tool) => "to" in tool ? (
          <ToolLink key={tool.to} to={tool.to} className={`${desk.card} block space-y-1 hover:border-[#2fbf71]`}>
            <p className="font-extrabold">{tool.title[lang]} →</p>
            <p className={`text-sm ${desk.soft}`}>{tool.does[lang]}</p>
          </ToolLink>
        ) : (
          <div key={tool.title.en} className={`${desk.card} space-y-1 opacity-60`}>
            <p className="font-extrabold">{tool.title[lang]} <span className="text-xs">({t(deskUi.notBuilt)})</span></p>
            <p className={`text-sm ${desk.soft}`}>{tool.does[lang]}</p>
          </div>
        ))}
      </section>
      <section className="space-y-2">
        <h2 className={`text-sm font-bold uppercase tracking-wide ${desk.soft}`}>{lang === "te" ? "సిబ్బందికి అప్పగించండి" : "Hand it to staff"}</h2>
        {goal.delegate.map((k) => (
          <Link key={k} to="/rx-desk/tasks" search={{ kind: k }} className={`${desk.card} flex items-center justify-between gap-2 hover:border-[#2fbf71]`}>
            <span>
              <span className="block font-bold">{TASK_KINDS[k].title[lang]}</span>
              <span className={`block text-xs ${desk.soft}`}>{TASK_KINDS[k].how[lang]}</span>
            </span>
            <span className="text-[#2fbf71]">＋</span>
          </Link>
        ))}
      </section>
    </DeskShell>
  );
}
