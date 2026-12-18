import { createFileRoute, Link } from "@tanstack/react-router";
// Owner's work screens (12 Dec 2026): one screen at a time, words and colours exactly as the owner's screenshots
// (src/lib/work-screens.ts). ?s=<screen number>; Back = the screen's fixed parent (parentOf); ⌂ = screen 01.
import { useEffect } from "react";
import { PAGE_FOR, chatWordFor, directWorkPath, parentOf, screenById, type Tone } from "@/lib/work-screens";
import { chatLink } from "@/lib/role-shell";

type Search = { s?: string };
export const Route = createFileRoute("/work")({
  validateSearch: (q: Record<string, unknown>): Search => { const v = q["s"] == null || q["s"] === "" ? "" : String(q["s"]).padStart(2, "0"); return /^\d{2}$/.test(v) ? { s: v } : {}; },
  head: () => ({ meta: [{ title: "Fingertip Work" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#e6f4f1" }] }),
  component: WorkScreens,
});

const TONE: Record<Tone, string> = {
  green: "#1f6b56", blue: "#28507e", darkgreen: "#2a5a4c", purple: "#55456f", brown: "#77473b", slate: "#3c5d7c", teal: "#2b5d5c",
};

function WorkScreens() {
  const { s } = Route.useSearch();
  const screen = screenById(s);
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-[#f3f4f6] p-4">
      <section className="flex flex-col gap-3 rounded-3xl bg-[#121e2e] p-3">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#3a4a60] p-3">
          <h1 className="text-2xl font-semibold text-white">{screen.id}{screen.title ? ` · ${screen.title}` : ""}</h1>
          <div className="grid grid-cols-2 gap-3">
            {screen.buttons.map((btn) => {
              const cls = "flex min-h-20 items-center justify-center rounded-xl p-3 text-center text-lg font-medium text-white";
              const style = { backgroundColor: TONE[btn.tone ?? screen.tone] };
              const direct = directWorkPath(screen.id, btn.label);
              return direct
                ? <a key={btn.label} href={direct} className={cls} style={style}>{btn.label}</a>
                : btn.to
                ? <Link key={btn.label} to="/work" search={{ s: btn.to }} className={cls} style={style}>{btn.label}</Link>
                : PAGE_FOR[btn.label]
                  ? <a key={btn.label} href={PAGE_FOR[btn.label]} className={cls} style={style}>{btn.label}</a>
                  : chatWordFor(screen.id)
                    ? <a key={btn.label} href={chatLink(chatWordFor(screen.id)!)} target="_blank" rel="noopener noreferrer" className={cls} style={style}>{btn.label}</a>
                    : <button key={btn.label} type="button" className={cls} style={style}>{btn.label}</button>;
            })}
          </div>
          {screen.id === "21" && <a href="/business-app" className="flex min-h-14 items-center justify-center rounded-xl bg-[#276d5b] px-3 text-lg font-bold text-white">నా వ్యాపారం నిర్వహించండి</a>}
          <div className="flex items-center justify-between text-white">
            {parentOf(screen.id)
              ? <Link to="/work" search={{ s: parentOf(screen.id)! }} className="min-h-12 px-2 text-xl">← Back</Link>
              : <span />}
            <Link to="/work" aria-label="Home" className="min-h-12 px-2 text-xl">⌂</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
