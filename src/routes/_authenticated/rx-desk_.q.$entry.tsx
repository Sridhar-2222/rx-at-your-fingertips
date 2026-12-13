// One of the eight entry points (Chemist AI master structure, 5 Dec 2026): every existing tool of this area. Tools not built yet are shown without a link.
import { createFileRoute } from "@tanstack/react-router";
import { DeskShell, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { SolutionRow } from "@/components/rx-desk/quadrants";
import { useLang } from "@/lib/i18n";
import { entryOf } from "@/lib/chemist-quadrants";
import { groupTools, LATER_TITLE } from "@/lib/my-tools-groups";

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
  if (id === "my-tools") {
    // Grouped (owner, 13 Dec 2026: "Can't you categorize them?"): short groups, then one closed box for the rest.
    const { groups, later } = groupTools(tools, isAdmin);
    return (
      <DeskShell title={`${e.icon} ${e.title[lang]}`}>
        {groups.map((g) => (
          <section key={g.id} aria-label={g.title[lang]} className="space-y-2">
            <h2 className="pt-2 text-lg font-extrabold">{g.icon} {g.title[lang]}</h2>
            {g.tools.map((tool) => <SolutionRow key={tool.title.en} tool={tool} isAdmin={isAdmin} />)}
          </section>
        ))}
        {later.length ? (
          <details className={`${desk.card} space-y-2`}>
            <summary className={`cursor-pointer font-bold ${desk.soft}`}>⏳ {LATER_TITLE[lang]} ({later.length})</summary>
            <div className="mt-2 space-y-2">{later.map((tool) => <SolutionRow key={tool.title.en} tool={tool} isAdmin={isAdmin} />)}</div>
          </details>
        ) : null}
      </DeskShell>
    );
  }
  return (
    <DeskShell title={`${e.icon} ${e.title[lang]}`}>
      <section className="space-y-2">
        {tools.map((tool) => <SolutionRow key={tool.title.en} tool={tool} isAdmin={isAdmin} />)}
      </section>
    </DeskShell>
  );
}
