// Cash-cycle card on Today's list (owner, 4 Dec 2026). Read-only: shows how many days stock takes to turn into cash,
// against the distributor credit days the owner types in. Nothing is saved.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLang } from "@/lib/i18n";
import { cashCycle, cashCycleText } from "@/lib/cash-cycle";
import { salesValueLast30, stockValueAtMrp } from "@/lib/cash-cycle-data";

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export function CashCycleCard({ business }: { business: string }) {
  const { lang } = useLang();
  const [credit, setCredit] = useState("30");
  const day = today();
  const q = useQuery({
    queryKey: ["cash-cycle", business, day],
    queryFn: async () => ({ stock: await stockValueAtMrp(business), sales: await salesValueLast30(business, day) }),
  });
  const creditDays = Number(credit);
  const c = q.data && Number.isFinite(creditDays) && creditDays >= 0
    ? cashCycle({ stockValue: q.data.stock, salesValue: q.data.sales, days: 30, creditDays })
    : null;
  const tone = c?.level === "ok" ? "border-emerald-600" : c?.level === "watch" ? "border-amber-500" : "border-red-600";
  return (
    <section className={`space-y-3 rounded-xl border-l-8 bg-card p-4 ${c ? tone : "border-border"}`}>
      <h2 className="text-xl font-bold">{lang === "te" ? "నగదు చక్రం" : "Cash cycle"}</h2>
      {q.isLoading ? <p className="text-sm">{lang === "te" ? "లెక్కిస్తున్నాం…" : "Working it out…"}</p>
        : q.error ? <p className="text-sm text-destructive">{lang === "te" ? "ఇప్పుడు చదవలేకపోయాం." : "Could not read the numbers now."}</p>
        : !c ? <p className="text-sm">{lang === "te" ? "గత 30 రోజుల్లో అమ్మకాలు లేవు, కాబట్టి లెక్క లేదు." : "No sales in the last 30 days, so there is nothing to measure."}</p>
        : <>
          <p className="text-lg font-semibold">{cashCycleText(c, lang === "te" ? "te" : "en")}</p>
          <label className="grid gap-1 text-sm">
            {lang === "te" ? "డిస్ట్రిబ్యూటర్ క్రెడిట్ రోజులు" : "Distributor credit days"}
            <input inputMode="numeric" className="min-h-12 rounded-md border-2 px-3" value={credit} onChange={(e) => setCredit(e.target.value.replace(/\D/g, "").slice(0, 3))} />
          </label>
          <p className="text-xs text-muted-foreground">
            {lang === "te"
              ? "స్టాక్ విలువ MRP ప్రకారం, అమ్మకాలు అమ్మకపు ధర ప్రకారం. ఇది అంచనా మాత్రమే."
              : "Stock is valued at MRP and sales at sale price. This is an estimate, not an audited figure."}
          </p>
        </>}
    </section>
  );
}
