// Earlier chemist screens (owner, 6 Dec 2026): the previous Rx Desk home, kept and reachable from the About page.
import { createFileRoute, Link } from "@tanstack/react-router";
import { DeskShell, desk } from "@/components/rx-desk/desk-shell";
import { QuadrantGrid } from "@/components/rx-desk/quadrants";
import { useLang } from "@/lib/i18n";
import { deskUi } from "@/lib/rx-desk";

export const Route = createFileRoute("/_authenticated/rx-desk_/all")({
  head: () => ({ meta: [{ title: "Rx Desk — Rx Fingertip" }] }),
  component: AllPage,
});

function AllPage() {
  const { t } = useLang();
  return (
    <DeskShell>
      <QuadrantGrid />
      <section className="grid grid-cols-2 gap-3">
        <Link to="/rx-desk/tasks" className={`${desk.card} space-y-1`}><p className="font-extrabold">👥 {t(deskUi.tasks)}</p></Link>
        <Link to="/rx-desk/benefits" search={{}} className={`${desk.card} space-y-1`}><p className="font-extrabold">₹ {t(deskUi.benefits)}</p></Link>
      </section>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/rx-desk/tools" className={`${desk.btn} ${desk.ghost}`}>🧰 {t(deskUi.allTools)}</Link>
        <Link to="/rx-desk/start" className={`${desk.btn} ${desk.ghost}`}>🚀 {t(deskUi.start)}</Link>
      </div>
    </DeskShell>
  );
}
