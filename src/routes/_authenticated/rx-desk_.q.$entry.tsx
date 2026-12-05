// One of the eight entry points (Chemist AI master structure, 5 Dec 2026): the chemist's problems here (each opens the
// consultant) and every existing tool of this area. Tools not built yet are shown without a link.
import { createFileRoute, Link } from "@tanstack/react-router";
import { DeskShell, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { ConsultBar, SolutionRow } from "@/components/rx-desk/quadrants";
import { useLang } from "@/lib/i18n";
import { entryOf, problemsFor, quadrantOf } from "@/lib/chemist-quadrants";

export const Route = createFileRoute("/_authenticated/rx-desk_/q/$entry")({
  head: () => ({ meta: [{ title: "Rx Desk — Rx Fingertip" }] }),
  component: EntryPage,
});

function EntryPage() {
  const { entry: id } = Route.useParams();
  const { lang } = useLang();
  const { isAdmin } = useDeskShop(null);
  const e = entryOf(id);
  if (!e) return <DeskShell><Notice tone="bad" text={lang === "te" ? "ఈ విభాగం లేదు." : "No such area."} /></DeskShell>;
  const q = quadrantOf(e.quadrant)!;
  return (
    <DeskShell title={`${e.icon} ${e.title[lang]}`}>
      <p className="text-sm font-bold" style={{ color: "#8fb4e8" }}>{q.icon} {q.title[lang]}</p>
      <p className="text-base">{e.promise[lang]}</p>
      <section className="space-y-2">
        <h2 className={`text-sm font-bold uppercase tracking-wide ${desk.soft}`}>{lang === "te" ? "మీ ఇబ్బంది ఏది?" : "What troubles you?"}</h2>
        {problemsFor(e.id).map((x) => (
          <Link key={x.id} to={"/rx-desk/consult" as never} search={{ p: x.id } as never} className={`${desk.card} flex items-center justify-between gap-2 hover:border-[#2fbf71]`}>
            <span className="font-bold leading-tight">{x.title[lang]}</span>
            <span className="shrink-0 text-xs font-bold text-[#7fb2ff]">{lang === "te" ? "పరిష్కారాలు →" : "Ways out →"}</span>
          </Link>
        ))}
      </section>
      <ConsultBar canDelegate={isAdmin} />
      <section className="space-y-2">
        <h2 className={`text-sm font-bold uppercase tracking-wide ${desk.soft}`}>{lang === "te" ? "ఈ విభాగంలో సాధనాలు" : "Tools in this area"}</h2>
        {e.tools.map((tool) => <SolutionRow key={tool.title.en} tool={tool} isAdmin={isAdmin} />)}
      </section>
    </DeskShell>
  );
}
