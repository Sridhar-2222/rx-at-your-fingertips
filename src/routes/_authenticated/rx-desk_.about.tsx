// The one explanation page (owner, 6 Dec 2026): short lines, reached from "What is this" under Patient service.
import { createFileRoute } from "@tanstack/react-router";
import { DeskShell, desk } from "@/components/rx-desk/desk-shell";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { useLang } from "@/lib/i18n";
import { ABOUT, ui } from "@/lib/two-tier";

export const Route = createFileRoute("/_authenticated/rx-desk_/about")({
  head: () => ({ meta: [{ title: "Rx Desk — Rx Fingertip" }] }),
  component: AboutPage,
});

function AboutPage() {
  const { lang, t } = useLang();
  return (
    <DeskShell title={ABOUT.title[lang]}>
      <ul className={`${desk.card} space-y-3 text-lg`}>
        {ABOUT.lines.map((l) => <li key={l.en}>{l[lang]}</li>)}
      </ul>
      <ToolLink to="/rx-desk/all" className={`${desk.btn} ${desk.ghost} w-full`}>{t(ui.oldScreens)}</ToolLink>
    </DeskShell>
  );
}
