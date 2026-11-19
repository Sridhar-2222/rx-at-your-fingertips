// "Reminders on this phone" (owner, 19 Nov 2026, step 7c). One tap: allow notifications → this phone's browser
// push subscription is saved (owner-only table). Turn off removes it. The server sends at most one reminder per
// time slot, never with medicine names. Honest states: not supported, blocked, not set up yet.
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Bell, BellOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { unb64u } from "@/lib/web-push";

const db = () => supabase as unknown as SupabaseClient;
const p = (en: string, te: string) => ({ en, te });
const ui = {
  title: p("Reminders on this phone", "ఈ ఫోన్‌లో రిమైండర్లు"),
  on: p("🔔 Turn on medicine reminders", "🔔 మందుల రిమైండర్లు ఆన్ చేయండి"), off: p("Turn off reminders", "రిమైండర్లు ఆపండి"),
  isOn: p("Reminders are on for this phone. They come at your medicine times, even when the app is closed.", "ఈ ఫోన్‌కు రిమైండర్లు ఆన్‌లో ఉన్నాయి. యాప్ మూసి ఉన్నా మీ మందుల సమయానికి వస్తాయి."),
  note: p("The message says only 'Time for your morning medicines' — never the medicine names.", "సందేశంలో 'ఉదయం మందుల సమయం' అని మాత్రమే ఉంటుంది — మందుల పేర్లు ఉండవు."),
  unsupported: p("This phone's browser cannot show reminders. Open the app in Chrome, or add it to the home screen.", "ఈ బ్రౌజర్ రిమైండర్లు చూపలేదు. Chromeలో తెరవండి లేదా హోమ్ స్క్రీన్‌కు చేర్చండి."),
  blocked: p("Notifications are blocked. Chrome ⋮ → Settings → Notifications → allow this site.", "నోటిఫికేషన్లు బ్లాక్ అయ్యాయి. Chrome ⋮ → Settings → Notifications → ఈ సైట్‌ను అనుమతించండి."),
  notReady: p("Reminders are not switched on by the app owner yet.", "రిమైండర్లు ఇంకా ప్రారంభం కాలేదు."),
  failed: p("Couldn't turn on. Try again.", "ఆన్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
};

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  return Promise.race([navigator.serviceWorker.ready, new Promise<null>((ok) => setTimeout(() => ok(null), 5000))]);
}

export function PhoneReminders() {
  const { t, lang } = useLang();
  const [state, setState] = useState<"checking" | "off" | "on" | "unsupported" | "blocked" | "notReady" | "busy">("checking");
  const [err, setErr] = useState(false);
  useEffect(() => {
    (async () => {
      if (typeof window === "undefined" || !("Notification" in window) || !("PushManager" in window)) { setState("unsupported"); return; }
      if (Notification.permission === "denied") { setState("blocked"); return; }
      const reg = await registration();
      if (!reg) { setState("unsupported"); return; }
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    setErr(false); setState("busy");
    try {
      const keyRes = await fetch("/api/push-key");
      if (!keyRes.ok) { setState("notReady"); return; }
      const { key } = (await keyRes.json()) as { key: string };
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setState(perm === "denied" ? "blocked" : "off"); return; }
      const reg = await registration();
      if (!reg) { setState("unsupported"); return; }
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(key) as BufferSource }));
      const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const { error } = await db().from("push_subscriptions").upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang: lang === "en" ? "en" : "te" }, { onConflict: "endpoint" });
      if (error) { await sub.unsubscribe().catch(() => {}); throw error; }
      setState("on");
    } catch { setErr(true); setState("off"); }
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

  return (
    <section className="space-y-2 rounded-2xl border-2 border-primary/40 bg-card p-3">
      <h2 className="flex items-center gap-2 font-bold">{state === "on" ? <Bell aria-hidden className="h-5 w-5 text-primary" /> : <BellOff aria-hidden className="h-5 w-5" />}{t(ui.title)}</h2>
      {state === "on" ? (
        <>
          <p>{t(ui.isOn)}</p>
          <button type="button" onClick={() => void turnOff()} className="min-h-11 rounded-lg border px-3 font-semibold">{t(ui.off)}</button>
        </>
      ) : state === "off" || state === "busy" ? (
        <button type="button" disabled={state === "busy"} onClick={() => void turnOn()} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(ui.on)}</button>
      ) : state === "checking" ? null : (
        <p className="text-sm">{t(ui[state])}</p>
      )}
      {err && <p role="alert" className="text-sm text-destructive">{t(ui.failed)}</p>}
      <p className="text-xs text-muted-foreground">{t(ui.note)}</p>
    </section>
  );
}
