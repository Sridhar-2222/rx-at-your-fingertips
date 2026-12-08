// All tools: every existing chemist screen (the same list as the chemist Reach home), so nothing that worked is lost.
import { createFileRoute } from "@tanstack/react-router";
import { DeskShell, desk } from "@/components/rx-desk/desk-shell";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { useLang } from "@/lib/i18n";
import { deskUi, GOALS } from "@/lib/rx-desk";
import { reachAreasFor } from "@/lib/reach-home";
import { pageStays } from "@/lib/bot-only";
import { usePlatformOwner } from "@/hooks/use-platform-owner";

export const Route = createFileRoute("/_authenticated/rx-desk_/tools")({
  head: () => ({ meta: [{ title: "All tools — Rx Desk" }] }),
  component: ToolsPage,
});

function ToolsPage() {
  const { lang, t } = useLang();
  const { isOwner } = usePlatformOwner();
  return (
    <DeskShell title={`🧰 ${t(deskUi.allTools)}`}>
      {isOwner ? <ToolLink to="/rx-desk/features" className={`${desk.btn} ${desk.ghost} w-full`}>🛠️ Feature requests & flags (platform owner)</ToolLink> : null}
      <section className={`${desk.card} space-y-2`}>
        <h2 className="font-extrabold">{lang === "te" ? "ఆరు లక్ష్యాలు (మునుపటి వీక్షణ)" : "Six goals (earlier view)"}</h2>
        <div className="grid grid-cols-2 gap-2">
          {GOALS.map((g) => <ToolLink key={g.id} to={`/rx-desk/goal/${g.id}`} className="flex min-h-11 items-center gap-2 rounded-lg bg-[#0b110f] px-3 text-sm font-semibold hover:text-[#2fbf71]">{g.icon} {g.title[lang]}</ToolLink>)}
        </div>
      </section>
      {reachAreasFor("chemist").map((a) => (
        <section key={a.id} className={`${desk.card} space-y-2`}>
          <h2 className="font-extrabold">{a.title[lang]}</h2>
          <p className={`text-sm ${desk.soft}`}>{a.intro[lang]}</p>
          <ul className="space-y-1">
            {a.items.map((i) => (
              <li key={i.title.en}>
                {i.to && !pageStays(i.to.split("?")[0]!) ? (
                  <p className={`flex min-h-11 items-center justify-between rounded-lg px-3 text-sm ${desk.soft}`}>{i.title[lang]} <span className="text-xs">{lang === "te" ? "WhatsApp చాట్‌లో" : "In the WhatsApp chat"}</span></p>
                ) : i.to ? (
                  <ToolLink to={i.to} className="flex min-h-11 items-center justify-between rounded-lg bg-[#0b110f] px-3 text-sm font-semibold hover:text-[#2fbf71]">{i.title[lang]} <span>→</span></ToolLink>
                ) : (
                  <p className={`flex min-h-11 items-center justify-between rounded-lg px-3 text-sm ${desk.soft}`}>{i.title[lang]} <span className="text-xs">{t(deskUi.notBuilt)}</span></p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </DeskShell>
  );
}
