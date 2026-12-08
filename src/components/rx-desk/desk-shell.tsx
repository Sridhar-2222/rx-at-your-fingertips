// Rx Desk shell: the premium dark look (job card, 4 Dec 2026) is scoped to /rx-desk screens only. The rest of the app
// keeps the light look the owner asked for on 21 and 29 Nov ("remove all dark colours"); see docs/handover/decisions.md.
import { Link, useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import { deskUi } from "@/lib/rx-desk";
import { useMyShops, type MyShop } from "@/hooks/use-my-shops";

export const desk = {
  page: "min-h-dvh bg-[#0e1513] text-[#e7efe9]",
  card: "rounded-2xl border border-[#24332e] bg-[#16201d] p-4",
  soft: "text-[#9fb3a9]",
  btn: "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold",
  green: "bg-[#2fbf71] text-[#06120c] hover:bg-[#3fd283] disabled:opacity-50",
  ghost: "border border-[#2c3d37] bg-[#121b18] text-[#e7efe9] hover:border-[#2fbf71]",
  input: "min-h-12 w-full min-w-0 rounded-xl border border-[#2c3d37] bg-[#0b110f] px-3 text-[#e7efe9] placeholder:text-[#6f8579] focus:border-[#2fbf71] focus:outline-none",
  must: "border-l-4 border-l-[#e5674f]",
  should: "border-l-4 border-l-[#d9773a]",
  info: "border-l-4 border-l-[#2fbf71]",
};

const helpUi = {
  button: { en: "Help", te: "సహాయం" },
  text: { en: "Tap a name to open it. Back goes to the previous screen. Press the mic and speak, or type.", te: "ఒక పేరును నొక్కితే తెరుచుకుంటుంది. వెనక్కి వెళ్లడానికి Back నొక్కండి. మైక్ నొక్కి మాట్లాడండి, లేదా టైప్ చేయండి." },
};

/** One help button on every Rx Desk page (owner, 6 Dec 2026): names only on the page, a short help opens on request. */
export function DeskShell({ title, children, back = true, help }: { title?: string; children: ReactNode; back?: boolean; help?: { en: string; te: string } }) {
  const { t, toggle } = useLang();
  const [showHelp, setShowHelp] = useState(false);
  const router = useRouter();
  return (
    <div className={desk.page}>
      <header className="sticky top-0 z-10 border-b border-[#1d2a26] bg-[#0e1513]/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          {back ? (
            <button type="button" onClick={() => router.history.back()} className={`${desk.btn} ${desk.ghost} min-h-10 px-3 text-sm`}>← {t(deskUi.back)}</button>
          ) : null}
          <Link to="/rx-desk" className="flex items-center gap-2 font-extrabold tracking-tight">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#2fbf71] text-[#06120c]">Rx</span>
            <span>{t(deskUi.brand)}</span>
          </Link>
          <span className="flex-1" />
          <button type="button" onClick={() => setShowHelp((x) => !x)} aria-expanded={showHelp} className={`${desk.btn} ${desk.ghost} min-h-10 px-3 text-sm`}>❓ {t(helpUi.button)}</button>
          <button type="button" onClick={toggle} className={`${desk.btn} ${desk.ghost} min-h-10 px-3 text-sm`}>{t(deskUi.lang)}</button>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5 pb-16">
        {showHelp ? <p role="note" className={`${desk.card} text-sm`}>{t(help ?? helpUi.text)}</p> : null}
        {title ? <h1 className="text-2xl font-extrabold">{title}</h1> : null}
        {children}
      </main>
    </div>
  );
}

/** The signed-in person's chemist shops, the chosen one, and whether they manage it (owner/admin) or are staff. */
export function useDeskShop(picked: string | null) {
  const shops = useMyShops();
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const saved = typeof window !== "undefined" ? safeGet("rxd-shop") : null;
  const shop: MyShop | undefined = list.find((s) => s.business_id === picked) ?? list.find((s) => s.business_id === saved) ?? list[0];
  return { shops, list, shop, isAdmin: shop?.role === "owner" || shop?.role === "admin" };
}
function safeGet(k: string) { try { return localStorage.getItem(k); } catch { return null; } }
export function rememberShop(id: string) { try { localStorage.setItem("rxd-shop", id); } catch { /* private mode */ } }

export function DeskShopPicker({ list, value, onChange }: { list: MyShop[]; value: string; onChange: (v: string) => void }) {
  if (list.length < 2) return <p className={`text-sm font-semibold ${desk.soft}`}>{list[0]?.businesses?.legal_name}</p>;
  return (
    <select aria-label="Shop" value={value} onChange={(e) => { rememberShop(e.target.value); onChange(e.target.value); }} className={desk.input}>
      {list.map((s) => <option key={s.business_id} value={s.business_id}>{s.businesses?.legal_name}</option>)}
    </select>
  );
}

export function Notice({ text, tone = "info" }: { text: string; tone?: "info" | "warn" | "bad" }) {
  const c = tone === "bad" ? "border-[#e5674f] bg-[#2a1512]" : tone === "warn" ? "border-[#d9773a] bg-[#2a1a12]" : "border-[#2fbf71] bg-[#10251a]";
  return <p role="status" className={`rounded-xl border px-3 py-2 text-sm ${c}`}>{text}</p>;
}
