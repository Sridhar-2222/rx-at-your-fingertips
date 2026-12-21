import { createFileRoute } from "@tanstack/react-router";
// Purchase bills, new Pharmacy Pack screen (owner, 21 Dec 2026). Lists the purchase invoices this person saved
// (chemist_capture_drafts, operation purchase; RLS shows only one's own drafts), with lines, total (qty × rate) and a
// warning when another bill has the same supplier + invoice number. A new bill still opens the photo flow at
// /purchase-invoice. Rules: lib/pack-screens.ts billsFrom.
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { billsFrom, rupees, type BillDraft } from "@/lib/pack-screens";
import { glass, P, PackGate, PackNote, PackShell, pill, useChemistShop, usePackLang } from "@/components/pack/pack-shell";

export const Route = createFileRoute("/_authenticated/pack-bills")({
  head: () => ({ meta: [{ title: "కొనుగోలు బిల్లులు" }, { name: "robots", content: "noindex" }] }),
  component: PackBills,
});

const T = {
  title: { te: "కొనుగోలు బిల్లులు", en: "Purchase bills" },
  add: { te: "+ కొత్త బిల్లు (ఫోటో)", en: "+ New bill (photo)" },
  recorded: { te: "స్టాక్‌లో చేరింది", en: "Added to stock" }, draft: { te: "డ్రాఫ్ట్: ఇంకా స్టాక్‌లో చేరలేదు", en: "Draft: not in stock yet" },
  lines: { te: "లైన్లు", en: "lines" }, noSupplier: { te: "సరఫరాదారు పేరు లేదు", en: "No supplier name" },
  dup: { te: "ఇదే సరఫరాదారు, ఇదే బిల్లు నంబర్ మరోసారి ఉంది. స్టాక్ రెండుసార్లు చేరకుండా చూడండి.", en: "Same supplier and bill number saved again. Check stock is not added twice." },
  none: { te: "ఇంకా కొనుగోలు బిల్లులు లేవు.", en: "No purchase bills yet." },
  onlyMine: { te: "మీరు సేవ్ చేసిన బిల్లులు మాత్రమే కనిపిస్తాయి.", en: "Only bills you saved are shown." },
  accounts: { te: "లెక్కలు చూడండి", en: "See accounts" }, open: { te: "తెరవండి", en: "Open" },
  failed: { te: "తెరవలేకపోయాం.", en: "Could not open." },
};

function PackBills() {
  const { L, switchLang } = usePackLang();
  const { shops, biz, name } = useChemistShop();
  const q = useQuery({
    queryKey: ["pack-bills", biz], enabled: !!biz,
    queryFn: async () => {
      const { data, error } = await supabase.from("chemist_capture_drafts").select("id, status, recorded_at, created_at, details")
        .eq("business_id", biz!).eq("operation", "purchase").order("created_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return billsFrom((data ?? []) as BillDraft[]);
    },
  });
  const bills = q.data ?? [];
  return (
    <PackShell title={T.title} L={L} switchLang={switchLang} shop={name}
      bottom={<a href="/purchase-invoice" className="flex min-h-14 items-center justify-center rounded-full text-base font-bold" style={{ background: P.aqua, color: "#04262b" }}>{L(T.add)}</a>}>
      <PackGate L={L} shops={shops} biz={biz}>
        {q.isLoading ? <PackNote>…</PackNote> : q.error ? <PackNote>{L(T.failed)}</PackNote> : bills.length === 0 ? <PackNote>{L(T.none)}</PackNote> : (
          <ul className="space-y-2">
            {bills.map((b) => (
              <li key={b.id} className="rounded-2xl border p-3" style={{ ...glass, borderColor: b.dup ? P.coral : glass.borderColor }}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold">{b.supplier || L(T.noSupplier)}{b.invoice ? ` · ${b.invoice}` : ""}</p>
                    <p className="text-sm" style={{ color: "rgba(244,250,255,.75)" }}>{b.date} · {b.lines} {L(T.lines)}</p>
                  </div>
                  <p className="text-xl font-bold" style={{ color: P.aqua }}>{b.total ? rupees(b.total) : "—"}</p>
                </div>
                <p className="mt-1 text-sm font-semibold" style={{ color: b.recorded ? P.acc : P.violet }}>{L(b.recorded ? T.recorded : T.draft)}</p>
                {b.dup > 0 && <p role="alert" className="mt-1 text-sm font-semibold" style={{ color: P.coral }}>{L(T.dup)}</p>}
                {!b.recorded && <a href="/purchase-invoice" className="mt-2 inline-block min-h-10 rounded-full border px-3 py-1.5 text-sm font-semibold" style={pill(false, P.aqua)}>{L(T.open)}</a>}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs" style={{ color: "rgba(244,250,255,.6)" }}>{L(T.onlyMine)}</p>
        <a href="/pack-accounts" className="inline-block py-2 text-sm underline" style={{ color: P.acc }}>{L(T.accounts)}</a>
      </PackGate>
    </PackShell>
  );
}
