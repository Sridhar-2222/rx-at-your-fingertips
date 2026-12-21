import { createFileRoute } from "@tanstack/react-router";
// Stock Box, new Pharmacy Pack screen (owner, 21 Dec 2026). The shop's own stock lines (shop_stock_entries, RLS: shop
// members), "Needs review" until a person marks them checked, low stock → shortage, and the bottom box answers
// "how many X". Adding stock still uses the photo flow at /shop-stock. Rules: lib/pack-screens.ts.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { answerStock, filterStock, LOW_AT, rupees, type StockFilter, type StockLine } from "@/lib/pack-screens";
import { glass, P, PackGate, PackNote, PackShell, pill, useChemistShop, usePackLang } from "@/components/pack/pack-shell";

export const Route = createFileRoute("/_authenticated/pack-stock")({
  head: () => ({ meta: [{ title: "స్టాక్ బాక్స్" }, { name: "robots", content: "noindex" }] }),
  component: PackStock,
});

const T = {
  title: { te: "స్టాక్ బాక్స్", en: "Stock Box" },
  all: { te: "అన్నీ", en: "All" }, review: { te: "చూడాలి", en: "Needs review" }, low: { te: "తక్కువ", en: "Low" },
  checked: { te: "చూశారు ✓", en: "Checked ✓" }, markChecked: { te: "చూశాను", en: "Mark checked" },
  toShort: { te: "కొరతలో చేర్చు", en: "Add to shortage" }, added: { te: "కొరతలో చేరింది", en: "Added to shortage" },
  batch: { te: "బ్యాచ్", en: "Batch" }, exp: { te: "గడువు", en: "Exp" }, qty: { te: "సంఖ్య", en: "Qty" },
  add: { te: "+ స్టాక్ చేర్చండి (ఫోటో)", en: "+ Add stock (photo)" },
  ask: { te: "ఎన్ని ఉన్నాయి? ఉదా: డోలో 650 ఎన్ని", en: "How many? e.g. how many Dolo 650" },
  none: { te: "స్టాక్ లైన్లు లేవు.", en: "No stock lines." },
  notIn: { te: "స్టాక్‌లో లేదు", en: "Not in stock" }, total: { te: "మొత్తం", en: "Total" },
  failed: { te: "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి.", en: "Not saved. Try again." },
  oldBook: { te: "పాత స్టాక్ బుక్", en: "Old stock book" },
};

function PackStock() {
  const { L, switchLang } = usePackLang();
  const { shops, biz, name } = useChemistShop();
  const qc = useQueryClient();
  const [f, setF] = useState<StockFilter>("all");
  const [ask, setAsk] = useState("");
  const [asked, setAsked] = useState("");
  const [note, setNote] = useState("");
  const q = useQuery({
    queryKey: ["pack-stock", biz], enabled: !!biz,
    queryFn: async () => {
      const { data, error } = await supabase.from("shop_stock_entries")
        .select("id, product_name, pack, batch, expiry_date, mrp, quantity, review_status")
        .eq("business_id", biz!).order("product_name", { ascending: true }).limit(5000);
      if (error) throw error;
      return (data ?? []) as StockLine[];
    },
  });
  const check = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("shop_stock_entries").update({ review_status: "verified" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["pack-stock", biz] }),
    onError: () => setNote(L(T.failed)),
  });
  const short = useMutation({
    mutationFn: async (r: StockLine) => {
      const { error } = await supabase.from("shortage_items").insert({ business_id: biz!, product_name: r.product_name, qty: 1 });
      if (error) throw error;
    },
    onSuccess: () => setNote(L(T.added)),
    onError: () => setNote(L(T.failed)),
  });
  const rows = q.data ?? [];
  const shown = filterStock(rows, f);
  const answer = asked ? answerStock(rows, asked) : null;
  const count = { all: rows.length, review: filterStock(rows, "review").length, low: filterStock(rows, "low").length };
  return (
    <PackShell title={T.title} L={L} switchLang={switchLang} shop={name}
      bottom={
        <form onSubmit={(e) => { e.preventDefault(); setAsked(ask); }} className="flex gap-2">
          <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={L(T.ask)} aria-label={L(T.ask)}
            className="min-h-14 flex-1 rounded-full border bg-transparent px-5 text-base outline-none" style={{ borderColor: P.acc, color: P.ink }} />
          <button type="submit" className="min-h-14 min-w-14 rounded-full text-xl font-bold" style={{ background: P.acc, color: "#06281c" }} aria-label="Ask">↑</button>
        </form>
      }>
      <PackGate L={L} shops={shops} biz={biz}>
        {answer && (
          <div className="rounded-2xl border p-3" style={{ ...glass, borderColor: P.acc }} role="status">
            {answer.lines.length === 0 ? <p className="font-semibold">“{answer.name}”: {L(T.notIn)}</p> : (
              <>
                <p className="text-lg font-bold">{L(T.total)}: {answer.total}</p>
                {answer.lines.slice(0, 8).map((r) => (
                  <p key={r.id} className="text-sm">{r.product_name} · {L(T.batch)} {r.batch ?? "—"} · {L(T.exp)} {r.expiry_date?.slice(0, 7) ?? "—"} · {r.quantity}</p>
                ))}
              </>
            )}
          </div>
        )}
        <div className="flex gap-2" role="group">
          {(["all", "review", "low"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className="min-h-11 rounded-full border px-4 text-sm font-semibold" style={pill(f === k)}>
              {L(T[k])} · {count[k]}
            </button>
          ))}
        </div>
        {note && <PackNote>{note}</PackNote>}
        {q.isLoading ? <PackNote>…</PackNote> : q.error ? <PackNote>{L(T.failed)}</PackNote> : shown.length === 0 ? <PackNote>{L(T.none)}</PackNote> : (
          <ul className="space-y-2">
            {shown.slice(0, 300).map((r) => (
              <li key={r.id} className="rounded-2xl border p-3" style={glass}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold">{r.product_name}{r.pack ? <span className="text-sm font-normal"> · {r.pack}</span> : null}</p>
                    <p className="text-sm" style={{ color: "rgba(244,250,255,.75)" }}>
                      {L(T.batch)} {r.batch ?? "—"} · {L(T.exp)} {r.expiry_date?.slice(0, 7) ?? "—"}{r.mrp != null ? ` · MRP ${rupees(Number(r.mrp))}` : ""}
                    </p>
                  </div>
                  <p className="text-2xl font-bold" style={{ color: r.quantity <= LOW_AT ? P.coral : P.acc }}>{r.quantity}</p>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {r.review_status === "verified"
                    ? <span className="text-sm font-semibold" style={{ color: P.acc }}>{L(T.checked)}</span>
                    : <button type="button" disabled={check.isPending} onClick={() => check.mutate(r.id)} className="min-h-10 rounded-full border px-3 text-sm font-semibold" style={pill(false, P.aqua)}>{L(T.review)} → {L(T.markChecked)}</button>}
                  {r.quantity <= LOW_AT && <button type="button" disabled={short.isPending} onClick={() => short.mutate(r)} className="min-h-10 rounded-full border px-3 text-sm font-semibold" style={pill(false, P.coral)}>{L(T.toShort)}</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-3 pt-1 text-sm">
          <a href="/shop-stock" className="min-h-11 rounded-full border px-4 py-2 font-semibold" style={pill(false)}>{L(T.add)}</a>
          <a href="/stock-book" className="py-2 underline" style={{ color: "rgba(244,250,255,.7)" }}>{L(T.oldBook)}</a>
        </div>
      </PackGate>
    </PackShell>
  );
}
