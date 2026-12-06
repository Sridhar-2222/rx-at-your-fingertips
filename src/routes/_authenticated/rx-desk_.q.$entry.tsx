// One of the eight entry points (Chemist AI master structure, 5 Dec 2026): the chemist's problems here (each opens the
// consultant) and every existing tool of this area. Tools not built yet are shown without a link.
import { createFileRoute, Link } from "@tanstack/react-router";
import { DeskShell, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { SolutionRow } from "@/components/rx-desk/quadrants";
import { useLang } from "@/lib/i18n";
import { entryOf, problemsFor } from "@/lib/chemist-quadrants";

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
  // The two "support" entries are one "My tools" app (owner, 6 Dec 2026).
  const tools = id === "my-tools" ? [...e.tools, ...(entryOf("my-network")?.tools ?? []).filter((x) => !e.tools.some((y) => y.title.en === x.title.en))] : e.tools;
  return (
    <DeskShell title={`${e.icon} ${e.title[lang]}`}>
      <section className="space-y-2">
        {problemsFor(e.id).map((x) => (
          <Link key={x.id} to={"/rx-desk/consult" as never} search={{ p: x.id } as never} className={`${desk.card} block font-bold leading-tight hover:border-[#2fbf71]`}>
            {x.title[lang]}
          </Link>
        ))}
        {tools.map((tool) => <SolutionRow key={tool.title.en} tool={tool} isAdmin={isAdmin} />)}
      </section>
    </DeskShell>
  );
}
