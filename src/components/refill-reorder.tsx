import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { psErrorText, psUi } from "@/lib/patient-shops";
import { cycleRequestId, parseQty, reorderName, rrUi } from "@/lib/refill-reorder";

type Med = { id: string; name: string; dose: string | null; last_refill: string };
const input = "min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

/** Due refill -> pre-order to a joined shop in one tap (reuses submit_preorder; no new database objects). */
export function RefillReorder({ med }: { med: Med }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("1");
  const [biz, setBiz] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const shops = useQuery({
    queryKey: ["patient-shops"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_shops");
      if (error) throw error;
      return data ?? [];
    },
  });
  const active = (shops.data ?? []).filter((s) => s.status === "active");
  const shop = active.find((s) => s.business_id === biz) ?? active[0];
  const send = useMutation({
    mutationFn: async () => {
      const n = parseQty(qty);
      if (!n) throw new Error("bad_items");
      if (!shop) throw new Error("not_joined");
      const { error } = await supabase.rpc("submit_preorder", {
        p_business: shop.business_id,
        p_request: await cycleRequestId(med.id, med.last_refill, shop.business_id),
        p_note: t(rrUi.note),
        p_items: [{ name: reorderName(med.name, med.dose), qty: n }],
      });
      if (error) throw new Error(error.message);
      return shop.shop_name;
    },
    onSuccess: (name) => {
      setSentTo(name);
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["patient-preorders"] });
    },
  });

  if (sentTo)
    return (
      <p role="status" className="mt-2 rounded-lg bg-secondary p-2 text-sm font-semibold">
        {t(rrUi.sent).replace("{shop}", sentTo)}{" "}
        <Link to="/my-shops" className="underline">
          {t(rrUi.see)}
        </Link>
      </p>
    );
  if (shops.isPending) return null;
  if (shops.error || active.length === 0)
    return (
      <Link
        to="/my-shops"
        className="mt-2 flex min-h-11 items-center justify-center rounded-lg border-2 border-dashed text-sm font-semibold"
      >
        {t(rrUi.joinFirst)}
      </Link>
    );
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 min-h-11 w-full rounded-lg bg-primary text-sm font-bold text-primary-foreground"
      >
        {t(rrUi.reorder)}
      </button>
    );
  return (
    <div className="mt-2 space-y-2 rounded-lg border-2 border-primary p-3">
      {active.length > 1 && (
        <label className="block text-sm font-semibold">
          {t(rrUi.shop)}
          <select
            value={shop?.business_id}
            onChange={(e) => setBiz(e.target.value)}
            className={input}
          >
            {active.map((s) => (
              <option key={s.business_id} value={s.business_id}>
                {s.shop_name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block text-sm font-semibold">
        {t(rrUi.qty)}
        <input
          value={qty}
          onChange={(e) => {
            setQty(e.target.value);
            send.reset();
          }}
          inputMode="numeric"
          maxLength={4}
          className={input}
        />
      </label>
      {send.error && (
        <p role="alert" className="text-destructive">
          {t(psErrorText(send.error.message))}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={send.isPending}
          onClick={() => send.mutate()}
          className="min-h-11 flex-1 rounded-lg bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50"
        >
          {send.isPending
            ? t(psUi.loading)
            : t(rrUi.reorderTo).replace("{shop}", shop?.shop_name ?? "")}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-11 rounded-lg border-2 px-3 text-sm font-semibold"
        >
          {t(rrUi.close)}
        </button>
      </div>
    </div>
  );
}
