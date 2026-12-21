import { createFileRoute } from "@tanstack/react-router";
// Shortage & orders, new Pharmacy Pack screen (owner, 21 Dec 2026). The shop's shortage list (shortage_items, RLS: shop
// members) in three steps: Short → Ordered → Supplied (database statuses open / ordered / done). "Make order list" shows a
// plain list to read out or show the supplier and, after a yes, marks those items ordered. Nothing is sent by WhatsApp
// (hard rule, 21 Nov 2026). Ordering from a linked distributor inside the app stays on the old screen /shortages.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { todayIst } from "@/lib/iso-date";
import { orderText, type ShortageItem } from "@/lib/pack-screens";
import { glass, P, PackGate, PackNote, PackShell, pill, useChemistShop, usePackLang } from "@/components/pack/pack-shell";

export const Route = createFileRoute("/_authenticated/pack-shortage")({
  head: () => ({ meta: [{ title: "కొరత & ఆర్డర్లు" }, { name: "robots", content: "noindex" }] }),
  component: PackShortage,
});

const T = {
  title: { te: "కొరత & ఆర్డర్లు", en: "Shortage & orders" },
  open: { te: "కొరత", en: "Short" }, ordered: { te: "ఆర్డర్ ఇచ్చారు", en: "Ordered" }, done: { te: "వచ్చింది", en: "Supplied" },
  make: { te: "ఆర్డర్ లిస్ట్ చేయండి", en: "Make order list" },
  sent: { te: "ఆర్డర్ ఇచ్చాను", en: "I placed this order" }, close: { te: "మూసివేయి", en: "Close" },
  supplied: { te: "వచ్చింది", en: "Supplied" }, notCame: { te: "రాలేదు", en: "Not supplied" },
  add: { te: "కొరత చేర్చండి: పేరు, సంఖ్య (ఉదా: Dolo 650 10)", en: "Add shortage: name and qty (e.g. Dolo 650 10)" },
  none: { te: "ఈ జాబితా ఖాళీ.", en: "Nothing here." },
  draftNote: { te: "ఈ లిస్ట్‌ను సరఫరాదారుకి చదివి చెప్పండి లేదా చూపించండి. యాప్ దీన్ని WhatsAppలో పంపదు.", en: "Read this list out or show it to the supplier. The app does not send it on WhatsApp." },
  distributor: { te: "యాప్‌లో డిస్ట్రిబ్యూటర్‌కి ఆర్డర్ (పాత స్క్రీన్)", en: "Order from a distributor in the app (old screen)" },
  failed: { te: "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి.", en: "Not saved. Try again." },
};

/** "Dolo 650 10" → name "Dolo 650", qty 10; a name alone → qty 1. */
function parseAdd(s: string): { name: string; qty: number } | null {
  const t = s.trim().replace(/\s+/g, " ");
  if (!t) return null;
  const m = t.match(/^(.*\S)\s+[x×]?\s*(\d{1,5})$/i);
  if (m && m[1]!.trim()) return { name: m[1]!.trim().slice(0, 200), qty: Math.max(1, Number(m[2])) };
  return { name: t.slice(0, 200), qty: 1 };
}

