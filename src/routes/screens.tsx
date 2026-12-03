import { createFileRoute } from "@tanstack/react-router";
// Switch role (owner job card, 2 Dec 2026): every role's own home, in its own colours, one tap each. Also the page
// behind the bot's "Fingertip screen" button. More screens (learn & teach, personal space) stay listed below.
import { useEffect } from "react";
import { LIFE_INSIDE } from "@/lib/life";
import { PAUSED_ROLES, ROLES, THEMES, chatLink } from "@/lib/role-shell";
import { LIBRARY, SCREENS } from "@/lib/screens-hub";
import { AutoArt, Person } from "@/components/role/art";

export const Route = createFileRoute("/screens")({
  head: () => ({ meta: [{ title: "భరోసే AI స్క్రీన్లు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: ScreensPage,
});
const ART: Record<string, React.ReactNode> = {
  driver: <AutoArt className="h-12 w-16" />,
  passenger: <Person gesture="point" className="h-14 w-14" shirt="#19c3b8" />,
  seeker: <Person gesture="thumbs" className="h-14 w-14" shirt="#a3e635" />,
  employer: <Person gesture="handshake" className="h-14 w-14" shirt="#ff8a1f" skin="#d9a477" />,
  kids: <Person gesture="wave" className="h-14 w-14" shirt="#ff7a59" skin="#f2c094" />,
  youth: <Person gesture="phone" className="h-14 w-14" shirt="#9be15d" />,
  devotee: <Person gesture="namaste" className="h-14 w-14" shirt="#ff9933" />,
  parents: <Person gesture="hug" className="h-14 w-14" shirt="#c8b8ff" />,
  life: <Person gesture="hug" className="h-14 w-14" shirt="#f4a261" />,
  parentkids: <Person gesture="wave" className="h-14 w-14" shirt="#6a9f7a" />,
};
function ScreensPage() {
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  const extra = SCREENS.filter((s) => !ROLES.some((r) => r.home.split("?")[0] === s.href.split("?")[0]));
  return (
    <main className="mx-auto max-w-md space-y-3 bg-[#f6f6f2] p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">మీరు ఎవరు? <span className="text-base font-semibold opacity-70">Who are you?</span></h1>
        <a href={chatLink("Hi")} className="flex min-h-11 items-center rounded-full px-4 text-sm font-bold text-white" style={{ background: "#25a35a" }}>WhatsApp</a>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {ROLES.filter((r) => !LIFE_INSIDE.includes(r.id) && !PAUSED_ROLES.includes(r.id)).map((r) => {
          const th = THEMES[r.id];
          return (
            <a key={r.id} href={r.home} className="flex min-h-[132px] flex-col justify-between rounded-3xl p-3 shadow-sm" style={{ background: th.band, color: th.bandText }}>
              <span className="self-end">{ART[r.id]}</span>
              <span><b className="block text-lg leading-tight">{r.te}</b><span className="text-sm opacity-85">{r.en}</span></span>
            </a>
          );
        })}
      </div>
      {extra.map((s) => (
        <a key={s.href} href={s.href} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 text-lg font-semibold">{s.te}</a>
      ))}
      <details className="rounded-2xl bg-white px-4 py-3">
        <summary className="cursor-pointer text-lg font-semibold">📚 లైబ్రరీ · పాత స్క్రీన్లు</summary>
        <div className="mt-2 space-y-2">
          {LIBRARY.map((s) => (
            <a key={s.href} href={s.href} className="flex min-h-12 items-center gap-3 rounded-xl bg-[#f6f6f2] px-3 font-semibold">{s.icon} {s.te}</a>
          ))}
        </div>
      </details>
    </main>
  );
}
