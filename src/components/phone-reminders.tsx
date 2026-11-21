// "Reminders on this phone" (owner, 19 Nov 2026, step 7c; 21 Nov 2026: switched on by the same Save tap that sets a
// reminder, plus "Send a test reminder now"). Allow notifications → this phone's browser push subscription is saved
// (owner-only table). Turn off removes it. Honest states: not supported, blocked, not set up yet.
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Bell, BellOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { qrUi } from "@/lib/quick-reminder";
import { unb64u } from "@/lib/web-push";

const db = () => supabase as unknown as SupabaseClient;
const p = (en: string, te: string) => ({ en, te });
const ui = {
  title: p("Reminders on this phone", "ఈ ఫోన్‌లో రిమైండర్లు"),
  on: p("🔔 Turn on medicine reminders", "🔔 మందుల రిమైండర్లు ఆన్ చేయండి"), off: p("Turn off reminders", "రిమైండర్లు ఆపండి"),
  isOn: p("Reminders are on for this phone.", "ఈ ఫోన్‌కు రిమైండర్లు ఆన్‌లో ఉన్నాయి."),
  unsupported: p("This phone's browser cannot show reminders. Open the app in Chrome, or add it to the home screen.", "ఈ బ్రౌజర్ రిమైండర్లు చూపలేదు. Chromeలో తెరవండి లేదా హోమ్ స్క్రీన్‌కు చేర్చండి."),
  blocked: p("Notifications are blocked. Chrome ⋮ → Settings → Notifications → allow this site.", "నోటిఫికేషన్లు బ్లాక్ అయ్యాయి. Chrome ⋮ → Settings → Notifications → ఈ సైట్‌ను అనుమతించండి."),
  notReady: p("Reminders are not switched on by the app owner yet.", "రిమైండర్లు ఇంకా ప్రారంభం కాలేదు."),
  failed: p("Couldn't turn on. Try again.", "ఆన్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
};
export type ReminderState = "checking" | "off" | "on" | "unsupported" | "blocked" | "notReady" | "busy";

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  return Promise.race([navigator.serviceWorker.ready, new Promise<null>((ok) => setTimeout(() => ok(null), 5000))]);
}
const supported = () => typeof window !== "undefined" && "Notification" in window && "PushManager" in window;

export async function reminderState(): Promise<ReminderState> {
  if (!supported()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const reg = await registration();
  if (!reg) return "unsupported";
  return (await reg.pushManager.getSubscription()) ? "on" : "off";
}

/** Turns reminders on for this phone (asks permission once). Safe to call when already on. */
export async function turnOnReminders(lang: "en" | "te"): Promise<ReminderState> {
  if (!supported()) return "unsupported";
  const keyRes = await fetch("/api/push-key");
  if (!keyRes.ok) return "notReady";
  const { key } = (await keyRes.json()) as { key: string };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "blocked" : "off";
  const reg = await registration();
  if (!reg) return "unsupported";
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(key) as BufferSource }));
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const { error } = await db().from("push_subscriptions").upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang }, { onConflict: "endpoint" });
  if (error) { await sub.unsubscribe().catch(() => {}); throw error; }
  return "on";
}

export function PhoneReminders({ refresh = 0 }: { refresh?: number }) {
  const { t, lang } = useLang();
  const l = lang === "en" ? "en" : "te";
  const [state, setState] = useState<ReminderState>("checking");
  const [err, setErr] = useState(false);
  const [test, setTest] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  useEffect(() => { reminderState().then(setState).catch(() => setState("unsupported")); }, [refresh]);

  async function turnOn() {
    setErr(false); setState("busy");
    try { setState(await turnOnReminders(l)); } catch { setErr(true); setState("off"); }
  }
  async function turnOff() {
    setState("busy");
    try {
      const reg = await registration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) { await db().from("push_subscriptions").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
      setState("off");
    } catch { setState("on"); }
  }
  async function sendTest() {
    setTest("busy");
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch(`/api/push-test?lang=${l}`, { method: "POST", headers: { authorization: `Bearer ${data.session?.access_token ?? ""}` } });
      setTest(r.ok ? "sent" : "failed");
    } catch { setTest("failed"); }
  }

  return (
    <section className="space-y-2 rounded-2xl border-2 border-primary/40 bg-card p-3">
      <h2 className="flex items-center gap-2 font-bold">{state === "on" ? <Bell aria-hidden className="h-5 w-5 text-primary" /> : <BellOff aria-hidden className="h-5 w-5" />}{t(ui.title)}</h2>
      {state === "on" ? (
        <>
          <p>{t(ui.isOn)}</p>
          <button type="button" disabled={test === "busy"} onClick={() => void sendTest()} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary disabled:opacity-50">{t(qrUi.test)}</button>
          {test === "sent" && <p role="status" className="text-sm font-semibold text-primary">{t(qrUi.testSent)}</p>}
          {test === "failed" && <p role="alert" className="text-sm text-destructive">{t(qrUi.testFailed)}</p>}
          <button type="button" onClick={() => void turnOff()} className="min-h-11 rounded-lg border px-3 font-semibold">{t(ui.off)}</button>
        </>
      ) : state === "off" || state === "busy" ? (
        <button type="button" disabled={state === "busy"} onClick={() => void turnOn()} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(ui.on)}</button>
      ) : state === "checking" ? null : (
        <p className="text-sm">{t(ui[state])}</p>
      )}
      {err && <p role="alert" className="text-sm text-destructive">{t(ui.failed)}</p>}
    </section>
  );
}
