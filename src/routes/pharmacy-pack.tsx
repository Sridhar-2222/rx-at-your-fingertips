import { createFileRoute } from "@tanstack/react-router";
// Fingertip AI Store – Pharmacy Pack, chemist home (owner "Join them", 21 Dec 2026). Telugu first, English toggle.
// It only opens chemist screens that already exist (they keep their own sign-in and shop checks); nothing is read or
// written here. Cards and rules: lib/pharmacy-pack.ts (tests pharmacy-pack.test.ts).
import { useEffect, useState } from "react";
import { PACK_ASK_HREF, PACK_COLOURS as C, PACK_UI, packCards } from "@/lib/pharmacy-pack";

export const Route = createFileRoute("/pharmacy-pack")({
  head: () => ({ meta: [{ title: "ఫార్మసీ ప్యాక్" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: PharmacyPack,
});

type Lang = "te" | "en";
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: setting lasts for this visit */ } };

function PharmacyPack() {
  const [lang, setLang] = useState<Lang>("te");
  const [stockOnly, setStockOnly] = useState(false);
  useEffect(() => { setLang(read("rxf-pack-lang") === "en" ? "en" : "te"); setStockOnly(read("rxf-pack-stock-only") === "1"); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const L = (o: { te: string; en: string }) => o[lang];
  const switchLang = () => { const n: Lang = lang === "te" ? "en" : "te"; setLang(n); write("rxf-pack-lang", n); };
  const switchStock = () => { const n = !stockOnly; setStockOnly(n); write("rxf-pack-stock-only", n ? "1" : "0"); };
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col" style={{ background: `radial-gradient(120% 80% at 50% 0%, ${C.bg1}, ${C.bg2} 55%, ${C.bg3})`, color: C.ink }}>
      <header className="flex items-center justify-between px-4 pb-1 pt-4">
        <h1 className="text-2xl font-bold">{L(PACK_UI.title)}</h1>
        <button type="button" onClick={switchLang} className="min-h-11 rounded-full border px-4 text-sm font-bold" style={{ borderColor: C.acc, color: C.acc }}>
          {lang === "te" ? "EN" : "తెలుగు"}
        </button>
      </header>
      <p className="px-4 pb-2 text-base" style={{ color: "rgba(244,250,255,.8)" }}>{L(PACK_UI.hello)}</p>
      <nav className="grid grid-cols-2 gap-3 p-4" aria-label={L(PACK_UI.title)}>
        {packCards(stockOnly).map((c) => (
          <a key={c.id} href={c.href} className="flex min-h-24 flex-col items-center justify-center rounded-2xl border p-3 text-center text-lg font-bold"
             style={{ background: C.glass, borderColor: C[c.tone], color: C.ink, boxShadow: `0 0 18px -8px ${C[c.tone]}` }}>
            <span style={{ color: C[c.tone] }}>{L(c)}</span>
          </a>
        ))}
      </nav>
      <div className="flex-1" />
      <div className="px-4">
        <button type="button" onClick={switchStock} aria-pressed={stockOnly} className="mb-3 min-h-11 rounded-full border px-4 text-sm font-semibold"
                style={{ borderColor: stockOnly ? C.acc : "rgba(244,250,255,.3)", color: stockOnly ? C.acc : C.ink }}>
          {L(PACK_UI.stockOnly)}
        </button>
      </div>
      <a href={PACK_ASK_HREF} className="mx-4 mb-3 flex min-h-14 items-center rounded-full border px-5 text-base"
         style={{ background: C.glass, borderColor: "rgba(244,250,255,.25)", color: "rgba(244,250,255,.75)" }}>
        {L(PACK_UI.ask)}
      </a>
      <p className="px-4 pb-6 text-sm" style={{ color: "rgba(244,250,255,.6)" }}>{L(PACK_UI.emergency)}</p>
    </main>
  );
}
