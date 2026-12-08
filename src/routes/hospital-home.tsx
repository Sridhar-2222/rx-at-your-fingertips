import { createFileRoute } from "@tanstack/react-router";
// Hospital AI home (job card 6 Dec 2026, Phase 2). New page, nothing existing changed. Telugu first.
// Only live tiles are active; ?demo=1 also shows the planned ones, inert and marked.
import { useEffect, useState } from "react";
import { HOSPITAL_TILES, visibleTiles } from "@/lib/home-nav";
import { chatLink } from "@/lib/role-shell";
import { getColorForRole } from "@/lib/role-colors";

export const Route = createFileRoute("/hospital-home")({
  head: () => ({ meta: [{ title: "హాస్పిటల్ AI" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Home,
});

const hospitalColor = getColorForRole("hospital");

function Home() {
  const [demo, setDemo] = useState(false);
  useEffect(() => { document.documentElement.lang = "te"; setDemo(new URLSearchParams(window.location.search).get("demo") === "1"); }, []);
  const tiles = visibleTiles(HOSPITAL_TILES, demo);
  const tile = `flex min-h-24 flex-col items-center justify-center rounded-2xl border-2 ${hospitalColor.border} bg-black/40 p-3 text-center font-bold ${hospitalColor.text}`;
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-black text-white">
      <header className="flex items-center justify-between px-4 pb-2 pt-4" style={{ background: `linear-gradient(135deg, ${hospitalColor.dark} 0%, ${hospitalColor.primary} 100%)` }}>
        <h1 className="text-2xl font-bold">హాస్పిటల్ AI</h1>
        <a href={chatLink("Hi Hospital")} className={`flex min-h-11 items-center rounded-full ${hospitalColor.bg} px-4 text-sm font-bold text-white`}>WhatsApp</a>
      </header>
      <div className="grid grid-cols-2 gap-3 p-4">
        {tiles.map((i) => i.status === "planned"
          ? <div key={i.id} className={`${tile} opacity-60`} aria-disabled="true"><span className="text-lg">{i.te}</span><span className="text-xs font-semibold text-white/60">{i.sub ?? i.en}</span><span className="mt-1 rounded bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">త్వరలో</span></div>
          : <a key={i.id} href={i.href} className={tile}><span className="text-lg">{i.te}</span><span className="text-xs font-semibold text-white/60">{i.sub ?? i.en}</span></a>)}
      </div>
      <p className="px-4 pb-6 text-sm text-white/60">అత్యవసర వైద్యం: 108 కి కాల్ చేయండి. ఇక్కడ ఆరోగ్య వివరాలు రాయవద్దు.</p>
    </main>
  );
}
