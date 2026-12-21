// PIN gate for every signed-in screen: asks the person's own PIN when the app is opened. The bar on every page
// shows the delivery code masked (security correction, 7 Dec 2026, replacing "a similar pin embedded on all screens").
// One PIN (owner, 17 Dec 2026, "Yes, build 1 to 3"): the app now opens with the PIN the person MADE (wa_pins,
// check_own_pin), the same one as number + PIN sign-in. The company-made PIN (user_pins) is only the delivery code.
// Someone without their own PIN yet types the company PIN once and then makes their own.
import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { isDeviceAccount } from "@/lib/pilot-session";
import { SetPin } from "@/components/pin-forms";
import { cleanPin, freshSignIn, maskPin, NEW_PIN_OFFER_KEY, offerNewPin, parsePin, parseUnlock, PEEK_MS, pinUi as u, shownKey, unlockKey, type UnlockResult } from "@/lib/my-pin";

const read = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const write = (k: string) => { try { sessionStorage.setItem(k, "1"); } catch { /* private mode: asks again next time */ } };
const drop = (k: string) => { try { sessionStorage.removeItem(k); } catch { /* private mode */ } };

export function PinGate({ children }: { children: ReactNode }) {
  const { session, ready } = useSession();
  const user = session?.user;
  const skip = !user || isDeviceAccount(user.email);   // pilot test spaces: no PIN (signing them out loses the space)
  const [open, setOpen] = useState<boolean | null>(null);
  const [makeOwn, setMakeOwn] = useState(false);
  const pin = useQuery({   // company code: shown masked in the bar as the delivery code
    queryKey: ["my-pin", user?.id],
    enabled: !!user && !skip,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_pin");
      if (error) throw error;
      return parsePin(data);
    },
  });
  const own = useQuery({   // has this person made their own PIN?
    queryKey: ["has-own-pin", user?.id],
    enabled: !!user && !skip,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_my_pin" as never);
      if (error) throw error;
      return data === true;
    },
  });
  useEffect(() => {
    if (!user || skip) return;
    setOpen(read(unlockKey(user.id)) === "1");
  }, [user, skip]);

  if (!ready) return null;
  if (skip) return <>{children}</>;
  if (open === null) return null;
  const unlock = () => { drop(NEW_PIN_OFFER_KEY); write(shownKey(user.id)); write(unlockKey(user.id)); setMakeOwn(false); setOpen(true); };
  if (!open && own.isLoading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="size-10 animate-spin text-primary" /></div>;
  const hasOwn = own.data === true;
  if (!open && (makeOwn || (!hasOwn && own.isSuccess && freshSignIn(user.last_sign_in_at, Date.now()) && read(shownKey(user.id)) !== "1"))) {
    // Just signed in (or just passed the company code) and no own PIN yet: make it now, no "Later".
    return <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4"><SetPin onDone={() => { void own.refetch(); unlock(); }} /></div>;
  }
  if (!open && offerNewPin(read(NEW_PIN_OFFER_KEY), hasOwn, freshSignIn(user.last_sign_in_at, Date.now()))) {
    // Signed in with the email code / email link and already has a PIN (owner, 21 Dec 2026: a forgotten PIN needs a way
    // back without WhatsApp): offer a new PIN once; set_my_pin replaces the old one. "Keep my old PIN" opens the app.
    return <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4"><SetPin onDone={() => { void own.refetch(); unlock(); }} onKeep={unlock} /></div>;
  }
  if (!open && hasOwn && freshSignIn(user.last_sign_in_at, Date.now()) && read(shownKey(user.id)) !== "1") {
    unlock();   // just signed in with their own PIN, WhatsApp link or email code: no second PIN right away
    return null;
  }
  if (!open) return hasOwn
    ? <PinPad mode="own" onOpen={unlock} />
    : <PinPad mode="company" onOpen={() => setMakeOwn(true)} />;
  return (
    <>
      {pin.data && <PinBar pin={pin.data} />}
      {children}
    </>
  );
}

// Security correction (7 Dec 2026): the PIN is masked; a tap shows it for PEEK_MS, then it hides again.
function PinBar({ pin }: { pin: string }) {
  const { t } = useLang();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const id = setTimeout(() => setShown(false), PEEK_MS);
    return () => clearTimeout(id);
  }, [shown]);
  return (
    <div className="flex items-center justify-center gap-2 bg-primary/10 py-1 text-sm font-semibold text-primary">
      📦 {t(u.deliveryCode)}:{" "}
      <span className="font-mono text-base tracking-[0.3em]" data-testid="pin-bar-value">{shown ? pin : maskPin(pin)}</span>
      <button type="button" onClick={() => setShown((s) => !s)} aria-pressed={shown}
        className="min-h-8 rounded-md px-2 underline">{shown ? t(u.hide) : t(u.show)}</button>
    </div>
  );
}

function PinPad({ mode, onOpen }: { mode: "own" | "company"; onOpen: () => void }) {
  const { t } = useLang();
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<UnlockResult | null>(null);
  async function toEmail() {
    await supabase.auth.signOut({ scope: "local" });
    window.location.assign("/auth");
  }
  async function check(code: string) {
    if (code.length !== 4 || busy) return;
    setBusy(true);
    try {
      const { data, error } = mode === "own"
        ? await supabase.rpc("check_own_pin" as never, { p_pin: code } as never)
        : await supabase.rpc("check_my_pin", { p_pin: code });
      const r: UnlockResult = error ? { ok: false, reason: "failed" } : parseUnlock(data);
      setRes(r); setV("");
      if (r.ok) onOpen();
      else if (r.reason === "locked" && mode === "company") setTimeout(() => void toEmail(), 2500);
    } finally { setBusy(false); }
  }
  const locked = mode === "own" ? u.lockedOwn : u.locked;
  const msg = res && !res.ok ? (res.reason === "wrong" ? `${t(u.wrong)} ${res.left ?? ""}` : res.reason === "locked" ? t(locked) : t(u.failed)) : null;
  return (
    <form className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-4 text-center"
      onSubmit={(e) => { e.preventDefault(); void check(v); }}>
      <h1 className="text-2xl font-bold text-primary">🔐 {t(u.enterPin)}</h1>
      {mode === "company" && <p className="text-lg">{t(u.oldPinOnce)}</p>}
      <input aria-label={t(u.enterPin)} inputMode="numeric" autoComplete="off" autoFocus maxLength={4} value={v} type="password"
        onChange={(e) => { const c = cleanPin(e.target.value); setV(c); if (c.length === 4) void check(c); }}
        className="mx-auto w-48 rounded-xl border-2 px-3 py-3 text-center font-mono text-4xl tracking-[0.4em]" />
      <button type="submit" disabled={v.length !== 4 || busy}
        className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-60">
        {busy && <Loader2 className="size-5 animate-spin" />}{t(u.open)}
      </button>
      {msg && <div role="status" className="text-base font-semibold text-red-800">{msg}</div>}
      {mode === "own"
        ? <button type="button" onClick={() => void toEmail()} className="text-base text-primary underline">{t(u.forgotOwn)}</button>
        : <button type="button" onClick={() => void toEmail()} className="text-base text-primary underline">{t(u.forgot)}</button>}
    </form>
  );
}
