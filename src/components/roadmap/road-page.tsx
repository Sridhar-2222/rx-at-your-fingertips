// One layout for every roadmap page (owner "keep", 7 Dec 2026; lib/roadmap.ts is the map).
// Top: ‹ back · page number · name · WhatsApp. Path line: WhatsApp › A › A1. Body: big numbered rows that open the next
// level, or — on a last-level page — what happens here, its status and the work itself (or Open / Coming).
// Bottom: Home · Help · About. Pure view: navigation and content come from the route.
import type { ReactNode } from "react";
import { STATUS_TEXT, colorOf, pathTo, readyCount, type RoadNode } from "@/lib/roadmap";
import { chatLink } from "@/lib/role-shell";

const crumbName = (n: RoadNode) => (n.id === "0" ? "WhatsApp" : n.id);

export function RoadPage({ node, onOpen, onBack, onHome, helpOpen, onHelp, children, chatWord = "Hi" }: {
  node: RoadNode;
  onOpen: (child: RoadNode) => void;
  onBack: () => void;
  onHome: () => void;
  helpOpen: boolean;
  onHelp: () => void;
  /** Content of a last-level page that works right here (jobs list, resume…). */
  children?: ReactNode;
  chatWord?: string;
}) {
  const tone = colorOf(node.id);
  const trail = pathTo(node.id) ?? [node];
  const leaf = !node.kids;
  const st = node.st ? STATUS_TEXT[node.st] : null;
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-[#f2f8f6] text-[#1d3438]" lang="te">
      <header className="flex items-center gap-2.5 px-3.5 pb-4 pt-3.5 text-white" style={{ background: tone }}>
        <button type="button" onClick={onBack} aria-label="వెనక్కి · Back"
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/20 text-2xl font-bold">‹</button>
        <span className="flex h-11 min-w-11 flex-none items-center justify-center rounded-2xl bg-white px-2 font-mono text-base font-bold" style={{ color: tone }}>
          {node.id === "0" ? "WA" : node.id}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[19px] font-bold leading-tight">{node.te}</h1>
          <p className="text-[13px] font-semibold opacity-90">{node.en}</p>
        </div>
        <a href={chatLink(chatWord)} aria-label="WhatsApp కి · Back to WhatsApp"
          className="flex h-11 flex-none items-center rounded-full bg-[#25a35a] px-3 text-[13px] font-bold">WhatsApp</a>
      </header>

      <nav aria-label="మీరు ఉన్న చోటు · Where you are" className="border-b border-[#d7e7e3] bg-white px-4 py-2 font-mono text-xs font-bold text-[#4d6266]">
        {trail.map(crumbName).join("  ›  ")}
      </nav>

      <main className="flex-1 space-y-2.5 px-3.5 pb-28 pt-3">
        {helpOpen && (
          <p className="rounded-2xl bg-[#fff3c4] px-3 py-2 text-sm font-bold">
            నంబర్ ఉన్న వరుస నొక్కండి → తర్వాతి పేజీ. ‹ తో వెనక్కి. ✅ పని చేస్తుంది · 🟡 కొంత ఉంది · 🛠 త్వరలో.
          </p>
        )}
        {!leaf && node.kids!.map((k) => {
          const c = colorOf(k.id);
          const kst = k.st ? STATUS_TEXT[k.st] : null;
          const r = readyCount(k);
          return (
            <button key={k.id} type="button" onClick={() => onOpen(k)}
              className="flex min-h-[76px] w-full items-center gap-3 rounded-[18px] border border-[#d7e7e3] bg-white px-3 py-2.5 text-left">
              <span className="flex h-12 min-w-12 flex-none items-center justify-center rounded-2xl px-1.5 font-mono text-[15px] font-bold text-white" style={{ background: c }}>{k.id}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-base font-bold leading-snug">{k.te}</span>
                <span className="text-xs font-semibold text-[#4d6266]">{k.en}{k.kids ? ` · ${k.kids.map((x) => x.id).join(" · ")}` : k.does ? ` · ${k.does}` : ""}</span>
                <span className="mt-0.5 self-start rounded-full px-2 text-[11px] font-bold"
                  style={kst ? { color: kst.fg, background: kst.bg } : { color: "#20343a", background: "#eef3f2" }}>
                  {kst ? kst.te : `${r.ok} / ${r.all} ✅`}
                </span>
              </span>
              <span aria-hidden className="flex-none text-2xl font-bold text-[#4d6266]">›</span>
            </button>
          );
        })}
        {leaf && (
          <section className="space-y-3 rounded-[20px] border border-[#d7e7e3] bg-white p-4">
            <p className="text-[13px] font-bold text-[#4d6266]">ఈ పేజీలో · On this page</p>
            <p className="text-lg font-bold leading-snug">{node.does}</p>
            {st && <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ color: st.fg, background: st.bg }}>{st.te} · {st.en}</span>}
            {children}
          </section>
        )}
      </main>

      <nav aria-label="కింది బటన్లు · Bottom bar" className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md border-t border-[#d7e7e3] bg-white pb-3 pt-2">
        <button type="button" onClick={onHome} className="min-h-11 flex-1 text-[13px] font-bold text-[#0d7a70]">⌂ హోమ్</button>
        <button type="button" onClick={onHelp} aria-pressed={helpOpen} className="min-h-11 flex-1 text-[13px] font-bold text-[#4d6266]">? సహాయం</button>
        <a href={chatLink(chatWord)} className="flex min-h-11 flex-1 items-center justify-center text-[13px] font-bold text-[#4d6266]">💬 WhatsApp</a>
      </nav>
    </div>
  );
}

/** Last-level page action: Open (a page or WhatsApp) or a quiet "Coming" — never a dead button. */
export function LeafAction({ node, href, onNode }: { node: RoadNode; href: string | null; onNode?: (() => void) | undefined }) {
  const tone = colorOf(node.id);
  if (onNode) return <button type="button" onClick={onNode} className="flex min-h-[52px] w-full items-center justify-center rounded-2xl text-base font-bold text-white" style={{ background: tone }}>తెరవండి · Open</button>;
  if (!href) return <p className="flex min-h-[52px] items-center justify-center rounded-2xl bg-[#eef3f2] text-base font-bold text-[#4d6266]">🛠 త్వరలో వస్తుంది · Coming soon</p>;
  return <a href={href} className="flex min-h-[52px] w-full items-center justify-center rounded-2xl text-base font-bold text-white" style={{ background: tone }}>తెరవండి · Open</a>;
}
