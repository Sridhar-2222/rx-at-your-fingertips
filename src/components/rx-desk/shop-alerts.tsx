// Rx Desk 🔔 button (owner, 17 Dec 2026): one tap switches on phone alerts for this phone, so a customer's
// "Is it available?" rings it. Reuses the existing reminders switch (same push_subscriptions row, same key).
import { useEffect, useState } from "react";
import { reminderState, turnOnReminders } from "@/components/phone-reminders";
import { desk } from "@/components/rx-desk/desk-shell";
import { useLang } from "@/lib/i18n";
import { shopAlertUi, shopAlertView, type AlertState } from "@/lib/shop-alerts";

export function ShopAlertsButton() {
  const { t, lang } = useLang();
  const [state, setState] = useState<AlertState>("checking");
  const [err, setErr] = useState(false);
  useEffect(() => { reminderState().then(setState).catch(() => setState("unsupported")); }, []);
  const view = shopAlertView(state);
  if (view.kind === "none") return null;
  if (view.kind === "note") return <p className="text-sm font-semibold">{t(view.text!)}</p>;
  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={view.busy}
        onClick={async () => {
          setErr(false); setState("busy");
          try { setState(await turnOnReminders(lang === "en" ? "en" : "te")); } catch { setErr(true); setState("off"); }
        }}
        className={`${desk.btn} ${desk.ghost} w-full disabled:opacity-50`}
      >
        {t(view.text!)}
      </button>
      {err && <p role="alert" className="text-sm text-destructive">{t(shopAlertUi.failed)}</p>}
    </div>
  );
}