function PackShortage() {
  const { L, switchLang } = usePackLang();
  const { shops, biz, name } = useChemistShop();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"open" | "ordered" | "done">("open");
  const [add, setAdd] = useState("");
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const key = ["pack-shortage", biz];
  const q = useQuery({
    queryKey: key, enabled: !!biz,
    queryFn: async () => {
      const { data, error } = await supabase.from("shortage_items").select("id, product_name, qty, note, status, updated_at")
        .eq("business_id", biz!).order("updated_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return (data ?? []) as ShortageItem[];
    },
  });
  const done = () => void qc.invalidateQueries({ queryKey: key });
  const insert = useMutation({
    mutationFn: async (v: { name: string; qty: number }) => {
      const { error } = await supabase.from("shortage_items").insert({ business_id: biz!, product_name: v.name, qty: v.qty });
      if (error) throw error;
    },
    onSuccess: () => { setAdd(""); setNote(""); done(); }, onError: () => setNote(L(T.failed)),
  });
  const move = useMutation({
    mutationFn: async (v: { ids: string[]; status: string }) => {
      const { error } = await supabase.from("shortage_items").update({ status: v.status }).in("id", v.ids);
      if (error) throw error;
    },
    onSuccess: () => { setNote(""); done(); }, onError: () => setNote(L(T.failed)),
  });
  const items = q.data ?? [];
  const list = items.filter((i) => i.status === tab);
  const openIds = items.filter((i) => i.status === "open").map((i) => i.id);
  const count = (s: string) => items.filter((i) => i.status === s).length;
  return (
    <PackShell title={T.title} L={L} switchLang={switchLang} shop={name}
      bottom={
        <form onSubmit={(e) => { e.preventDefault(); const v = parseAdd(add); if (v && biz) insert.mutate(v); }} className="flex gap-2">
          <input value={add} onChange={(e) => setAdd(e.target.value)} placeholder={L(T.add)} aria-label={L(T.add)}
            className="min-h-14 flex-1 rounded-full border bg-transparent px-5 text-base outline-none" style={{ borderColor: P.coral, color: P.ink }} />
          <button type="submit" disabled={insert.isPending} className="min-h-14 min-w-14 rounded-full text-xl font-bold" style={{ background: P.coral, color: "#2a0d06" }} aria-label="Add">+</button>
        </form>
      }>
      <PackGate L={L} shops={shops} biz={biz}>
        <div className="flex gap-2" role="group">
          {(["open", "ordered", "done"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className="min-h-11 rounded-full border px-4 text-sm font-semibold" style={pill(tab === k, P.coral)}>
              {L(T[k])} · {count(k)}
            </button>
          ))}
        </div>
        {note && <PackNote>{note}</PackNote>}
        {tab === "open" && openIds.length > 0 && !draft && (
          <button type="button" onClick={() => setDraft(orderText(items, name || "Shop", todayIst()))} className="min-h-12 w-full rounded-full text-base font-bold" style={{ background: P.coral, color: "#2a0d06" }}>
            {L(T.make)} ({openIds.length})
          </button>
        )}
        {draft && (
          <div className="space-y-2 rounded-2xl border p-3" style={{ ...glass, borderColor: P.coral }}>
            <pre className="whitespace-pre-wrap text-base">{draft}</pre>
            <p className="text-sm" style={{ color: "rgba(244,250,255,.75)" }}>{L(T.draftNote)}</p>
            <div className="flex gap-2">
              <button type="button" disabled={move.isPending} onClick={() => { move.mutate({ ids: openIds, status: "ordered" }); setDraft(""); setTab("ordered"); }}
                className="min-h-11 rounded-full px-4 text-sm font-bold" style={{ background: P.coral, color: "#2a0d06" }}>{L(T.sent)}</button>
              <button type="button" onClick={() => setDraft("")} className="min-h-11 px-3 text-sm underline">{L(T.close)}</button>
            </div>
          </div>
        )}
        {q.isLoading ? <PackNote>…</PackNote> : q.error ? <PackNote>{L(T.failed)}</PackNote> : list.length === 0 ? <PackNote>{L(T.none)}</PackNote> : (
          <ul className="space-y-2">
            {list.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 rounded-2xl border p-3" style={glass}>
                <div>
                  <p className="text-lg font-bold">{i.product_name}</p>
                  <p className="text-sm" style={{ color: "rgba(244,250,255,.75)" }}>× {i.qty}{i.note ? ` · ${i.note}` : ""}</p>
                </div>
                {tab === "ordered" && (
                  <div className="flex flex-col gap-1">
                    <button type="button" disabled={move.isPending} onClick={() => move.mutate({ ids: [i.id], status: "done" })} className="min-h-10 rounded-full border px-3 text-sm font-semibold" style={pill(false)}>{L(T.supplied)}</button>
                    <button type="button" disabled={move.isPending} onClick={() => move.mutate({ ids: [i.id], status: "open" })} className="min-h-10 px-3 text-xs underline">{L(T.notCame)}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <a href="/shortages" className="inline-block py-2 text-sm underline" style={{ color: "rgba(244,250,255,.7)" }}>{L(T.distributor)}</a>
      </PackGate>
    </PackShell>
  );
}
