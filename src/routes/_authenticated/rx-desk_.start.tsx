// Simple start: pick ONE problem, add ONE employee, give ONE task. Works for shops with no computer: every task is a
// phone photo or a few typed numbers; no billing software is needed.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { DeskShell, desk } from "@/components/rx-desk/desk-shell";
import { useLang } from "@/lib/i18n";
import { GOALS, TASK_KINDS, type GoalId } from "@/lib/rx-desk";

export const Route = createFileRoute("/_authenticated/rx-desk_/start")({
  head: () => ({ meta: [{ title: "Start — Rx Desk" }] }),
  component: StartPage,
});

function StartPage() {
  const { lang } = useLang();
  const [goal, setGoal] = useState<GoalId | null>(null);
  const g = GOALS.find((x) => x.id === goal);
  const first = g?.delegate[0];
  return (
    <DeskShell title={lang === "te" ? "ఒక సమస్యతో ప్రారంభించండి" : "Start with one problem"}>
      <ol className="space-y-4">
        <li className={`${desk.card} space-y-2`}>
          <p className="font-extrabold">1. {lang === "te" ? "మీ పెద్ద సమస్య ఏది?" : "What is your biggest problem?"}</p>
          <div className="grid grid-cols-2 gap-2">
            {GOALS.filter((x) => x.id !== "health").map((x) => (
              <button key={x.id} type="button" onClick={() => setGoal(x.id)} className={`${desk.btn} ${goal === x.id ? desk.green : desk.ghost} min-h-14 text-sm`}>{x.icon} {x.title[lang]}</button>
            ))}
          </div>
        </li>
        <li className={`${desk.card} space-y-2`}>
          <p className="font-extrabold">2. {lang === "te" ? "ఒక ఉద్యోగిని జోడించండి" : "Add one employee"}</p>
          <p className={`text-sm ${desk.soft}`}>{lang === "te" ? "వారు ఈమెయిల్‌తో ఒక్కసారి సైన్ ఇన్ కావాలి. తర్వాత ఇక్కడ జోడించండి." : "They sign in once with their email. Then add them here."}</p>
          <Link to="/rx-desk/staff-list" className={`${desk.btn} ${desk.ghost} w-full`}>👤 {lang === "te" ? "సిబ్బంది" : "Staff"}</Link>
        </li>
        <li className={`${desk.card} space-y-2 ${g ? "" : "opacity-60"}`}>
          <p className="font-extrabold">3. {lang === "te" ? "మొదటి పని ఇవ్వండి" : "Give the first task"}</p>
          {g && first ? (
            <>
              <p className="text-sm">{TASK_KINDS[first].title[lang]} — <span className={desk.soft}>{TASK_KINDS[first].how[lang]}</span></p>
              <Link to="/rx-desk/tasks" search={{ kind: first }} className={`${desk.btn} ${desk.green} w-full`}>＋ {lang === "te" ? "ఈ పని ఇవ్వండి" : "Give this task"}</Link>
            </>
          ) : <p className={`text-sm ${desk.soft}`}>{lang === "te" ? "ముందు సమస్య ఎంచుకోండి." : "Pick a problem first."}</p>}
        </li>
        <li className={`${desk.card} space-y-1`}>
          <p className="font-extrabold">4. {lang === "te" ? "సాయంత్రం చూడండి" : "Check it in the evening"}</p>
          <p className={`text-sm ${desk.soft}`}>{lang === "te" ? "వారు పంపినది చూసి “నిర్ధారించండి” నొక్కండి. అప్పుడే పని పూర్తైనట్లు." : "Look at what they sent and tap Verify. Only then does the work count."}</p>
        </li>
      </ol>
      <p className={`text-xs ${desk.soft}`}>{lang === "te" ? "కంప్యూటర్ అవసరం లేదు — ఫోన్ ఫోటో, కొన్ని సంఖ్యలు చాలు." : "No computer needed — a phone photo and a few numbers are enough."}</p>
    </DeskShell>
  );
}
