// Check before buying (Rx Desk AI, 5 Dec 2026): before an order, look at confirmed stock, past purchases, 30-day sales,
// near-expiry stock, open distributor orders, the shortage list, verified same-composition products and the owner's
// instructions, then say why the purchase looks needed or not. Missing numbers are listed as unknown, never invented.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { FeatureGate, SayBox } from "@/components/rx-desk/ai-parts";
import { Loading } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { useLang } from "@/lib/i18n";
import { bestNamed, compositionMatches, purchaseCheck, type Match } from "@/lib/rxd-ai";
import { loadLibrary, loadRules, loadStock, purchaseInputs } from "@/lib/rxd-ai-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/buy-check")({
  head: () => ({ meta: [{ title: "Check before buying — Rx Desk" }] }),
  component: BuyCheckPage,
});

function BuyCheckPage() {
  const { t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop } = useDeskShop(picked);
  const biz = shop?.business_id;
  return (
    <DeskShell title={`🛒 ${t({ en: "Check before buying", te: "కొనే ముందు తనిఖీ" })}`}>
      {shops.isLoading ? <Loading /> : !biz ? <Notice tone="warn" text={t({ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." })} /> : (
        <>
          <DeskShopPicker list={list} value={biz} onChange={setPicked} />
          <FeatureGate business={biz} feature="purchase_check"><BuyCheck business={biz} /></FeatureGate>
        </>
      )}
    </DeskShell>
  );
}

function BuyCheck({ business }: { business: string }) {
  const { lang, t } = useLang();
  const [product, setProduct] = useState("");
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState("");
  const [credit, setCredit] = useState("");
  const q = useQuery({
    queryKey: ["rxd-buy", business, product, qty, rate, credit],
    enabled: product.trim().length >= 2,
    queryFn: async () => {
      const [stockAll, lib, rules] = await Promise.all([loadStock(business), loadLibrary(business).catch(() => []), loadRules(business).catch(() => [])]);
      const stock = bestNamed(product, stockAll, 0.6);
      const prods = bestNamed(product, lib, 0.6);
      const target = prods.find((p) => p.composition_verified);
      const alternatives: Match[] = target ? compositionMatches(target, lib, stockAll).same : [];
      const inp = await purchaseInputs(business, stock.map((s) => s.id), product);
      const n = (s: string) => (s.trim() && Number(s) > 0 ? Number(s) : null);
      const advice = purchaseCheck({
        product, plannedQty: n(qty), plannedRate: n(rate), stock, purchases: inp.purchases, sales30: inp.sales30, pendingOrders: inp.pendingOrders,
        shortageOpen: inp.shortageOpen, alternatives, rules, creditDays: n(credit), today: inp.today,
      });
      return { advice, names: [...new Set(stock.map((s) => s.product_name))], purchasesKnown: inp.purchasesKnown };
    },
  });
  const verdictText = { ok: t({ en: "Looks needed", te: "అవసరంగా ఉంది" }), clear: t({ en: "No warning found — your decision", te: "హెచ్చరిక ఏమీ లేదు — మీ నిర్ణయం" }), check: t({ en: "Check first", te: "ముందు చూడండి" }), wait: t({ en: "Wait — owner's approval", te: "ఆగండి — యజమాని అనుమతి" }) };
  const verdictTone = { ok: "border-[#2fbf71] bg-[#10251a]", clear: "border-[#2c3d37] bg-[#16201d]", check: "border-[#e2b341] bg-[#2a2412]", wait: "border-[#e5674f] bg-[#2a1512]" };
  const a = q.data?.advice;
  const say = () => a && speakNow(`${verdictText[a.verdict]}. ${a.reasons.map((r) => r.text[lang]).join(". ")}`, lang);
  return (
    <>
      <SayBox title={{ en: "Which product do you want to buy?", te: "ఏ ఉత్పత్తి కొనాలి?" }} hint={{ en: "Say the name — “Dolo 650”.", te: "పేరు చెప్పండి — “డోలో 650”." }} onSubmit={setProduct} />
      <section className={`${desk.card} grid grid-cols-3 gap-2`}>
        <label className="space-y-1 text-sm"><span className={desk.soft}>{t({ en: "Qty (optional)", te: "పరిమాణం (ఐచ్ఛికం)" })}</span><input value={qty} inputMode="numeric" onChange={(e) => setQty(e.target.value)} className={desk.input} /></label>
        <label className="space-y-1 text-sm"><span className={desk.soft}>{t({ en: "Rate ₹ (optional)", te: "రేటు ₹ (ఐచ్ఛికం)" })}</span><input value={rate} inputMode="decimal" onChange={(e) => setRate(e.target.value)} className={desk.input} /></label>
        <label className="space-y-1 text-sm"><span className={desk.soft}>{t({ en: "Credit days", te: "క్రెడిట్ రోజులు" })}</span><input value={credit} inputMode="numeric" onChange={(e) => setCredit(e.target.value)} className={desk.input} /></label>
      </section>
      {q.isFetching ? <Loading /> : a ? (
        <section className={`space-y-3 rounded-2xl border p-4 ${verdictTone[a.verdict]}`} aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xl font-extrabold">{verdictText[a.verdict]}</p>
            <button type="button" onClick={say} className={`${desk.btn} ${desk.ghost} min-h-10 px-3 text-sm`}>🔊</button>
          </div>
          <p className={`text-sm ${desk.soft}`}>{product}{q.data!.names.length ? ` → ${q.data!.names.join(", ")}` : ""}{a.amount != null ? ` · ₹${a.amount}` : ""}</p>
          <ul className="space-y-2">{a.reasons.map((r, i) => (
            <li key={i} className={`rounded-lg bg-[#0b110f] px-3 py-2 text-sm ${r.level === "stop" ? desk.must : r.level === "warn" ? desk.should : desk.info}`}>{r.text[lang]}</li>
          ))}</ul>
          {a.unknown.length ? <p className={`text-xs ${desk.soft}`}>{t({ en: "Not known from your records", te: "మీ రికార్డుల నుండి తెలియనివి" })}: {a.unknown.map((u) => u[lang]).join(" · ")}</p> : null}
          <div className="grid grid-cols-2 gap-2">
            <Link to="/orders" search={{ task: "new" }} className={`${desk.btn} ${desk.green}`}>{t({ en: "Make the order", te: "ఆర్డర్ చేయండి" })}</Link>
            <Link to="/shortages" className={`${desk.btn} ${desk.ghost}`}>{t({ en: "Shortage list", te: "కొరత జాబితా" })}</Link>
          </div>
        </section>
      ) : q.error ? <Notice tone="bad" text={t({ en: "Could not read your records. Try again.", te: "రికార్డులు చదవలేకపోయాం. మళ్లీ ప్రయత్నించండి." })} /> : null}
    </>
  );
}
