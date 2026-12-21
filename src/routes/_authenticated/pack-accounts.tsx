import { createFileRoute } from "@tanstack/react-router";
// Accounts summary, new Pharmacy Pack screen (owner, 21 Dec 2026). This month's purchases by supplier and sales, worked
// out from the shop's recorded stock movements (qty × rate; stock_movements, RLS: shop members). Read only; movements
// without a rate are counted, not valued. The phone-only money check-up stays at /rx-desk/money. Rules: accountsFor.
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { todayIst } from "@/lib/iso-date";
import { accountsFor, rupees, type Movement } from "@/lib/pack-screens";
import { glass, P, PackGate, PackNote, PackShell, pill, useChemistShop, usePackLang } from "@/components/pack/pack-shell";

export const Route = createFileRoute("/_authenticated/pack-accounts")({
  head: () => ({ meta: [{ title: "లెక్కలు" }, { name: "robots", content: "noindex" }] }),
  component: PackAccounts,
});

const T = {
  title: { te: "లెక్కలు", en: "Accounts" },
  bought: { te: "కొనుగోళ్లు", en: "Bought" }, sold: { te: "అమ్మకాలు", en: "Sold" }, bills: { te: "బిల్లులు", en: "Bills" },
  bySupplier: { te: "సరఫరాదారు వారీగా", en: "By supplier" },
  noRate: { te: "ధర లేని కదలికలు (విలువలో లేవు)", en: "movements without a rate (not in the totals)" },
  none: { te: "ఈ నెల నమోదైన కొనుగోళ్లు, అమ్మకాలు లేవు.", en: "No recorded purchases or sales this month." },
  from: { te: "నమోదైన స్టాక్ కదలికల నుండి (సంఖ్య × ధర).", en: "From recorded stock movements (qty × rate)." },
  thisMonth: { te: "ఈ నెల", en: "This month" }, lastMonth: { te: "గత నెల", en: "Last month" },
  billsLink: { te: "కొనుగోలు బిల్లులు", en: "Purchase bills" }, money: { te: "పాత ఆర్థిక విశ్లేషణ", en: "Old money check-up" },
  failed: { te: "తెరవలేకపోయాం.", en: "Could not open." },
};

const shiftMonth = (m: string, n: number) => { const [y, mo] = m.split("-").map(Number); const t = y! * 12 + (mo! - 1) + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };
const prevMonth = (m: string) => shiftMonth(m, -1);

function PackAccounts() {
  const { L, switchLang } = usePackLang();
  const { shops, biz, name } = useChemistShop();
  const now = todayIst().slice(0, 7);
  const [month, setMonth] = useState(now);
  const q = useQuery({
    queryKey: ["pack-accounts", biz, month], enabled: !!biz,
    queryFn: async () => {
      const { data, error } = await supabase.from("stock_movements").select("kind, qty, rate, party, invoice_ref, moved_on")
        .eq("business_id", biz!).gte("moved_on", `${month}-01`).lt("moved_on", `${shiftMonth(month, 1)}-01`).limit(10000);
      if (error) throw error;
      return accountsFor((data ?? []) as Movement[], month);
    },
  });
  const a = q.data;
  return (
    <PackShell title={T.title} L={L} switchLang={switchLang} shop={name}>
      <PackGate L={L} shops={shops} biz={biz}>
        <div className="flex gap-2" role="group">
          {[now, prevMonth(now)].map((m, i) => (
            <button key={m} type="button" aria-pressed={month === m} onClick={() => setMonth(m)} className="min-h-11 rounded-full border px-4 text-sm font-semibold" style={pill(month === m)}>
              {L(i === 0 ? T.thisMonth : T.lastMonth)} · {m}
            </button>
          ))}
        </div>
        {q.isLoading ? <PackNote>…</PackNote> : q.error || !a ? <PackNote>{L(T.failed)}</PackNote> : (
          <>
            <div className="grid grid-cols-3 gap-2">
              {[{ k: T.bought, v: rupees(a.bought), c: P.aqua }, { k: T.sold, v: rupees(a.sold), c: P.acc }, { k: T.bills, v: String(a.bills), c: P.violet }].map((x) => (
                <div key={x.k.en} className="rounded-2xl border p-3 text-center" style={glass}>
                  <p className="text-xs" style={{ color: "rgba(244,250,255,.75)" }}>{L(x.k)}</p>
                  <p className="text-lg font-bold" style={{ color: x.c }}>{x.v}</p>
                </div>
              ))}
            </div>
            {a.bought === 0 && a.sold === 0 ? <PackNote>{L(T.none)}</PackNote> : (
              <div className="rounded-2xl border p-3" style={glass}>
                <p className="mb-2 font-bold">{L(T.bySupplier)}</p>
                {a.bySupplier.map((s) => (
                  <p key={s.party} className="flex justify-between border-t py-1.5 text-sm" style={{ borderColor: "rgba(244,250,255,.12)" }}>
                    <span>{s.party} · {s.bills} {L(T.bills)}</span><span className="font-semibold">{rupees(s.amount)}</span>
                  </p>
                ))}
              </div>
            )}
            {a.noRate > 0 && <PackNote>{a.noRate} {L(T.noRate)}</PackNote>}
            <p className="text-xs" style={{ color: "rgba(244,250,255,.6)" }}>{L(T.from)}</p>
          </>
        )}
        <div className="flex flex-wrap gap-4 text-sm">
          <a href="/pack-bills" className="py-2 underline" style={{ color: P.aqua }}>{L(T.billsLink)}</a>
          <a href="/rx-desk/money" className="py-2 underline" style={{ color: "rgba(244,250,255,.7)" }}>{L(T.money)}</a>
        </div>
      </PackGate>
    </PackShell>
  );
}
