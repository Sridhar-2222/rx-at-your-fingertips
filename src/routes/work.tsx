import { createFileRoute } from "@tanstack/react-router";
// Fingertip Work central page (owner, 12 Dec 2026): both sides on one page, light colours, Telugu first.
// Every button opens the WhatsApp chat with the matching words; the bot menu has the same rows (src/lib/work-central.ts).
import { useEffect } from "react";
import { EMERGENCY, WORK_GROUPS, actionLink } from "@/lib/work-central";

export const Route = createFileRoute("/work")({
  head: () => ({ meta: [{ title: "Fingertip Work" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#e6f4f1" }] }),
  component: WorkCentral,
});

function WorkCentral() {
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-[#f3f7fb] text-[#13243a]">
      <header className="border-b border-[#dde7f2] bg-white px-4 pb-3 pt-4">
        <h1 className="text-2xl font-bold">Fingertip Work</h1>
        <p className="text-sm text-[#4a5a70]">పని కావాలా? పని ఇస్తారా? ఒకటి నొక్కండి — WhatsApp లో కొనసాగుతుంది.</p>
      </header>
      <div className="flex flex-1 flex-col gap-5 p-4">
        {WORK_GROUPS.map((g) => (
          <section key={g.id} aria-labelledby={`g-${g.id}`} className="flex flex-col gap-2">
            <h2 id={`g-${g.id}`} className="text-sm font-bold text-[#4a5a70]">{g.te} · {g.en}</h2>
            <div className="grid grid-cols-2 gap-3">
              {g.actions.map((a) => (
                <a key={a.id} href={actionLink(a)} target="_blank" rel="noopener noreferrer"
                  className="flex min-h-24 flex-col gap-1 rounded-2xl border border-[#d6e2ef] bg-white p-3 hover:border-[#5b8def]">
                  <span className="text-base font-bold">{a.te}</span>
                  <span className="text-xs font-semibold text-[#1d4ed8]">{a.en}</span>
                  <span className="text-xs text-[#4a5a70]">{a.sub}</span>
                  {a.soon && <span className="mt-auto w-fit rounded bg-[#fff3d6] px-2 py-0.5 text-[11px] font-semibold text-[#7a4b00]">త్వరలో · Coming soon</span>}
                </a>
              ))}
            </div>
          </section>
        ))}
        <p className="text-xs text-[#4a5a70]">ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి · Never pay money to get a job.</p>
      </div>
      <section aria-label="Emergency" className="sticky bottom-0 border-t border-[#f3c4c4] bg-[#fdecec] px-3 py-2">
        <p className="text-xs font-bold text-[#9b1c1c]">అత్యవసరం · Emergency</p>
        <div className="mt-1 grid grid-cols-4 gap-2">
          {EMERGENCY.map((e) => (
            <a key={e.n} href={`tel:${e.n}`} className="flex min-h-12 flex-col items-center justify-center rounded-xl bg-white text-[#9b1c1c] ring-1 ring-[#f3c4c4]">
              <span className="text-base font-bold">{e.n}</span><span className="text-[11px]">{e.te}</span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
