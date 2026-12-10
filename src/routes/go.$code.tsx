// One-time signed-in link from the WhatsApp bot (owner, 29 Nov 2026, plan B). Opening it signs this phone in as the
// person's WhatsApp account and opens the screen they picked in the bot. Nothing to type. Rules: src/lib/wa-go.ts.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { SetPin } from "@/components/pin-forms";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { backToWhatsApp, FROM_WA_KEY, goErrorText, goText, goVaultRole, goView, validGoCode, type FixedGoPath, type GoAnswer, type GoError } from "@/lib/wa-go";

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

  const open = useCallback(async () => {
    setError(null);
    try {
      const r = await fetch("/api/go", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
      const a = (await r.json()) as GoAnswer;
      // An old or already-used button in the chat opens the Bharose AI home instead of a dead end (owner, 8 Dec 2026:
      // no WhatsApp → app → WhatsApp loops). Private screens there still ask for the number + PIN.
      if (!a.ok && a.error === "used_or_expired") { void navigate({ to: "/work", replace: true }); return; }
      const view = goView(a, true);
      if (view.kind === "message") { setError(view.error); return; }
      if (!a.ok) return;
      const v = await supabase.auth.verifyOtp({ token_hash: a.token_hash, type: "magiclink" });
      if (v.error || !v.data.session) { setError("account"); return; }
      try { sessionStorage.setItem(FROM_WA_KEY, "1"); } catch { /* private mode: no back button, still works */ }
      const go = () => {
        const role = goVaultRole(a.path);
        if (role) void navigate({ to: "/vault/r/$role", params: { role }, replace: true });
        else void navigate({ to: a.path as FixedGoPath, replace: true });
      };
      // First entry: set a PIN once, so later the number + PIN opens everything (owner, 7 Dec 2026).
      const has = await supabase.rpc("has_my_pin" as never);
      if (!has.error && has.data === false) { setPinNext(() => go); return; }
      go();
    } catch {
      setError("server");
    }
  }, [code, navigate]);

  useEffect(() => {
    if (!validGoCode(code)) { void navigate({ to: "/work", replace: true }); return; }
    if (started.current) return;
    started.current = true; // the code works once; never send it twice
    void open();
  }, [code, open]);

  // A used code cannot be retried; only a network/server failure before the claim is worth another tap.
  const canRetry = error === "server" || error === "not_set_up";
  return (
    <SiteShell>
      <section className="mx-auto max-w-md space-y-5 px-4 py-10 text-center">
        {pinNext ? <SetPin onDone={pinNext} /> : !error ? (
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
