// Shared look for the new Pharmacy Pack screens: Forest colours, Telugu first (same language switch as /pharmacy-pack),
// a back link to the Pack home, few buttons and one bottom box. Shop: the signed-in person's chemist shop (RLS).
import { useEffect, useState, type ReactNode } from "react";
import { PACK_COLOURS as C } from "@/lib/pharmacy-pack";
import { useMyShops } from "@/hooks/use-my-shops";

export type PLang = "te" | "en";
export type Txt = { te: string; en: string };
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export function usePackLang() {
  const [lang, setLang] = useState<PLang>("te");
  useEffect(() => { setLang(read("rxf-pack-lang") === "en" ? "en" : "te"); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const L = (o: Txt) => o[lang];
  const switchLang = () => { const n: PLang = lang === "te" ? "en" : "te"; setLang(n); write("rxf-pack-lang", n); };
  return { lang, L, switchLang };
}

/** The first chemist shop of this account (a picker appears only when there are two or more). */
export function useChemistShop() {
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id ?? null;
  const name = list.find((s) => s.business_id === biz)?.businesses?.legal_name ?? "";
  return { shops, list, biz, name, setPicked };
}

export const P = C;
export const glass = { background: C.glass, borderColor: "rgba(114,240,172,.25)" } as const;
export const pill = (on: boolean, tone: string = C.acc) =>
  ({ borderColor: tone, color: on ? "#06281c" : tone, background: on ? tone : "transparent" }) as const;

export function PackShell({ title, L, switchLang, shop, children, bottom }: {
  title: Txt; L: (o: Txt) => string; switchLang: () => void; shop?: ReactNode; children: ReactNode; bottom?: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col" style={{ background: `radial-gradient(120% 80% at 50% 0%, ${C.bg1}, ${C.bg2} 55%, ${C.bg3})`, color: C.ink }}>
      <header className="flex items-center gap-2 px-4 pb-2 pt-4">
        <a href="/pharmacy-pack" aria-label={L({ te: "ఫార్మసీ ప్యాక్", en: "Pharmacy Pack" })} className="flex min-h-11 min-w-11 items-center justify-center rounded-full border text-lg" style={{ borderColor: C.acc, color: C.acc }}>←</a>
        <h1 className="flex-1 text-2xl font-bold">{L(title)}</h1>
        <button type="button" onClick={switchLang} className="min-h-11 rounded-full border px-4 text-sm font-bold" style={{ borderColor: C.acc, color: C.acc }}>
          {L({ te: "EN", en: "తెలుగు" })}
        </button>
      </header>
      {shop && <div className="px-4 pb-1 text-sm" style={{ color: "rgba(244,250,255,.75)" }}>{shop}</div>}
      <div className="flex-1 space-y-3 px-4 pb-4">{children}</div>
      {bottom && <div className="sticky bottom-0 px-4 pb-5 pt-2" style={{ background: `linear-gradient(transparent, ${C.bg3} 35%)` }}>{bottom}</div>}
    </main>
  );
}

export function PackNote({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border p-3 text-sm" style={glass}>{children}</p>;
}

export function PackGate({ L, shops, biz, children }: { L: (o: Txt) => string; shops: ReturnType<typeof useMyShops>; biz: string | null; children: ReactNode }) {
  if (shops.isLoading) return <PackNote>{L({ te: "తెరుస్తోంది…", en: "Opening…" })}</PackNote>;
  if (shops.error) return (
    <PackNote>{L({ te: "తెరవలేకపోయాం.", en: "Could not open." })}{" "}
      <button type="button" className="underline" onClick={() => void shops.refetch()}>{L({ te: "మళ్ళీ ప్రయత్నించండి", en: "Try again" })}</button></PackNote>
  );
  if (!biz) return <PackNote>{L({ te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు.", en: "No chemist shop on this account." })}</PackNote>;
  return <>{children}</>;
}
