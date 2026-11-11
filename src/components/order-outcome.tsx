import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { WhatsAppShare } from "@/components/whatsapp-share";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  missedNote,
  missedShortageRows,
  ooUi,
  orderOutcome,
  outcomeMessage,
  type OutcomeItem,
} from "@/lib/order-outcome";

type Props = {
  orderId: string;
  biz: string;
  status: string;
  createdAt: string;
  shopName: string;
  distributorName: string;
  items: readonly OutcomeItem[];
  receiptLines: readonly { order_item_id: string; received_qty: number }[] | null | undefined;
  hasReceipt: boolean;
};

/** Chemist: what arrived and what did not for one order, a WhatsApp summary, and one tap to re-list missed items. */
export function OrderOutcomePanel({
  orderId,
  biz,
  status,
  createdAt,
  shopName,
  distributorName,
  items,
  receiptLines,
  hasReceipt,
}: Props) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const o = orderOutcome(status, items, receiptLines, hasReceipt);
  const note = missedNote(orderId);
  // Has this order's missed list already been put back? (same marker in the shop's shortage notes)
  const already = useQuery({
    queryKey: ["missed-added", biz, orderId],
    enabled: o.state !== null && o.missed.length > 0,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("shortage_items")
        .select("id", { count: "exact", head: true })
        .eq("business_id", biz)
        .eq("note", note);
      if (error) throw error;
      return (count ?? 0) > 0;
    },
  });
  const add = useMutation({
    mutationFn: async () => {
      // Check again at the moment of the tap so two taps (or two phones) cannot add the list twice.
      const { count, error: e1 } = await supabase
        .from("shortage_items")
        .select("id", { count: "exact", head: true })
        .eq("business_id", biz)
        .eq("note", note);
      if (e1) throw e1;
      if ((count ?? 0) > 0) return "already" as const;
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("shortage_items")
        .insert(
          missedShortageRows(orderId, o).map((r) => ({
            ...r,
            business_id: biz,
            created_by: u.user!.id,
          })),
        );
      if (error) throw error;
      return "added" as const;
    },
    onSuccess: (r) => {
      setMsg({ ok: true, text: t(r === "added" ? ooUi.added : ooUi.alreadyAdded) });
      qc.invalidateQueries({ queryKey: ["missed-added", biz, orderId] });
      qc.invalidateQueries({ queryKey: ["shortages", biz] });
    },
    onError: () => setMsg({ ok: false, text: t(ooUi.failed) }),
  });
  if (o.state === null) return null;
  const done = already.data === true;
  return (
    <section
      className="mt-3 space-y-2 rounded-lg border-2 border-primary/30 p-3"
      aria-label={t(ooUi.title)}
      data-testid="order-outcome"
    >
      <p className="font-bold text-primary">
        {t(ooUi.title)} · {o.totals.got} {t(ooUi.of)} {o.totals.asked}
      </p>
      {o.state === "not_supplied" && <p className="text-sm">{t(ooUi.notSupplied)}</p>}
      {o.received.length > 0 && (
        <div>
          <p className="text-sm font-semibold">
            ✅ {t(ooUi.received)} ({o.received.length})
          </p>
          <ul className="text-sm">
            {o.received.map((l) => (
              <li key={l.name} className="flex justify-between gap-2">
                <span className="min-w-0 break-words">{l.name}</span>
                <span className="shrink-0 font-semibold">
                  {l.got}
                  {l.got < l.asked && <> / {l.asked}</>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {o.missed.length > 0 ? (
        <div>
          <p className="text-sm font-semibold text-destructive">
            ❌ {t(ooUi.missed)} ({o.missed.length})
          </p>
          <ul className="text-sm">
            {o.missed.map((l) => (
              <li key={l.name} className="flex justify-between gap-2">
                <span className="min-w-0 break-words">{l.name}</span>
                <span className="shrink-0 font-semibold">{l.missed}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm font-semibold">{t(ooUi.allReceived)}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <WhatsAppShare text={outcomeMessage(shopName, distributorName, createdAt, o)} />
        {o.missed.length > 0 && !done && (
          <button
            type="button"
            disabled={add.isPending || already.isLoading}
            onClick={() => {
              setMsg(null);
              add.mutate();
            }}
            className="min-h-11 rounded-lg border-2 border-primary px-3 font-semibold text-primary disabled:opacity-60"
          >
            {t(ooUi.addMissed)}
          </button>
        )}
        {o.missed.length > 0 && done && (
          <Link
            to="/shortages"
            className="inline-flex min-h-11 items-center rounded-lg border-2 border-primary px-3 font-semibold text-primary"
          >
            {t(ooUi.openShortages)}
          </Link>
        )}
      </div>
      {done && !msg && <p className="text-sm">{t(ooUi.alreadyAdded)}</p>}
      {msg && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`text-sm font-semibold ${msg.ok ? "text-primary" : "text-destructive"}`}
        >
          {msg.text}
        </p>
      )}
    </section>
  );
}
