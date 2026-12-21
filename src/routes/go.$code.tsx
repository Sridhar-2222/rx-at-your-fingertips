// One-time signed-in link from the WhatsApp bot (owner, 29 Nov 2026, plan B). Opening it signs this phone in as the
// person's WhatsApp account and opens the screen they picked in the bot. Nothing to type. Rules: src/lib/wa-go.ts.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { SetPin } from "@/components/pin-forms";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { backToWhatsApp, FROM_WA_KEY, goErrorText, goText, goVaultRole, goCanRetry, goView, isNeedPin, maskedNumber, validGoCode, type FixedGoPath, type GoAnswer, type GoError } from "@/lib/wa-go";

export const Route = createFileRoute("/go/$code")({
  head: () => ({ meta: [{ title: "Opening — Rx Fingertip" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: GoPage,
});

function GoPage() {
  const { t } = useLang();
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const [error, setError] = useState<GoError | null>(validGoCode(code) ? null : "bad_code");
  const started = useRef(false);
  const [pinNext, setPinNext] = useState<null | (() => void)>(null);
  // Owner, 17 Dec 2026: someone who already made their own PIN types it here first (number shown masked).
  const [askPin, setAskPin] = useState<null | { numberEnd: string | null; problem?: "wrong" | "locked" }>(null);
  const [busy, setBusy] = useState(false);

  const open = useCallback(async (extra?: { pin?: string; reset?: boolean }) => {
    setError(null);
    setBusy(true);
    try {
      const r = await fetch("/api/go", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, ...extra }) });
      const a = (await r.json()) as GoAnswer;
      // 10 Dec 2026: a used, expired or bad link stays on this page with a message; never a silent fallback to another role.
      const view = goView(a, true);
      if (view.kind === "message") { setAskPin(null); setError(view.error); return; }
      if (isNeedPin(a)) { setAskPin({ numberEnd: a.number_end, ...(a.problem ? { problem: a.problem } : {}) }); return; }
      if (!a.ok) return;
      setAskPin(null);
      const v = await supabase.auth.verifyOtp({ token_hash: a.token_hash, type: "magiclink" });
      if (v.error || !v.data.session) { setError("account"); return; }
      try { sessionStorage.setItem(FROM_WA_KEY, "1"); } catch { /* private mode: no back button, still works */ }
      const go = () => {
        const role = goVaultRole(a.path);
        if (role) void navigate({ to: "/vault/r/$role", params: { role }, replace: true });
        else void navigate({ to: a.path as FixedGoPath, replace: true });
      };
      // First entry (or "Forgot PIN"): make a PIN, so later the number + PIN opens everything (owner, 7 Dec 2026).
      // 17 Dec 2026: no "Later" any more, so nobody is left without a PIN.
      if (extra?.reset) { setPinNext(() => go); return; }
      const has = await supabase.rpc("has_my_pin" as never);
      if (!has.error && has.data === false) { setPinNext(() => go); return; }
      go();
    } catch {
      setError("server");
    } finally {
      setBusy(false);
    }
  }, [code, navigate]);

  useEffect(() => {
    if (!validGoCode(code)) return; // the error text above is already showing; never send the person to another role
    if (started.current) return;
    started.current = true; // the code works once; never send it twice
    void open();
  }, [code, open]);

  // A used code cannot be retried; only a network/server failure before the claim is worth another tap.
  const canRetry = error !== null && goCanRetry(error);
  return (
    <SiteShell>
      <section className="mx-auto max-w-md space-y-5 px-4 py-10 text-center">
        {pinNext ? <SetPin onDone={pinNext} /> : askPin ? (
          <GoPin numberEnd={askPin.numberEnd} problem={askPin.problem} busy={busy}
            onPin={(pin) => void open({ pin })} onForgot={() => void open({ reset: true })} />
        ) : !error ? (
          <p className="text-2xl font-bold text-primary" aria-live="polite">{t(goText.opening)}</p>
        ) : (
          <>
            <p role="alert" className="text-lg font-semibold text-destructive">{t(goErrorText(error))}</p>
            {canRetry && (
              <button type="button" onClick={() => void open()} className="min-h-14 w-full rounded-xl border-2 border-primary text-lg font-bold text-primary">
                {t(goText.tryAgain)}
              </button>
            )}
          </>
        )}
        <a href={backToWhatsApp()} className="flex min-h-14 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
          {t(goText.back)}
        </a>
      </section>
    </SiteShell>
  );
}

function GoPin({ numberEnd, problem, busy, onPin, onForgot }: {
  numberEnd: string | null; problem?: "wrong" | "locked" | undefined; busy: boolean; onPin: (pin: string) => void; onForgot: () => void;
}) {
  const { t } = useLang();
  const [pin, setPin] = useState("");
  const send = (p: string) => { if (p.length === 4 && !busy) { onPin(p); setPin(""); } };
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(pin); }}>
      <h1 className="text-2xl font-bold text-primary">🔐 {t(goText.pinTitle)}</h1>
      {maskedNumber(numberEnd) && <p className="text-lg font-semibold" data-testid="go-number">WhatsApp {maskedNumber(numberEnd)}</p>}
      <input aria-label={t(goText.pinTitle)} type="password" inputMode="numeric" autoComplete="current-password" autoFocus maxLength={4}
        value={pin} onChange={(e) => { const c = e.target.value.replace(/[^0-9]/g, "").slice(0, 4); setPin(c); if (c.length === 4) send(c); }}
        className="mx-auto block w-48 rounded-xl border-2 px-3 py-3 text-center font-mono text-4xl tracking-[0.4em]" />
      {problem && <p role="alert" className="font-semibold text-destructive">{t(problem === "locked" ? goText.pinLocked : goText.pinWrong)}</p>}
      <button type="submit" disabled={busy || pin.length !== 4}
        className="min-h-14 w-full rounded-xl bg-primary px-4 text-xl font-bold text-primary-foreground disabled:opacity-40">{t(goText.open)}</button>
      <button type="button" disabled={busy} onClick={onForgot} className="min-h-12 w-full font-semibold text-primary underline">{t(goText.forgotPin)}</button>
    </form>
  );
}
