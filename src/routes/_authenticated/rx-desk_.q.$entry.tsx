// One of the eight entry points (Chemist AI master structure, 5 Dec 2026): every existing tool of this area. Tools not built yet are shown without a link.
import { createFileRoute } from "@tanstack/react-router";
import { DeskShell, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { SolutionRow } from "@/components/rx-desk/quadrants";
import { useLang } from "@/lib/i18n";
import { entryOf } from "@/lib/chemist-quadrants";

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
        {tools.map((tool) => <SolutionRow key={tool.title.en} tool={tool} isAdmin={isAdmin} />)}
      </section>
    </DeskShell>
  );
}
