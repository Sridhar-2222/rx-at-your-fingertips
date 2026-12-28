// Warns when this supplier's invoice number is already in the shop's purchase photos (lib/duplicate-invoice.ts).
// Read only; it never blocks saving.
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { invoiceKey, sameInvoice, type InvoiceDraft } from "@/lib/duplicate-invoice";

const ui = {
  dup: { en: "This supplier's invoice number is already saved", te: "ఈ సరఫరాదారు ఇన్వాయిస్ సంఖ్య ఇప్పటికే సేవ్ అయింది" },
  check: { en: "Check it is not the same bill, so stock is not added twice.", te: "అదే బిల్లు కాదని చూడండి, స్టాక్ రెండుసార్లు చేరకుండా." },
  recorded: { en: "recorded", te: "నమోదైంది" }, draft: { en: "draft", te: "డ్రాఫ్ట్" },
};

export function DuplicateInvoiceNote({ biz, selfId, supplier, invoice }: { biz: string; selfId: string; supplier: string; invoice: string }) {
  const { t } = useLang();
  const [key, setKey] = useState("");
  useEffect(() => { const h = setTimeout(() => setKey(invoiceKey(supplier, invoice)), 600); return () => clearTimeout(h); }, [supplier, invoice]);
  const q = useQuery({
    queryKey: ["dup-invoice", biz, key],
    enabled: !!key,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("chemist_capture_drafts").select("id, status, recorded_at, created_at, details")
        .eq("business_id", biz).eq("operation", "purchase").order("created_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return (data ?? []) as InvoiceDraft[];
    },
  });
  const hits = key && q.data ? sameInvoice(q.data, selfId, supplier, invoice) : [];
  if (!hits.length) return null;
  const h = hits[0]!;
  const when = new Date(h.recorded_at ?? h.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return (
    <div role="alert" className="rounded-lg border-2 border-destructive bg-destructive/5 p-3 text-sm">
      <p className="font-semibold text-destructive">{t(ui.dup)} ({when}, {t(h.recorded_at ? ui.recorded : ui.draft)}{hits.length > 1 ? ` · ${hits.length}` : ""})</p>
      <p>{t(ui.check)}</p>
    </div>
  );
}
