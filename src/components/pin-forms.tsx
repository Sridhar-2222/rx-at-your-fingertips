// PIN sign-in screens (src/lib/pin.ts). SetPin: right after the first entry from WhatsApp (no "Later" since 17 Dec 2026). PinSignIn: number + PIN,
// first thing on /auth, so a person never has to go back to the bot or wait for an email.
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { PIN_PHONE_KEY, pinOk, pinText, waNumber } from "@/lib/pin";
import { pinUi } from "@/lib/my-pin";

const box = "min-h-14 w-full rounded-xl border-2 px-3 text-center text-2xl tracking-[0.5em]";
const btn = "min-h-14 w-full rounded-xl bg-primary px-4 text-xl font-bold text-primary-foreground disabled:opacity-40";
const digits = (s: string, n: number) => s.replace(/[^0-9]/g, "").slice(0, n);

export function SetPin({ onDone, onKeep }: { onDone: () => void; onKeep?: () => void }) {
  const { t } = useLang();
  const [a, setA] = useState(""); const [b, setB] = useState("");
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  async function save() {
    if (!pinOk(a)) return setErr(t(pinText.weak));
    if (a !== b) return setErr(t(pinText.mismatch));
    setBusy(true);
    const r = await supabase.rpc("set_my_pin" as never, { p_pin: a } as never);
    setBusy(false);
    if (r.error || r.data !== true) return setErr(t(pinText.failed));
    onDone();
  }
  return (
    <section className="space-y-3 rounded-2xl border-2 border-primary bg-primary/5 p-4 text-left">
      <h2 className="text-2xl font-bold">🔐 {t(onKeep ? pinUi.newPinTitle2 : pinText.setTitle)}</h2>
      <p>{t(onKeep ? pinUi.newPinNote : pinText.setNote)}</p>
      <input className={box} type="password" inputMode="numeric" autoComplete="new-password" aria-label={t(pinText.pin)} value={a} onChange={(e) => setA(digits(e.target.value, 4))} />
      <input className={box} type="password" inputMode="numeric" autoComplete="new-password" aria-label={t(pinText.again)} placeholder={t(pinText.again)} value={b} onChange={(e) => setB(digits(e.target.value, 4))} />
      {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
      <button type="button" className={btn} disabled={busy || a.length < 4 || b.length < 4} onClick={() => void save()}>{t(pinText.save)}</button>
      {onKeep && <button type="button" onClick={onKeep} className="min-h-12 w-full font-semibold text-primary underline">{t(pinUi.keepOld)}</button>}
    </section>
  );
}

export function PinSignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const { t } = useLang();
  const [phone, setPhone] = useState(() => { try { return localStorage.getItem(PIN_PHONE_KEY) ?? ""; } catch { return ""; } });
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  async function open() {
    const number = waNumber(phone);
    if (!number) return setErr(t(pinText.wrong));
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/pin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ number, pin }) });
      const a = (await r.json()) as { ok: boolean; token_hash?: string; error?: string };
      if (!a.ok || !a.token_hash) {
        setPin("");
        return setErr(t(a.error === "locked" ? pinText.locked : a.error === "no_pin" ? pinText.noPin : a.error === "wrong" ? pinText.wrong : pinText.failed));
      }
      const v = await supabase.auth.verifyOtp({ token_hash: a.token_hash, type: "magiclink" });
      if (v.error || !v.data.session) return setErr(t(pinText.failed));
      try { localStorage.setItem(PIN_PHONE_KEY, phone); } catch { /* private mode */ }
      onSignedIn();
    } catch { setErr(t(pinText.failed)); } finally { setBusy(false); }
  }
  return (
    <section className="space-y-3 rounded-2xl border-2 border-primary bg-primary/5 p-4">
      <h2 className="text-xl font-bold">🔐 {t(pinText.enterTitle)}</h2>
      <input className="min-h-14 w-full rounded-xl border-2 px-3 text-xl" type="tel" inputMode="tel" autoComplete="tel" placeholder={t(pinText.phone)} aria-label={t(pinText.phone)} value={phone} onChange={(e) => setPhone(e.target.value.slice(0, 16))} />
      <input className={box} type="password" inputMode="numeric" autoComplete="current-password" placeholder={t(pinText.pin)} aria-label={t(pinText.pin)} value={pin}
        onChange={(e) => setPin(digits(e.target.value, 4))} onKeyDown={(e) => { if (e.key === "Enter" && pin.length === 4) void open(); }} />
      {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
      <button type="button" className={btn} disabled={busy || pin.length < 4 || !phone} onClick={() => void open()}>{t(pinText.open)}</button>
    </section>
  );
}
