import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { BellRing } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { parseItems } from "@/lib/patient-shops";
import {
  addDismissed,
  alertKey,
  DISMISS_KEY,
  paUi,
  parseDismissed,
  pickupAlerts,
} from "@/lib/pickup-alerts";

function readDismissed(): string[] {
  try {
    return parseDismissed(window.localStorage.getItem(DISMISS_KEY));
  } catch {
    return [];
  }
}

/** Patient banner: pre-orders the shop marked ready (or recently not available). Refreshes every minute. */
export function PickupAlerts({ showViewLink = true }: { showViewLink?: boolean }) {
  const { t } = useLang();
  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => setDismissed(readDismissed()), []);
  const list = useQuery({
    queryKey: ["patient-preorders"],
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_preorders");
      if (error) throw error;
      return data ?? [];
    },
  });
  const alerts = useMemo(
    () => pickupAlerts(list.data ?? [], new Set(dismissed), Date.now()),
    [list.data, dismissed],
  );
  const dismiss = (key: string) => {
    const next = addDismissed(dismissed, key);
    setDismissed(next);
    try {
      window.localStorage.setItem(DISMISS_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: hidden for this visit only */
    }
  };
  if (alerts.length === 0) return null;
  return (
    <div className="space-y-2" aria-live="polite">
      {alerts.map((a) => (
        <div
          key={a.id}
          role="status"
          className={`rounded-2xl border-2 p-3 ${a.kind === "ready" ? "border-primary bg-primary text-primary-foreground" : "border-destructive bg-destructive/5"}`}
        >
          <p className="flex items-start gap-2 font-bold">
            <BellRing className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <span className="min-w-0 break-words">
              {t(a.kind === "ready" ? paUi.ready : paUi.unavailable).replace("{shop}", a.shop_name)}
            </span>
          </p>
          <p className="mt-1 break-words text-sm">
            {parseItems(a.items)
              .map((i) => `${i.name} × ${i.qty}`)
              .join(", ")}
          </p>
          {a.shop_reply && (
            <p className="mt-1 break-words text-sm font-semibold">
              {t(paUi.shopSays)} {a.shop_reply}
            </p>
          )}
          {a.kind === "unavailable" && <p className="mt-1 text-sm">{t(paUi.unavailableHint)}</p>}
          <div className="mt-2 flex gap-2">
            {showViewLink && (
              <Link
                to="/my-shops"
                className={`flex min-h-11 flex-1 items-center justify-center rounded-lg border-2 text-sm font-bold ${a.kind === "ready" ? "border-primary-foreground" : ""}`}
              >
                {t(paUi.view)}
              </Link>
            )}
            <button
              type="button"
              onClick={() => dismiss(alertKey(a))}
              className={`min-h-11 flex-1 rounded-lg text-sm font-bold ${a.kind === "ready" ? "bg-primary-foreground text-primary" : "border-2"}`}
            >
              {t(paUi.gotIt)}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
