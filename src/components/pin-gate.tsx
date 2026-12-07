// PIN gate for every signed-in screen: asks the person's own PIN when the app is opened. The bar on every page
// shows the PIN masked (security correction, 7 Dec 2026, replacing "a similar pin embedded on all screens").
import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { isDeviceAccount } from "@/lib/pilot-session";
import { cleanPin, freshSignIn, maskPin, parsePin, parseUnlock, PEEK_MS, pinUi as u, shownKey, unlockKey, type UnlockResult } from "@/lib/my-pin";

const read = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const write = (k: string) => { try { sessionStorage.setItem(k, "1"); } catch { /* private mode: asks again next time */ } };

export function PinGate({ children }: { children: ReactNode }) {
  const { session, ready } = useSession();
  const user = session?.user;
  const skip = !user || isDeviceAccount(user.email);   // pilot test spaces: no PIN (signing them out loses the space)
  const [open, setOpen] = useState<boolean | null>(null);
  const pin = useQuery({
    queryKey: ["my-pin", user?.id],
    enabled: !!user && !skip,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_pin");
      if (error) throw error;
      return parsePin(data);
    },
  });
  useEffect(() => {
    if (!user || skip) return;
    setOpen(read(unlockKey(user.id)) === "1");
  }, [user, skip]);

  if (!ready) return null;
  if (skip) return <>{children}</>;
  if (open === null) return null;
  const fresh = freshSignIn(user.last_sign_in_at, Date.now()) && read(shownKey(user.id)) !== "1";
  if (!open && fresh) {
    return <NewPin pin={pin.data ?? null} loading={pin.isLoading} onDone={() => { write(shownKey(user.id)); write(unlockKey(user.id)); setOpen(true); }} />;
  }
  if (!open) return <PinPad onOpen={() => { write(unlockKey(user.id)); setOpen(true); }} />;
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
      🔐 {t(u.yourPin)}:{" "}
      <span className="font-mono text-base tracking-[0.3em]" data-testid="pin-bar-value">{shown ? pin : maskPin(pin)}</span>
      <button type="button" onClick={() => setShown((s) => !s)} aria-pressed={shown}
        className="min-h-8 rounded-md px-2 underline">{shown ? t(u.hide) : t(u.show)}</button>
    </div>
  );
}

function NewPin({ pin, loading, onDone }: { pin: string | null; loading: boolean; onDone: () => void }) {
  const { t } = useLang();
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-4 text-center">
      <h1 className="text-2xl font-bold text-primary">🔐 {t(u.newPinTitle)}</h1>
      {loading ? <Loader2 className="mx-auto size-10 animate-spin text-primary" />
        : <div className="font-mono text-6xl font-black tracking-[0.3em]" data-testid="new-pin">{pin ?? "—"}</div>}
      <div className="text-lg">{t(u.newPinHelp)}</div>
      <button type="button" disabled={!pin} onClick={onDone}
        className="min-h-14 rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-60">{t(u.gotIt)}</button>
    </div>
  );
}

function PinPad({ onOpen }: { onOpen: () => void }) {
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
      const { data, error } = await supabase.rpc("check_my_pin", { p_pin: code });
      const r: UnlockResult = error ? { ok: false, reason: "failed" } : parseUnlock(data);
      setRes(r); setV("");
      if (r.ok) onOpen();
      else if (r.reason === "locked") setTimeout(() => void toEmail(), 2500);
    } finally { setBusy(false); }
  }
  const msg = res && !res.ok ? (res.reason === "wrong" ? `${t(u.wrong)} ${res.left ?? ""}` : res.reason === "locked" ? t(u.locked) : t(u.failed)) : null;
  return (
    <form className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-4 text-center"
      onSubmit={(e) => { e.preventDefault(); void check(v); }}>
      <h1 className="text-2xl font-bold text-primary">🔐 {t(u.enterPin)}</h1>
      <input aria-label={t(u.enterPin)} inputMode="numeric" autoComplete="off" autoFocus maxLength={4} value={v} type="password"
        onChange={(e) => { const c = cleanPin(e.target.value); setV(c); if (c.length === 4) void check(c); }}
        className="mx-auto w-48 rounded-xl border-2 px-3 py-3 text-center font-mono text-4xl tracking-[0.4em]" />
      <button type="submit" disabled={v.length !== 4 || busy}
        className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-60">
        {busy && <Loader2 className="size-5 animate-spin" />}{t(u.open)}
      </button>
      {msg && <div role="status" className="text-base font-semibold text-red-800">{msg}</div>}
      <button type="button" onClick={() => void toEmail()} className="text-base text-primary underline">{t(u.forgot)}</button>
    </form>
  );
}
