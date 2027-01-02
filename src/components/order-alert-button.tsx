// Chemist: one tap turns on phone alerts for answered orders. Hidden once on for this account on this phone.
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { reminderState, turnOnReminders } from "@/components/phone-reminders";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { orderAlertUi as u } from "@/lib/trade-alert";

/** The browser may hold another account's subscription (shared phone), so "on" needs this account's own saved row. */
async function onForMe(): Promise<boolean> {
  if ((await reminderState()) !== "on") return false;
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (!sub) return false;
  const { data, error } = await (supabase as unknown as SupabaseClient).from("push_subscriptions").select("id").eq("endpoint", sub.endpoint).maybeSingle();
  if (error) throw error;
  return !!data;
}

export function OrderAlertButton() {
  const { t, lang } = useLang();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<keyof typeof u | null>(null);
  useEffect(() => {
    let live = true;
    onForMe().catch(() => false).then((on) => { if (live) setShow(!on); });
    return () => { live = false; };
  }, []);

  async function turnOn() {
    setBusy(true); setMsg(null);
    try {
      const s = await turnOnReminders(lang === "en" ? "en" : "te");
      if (s === "on") { setShow(false); setMsg("isOn"); }
      else setMsg(s === "unsupported" || s === "blocked" || s === "notReady" ? s : "failed");
    } catch (e) {
      // 42501: this phone's subscription belongs to another account; never take over its medicine reminders.
      setMsg((e as { code?: string } | null)?.code === "42501" ? "otherAccount" : "failed");
    } finally { setBusy(false); }
  }

  return (
    <>
      {show && (
        <button type="button" disabled={busy} onClick={() => void turnOn()}
          className="min-h-14 w-full rounded-xl border-2 border-primary px-4 text-lg font-bold text-primary disabled:opacity-50">{t(u.on)}</button>
      )}
      {msg && <p role={msg === "isOn" ? "status" : "alert"} className={`font-semibold ${msg === "isOn" ? "text-primary" : "text-destructive"}`}>{t(u[msg])}</p>}
    </>
  );
}
