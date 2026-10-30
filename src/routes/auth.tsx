import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { authUi, pilotDeviceAccessEnabled, safeNext } from "@/lib/auth-content";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string } => {
    const n = safeNext(s["next"]);
    return n ? { next: n } : {};
  },
  head: () => ({
    meta: [
      { title: "Sign in — Rx Fingertip" },
      { name: "description", content: "Sign in to Rx Fingertip for Mega Pharmacy staff and owners." },
      { property: "og:title", content: "Sign in — Rx Fingertip" },
      { property: "og:description", content: "Telugu-first sign-in for pharmacy staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";
const input = "min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 text-base focus:border-primary focus:outline-none";

function AuthPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const dest = next ?? "/pharmacy";
  const pilotAccessEnabled = pilotDeviceAccessEnabled(import.meta.env["VITE_PILOT_DEVICE_ACCESS"]);
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: dest });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + dest, data: { full_name: name } },
        });
        if (error) throw error;
        if (data.session) navigate({ to: dest });
        else setMsg(t(authUi.checkEmail));
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (error) throw error;
        setMsg(t(authUi.resetSent));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function continueOnThisDevice() {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!data.session) {
        // Anonymous sign-in still creates an authenticated auth.uid(); RLS keeps tenant rows private.
        const { error } = await supabase.auth.signInAnonymously();
        if (error) {
          const detail = error.message.toLowerCase();
          setErr(error.code === "anonymous_provider_disabled" || /anonymous.*disabled|signups? not allowed/.test(detail)
            ? t(authUi.pilotAccessUnavailable)
            : t(authUi.pilotAccessFailed));
          return;
        }
      }
      navigate({ to: dest });
    } catch {
      setErr(t(authUi.pilotAccessFailed));
    } finally {
      setBusy(false);
    }
  }

  // Pilot: nobody should have to sign in. Links that still point here pass straight through.
  useEffect(() => {
    if (!pilotAccessEnabled) return;
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (data.session) navigate({ to: dest, replace: true });
      else void continueOnThisDevice();
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const title = mode === "signin" ? authUi.signIn : mode === "signup" ? authUi.signUp : authUi.sendReset;
  return (
    <SiteShell>
      <div className="mx-auto max-w-sm space-y-5 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(title)}</h1>
        {next && (
          <div role="status" className="space-y-2 rounded-lg border-2 border-accent bg-accent/15 p-3">
            <p className="font-semibold">{t(authUi.privatePrompt)}</p>
            <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-primary underline">← {t(authUi.backHome)}</Link>
          </div>
        )}
        {pilotAccessEnabled && (
          <section className="space-y-2 rounded-xl border-2 border-primary bg-card p-3">
            <button type="button" onClick={continueOnThisDevice} disabled={busy} className="min-h-14 w-full rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-60">
              {busy ? t(authUi.wait) : t(authUi.pilotDeviceAccess)}
            </button>
            <p className="text-sm text-muted-foreground">{t(authUi.pilotDeviceAccessNote)}</p>
          </section>
        )}
        {err && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{err}</p>}
        {msg && <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">{msg}</p>}
        <EmailBlock collapsed={pilotAccessEnabled} label={t(authUi.emailLater)}>
        <p className="rounded-lg bg-secondary p-3 text-sm">{t(authUi.pilotNote)}</p>
        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && (
            <label className="block space-y-1">
              <span className="font-semibold">{t(authUi.fullName)}</span>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
            </label>
          )}
          <label className="block space-y-1">
            <span className="font-semibold">{t(authUi.email)}</span>
            <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          {mode !== "forgot" && (
            <label className="block space-y-1">
              <span className="font-semibold">{t(mode === "signup" ? authUi.newPassword : authUi.password)}</span>
              <input className={input} type="password" minLength={mode === "signup" ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete={mode === "signup" ? "new-password" : "current-password"} />
            </label>
          )}
          <button disabled={busy} className="min-h-12 w-full rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-60">
            {busy ? t(authUi.wait) : t(title)}
          </button>
        </form>
        <div className="flex flex-col gap-1">
          {mode !== "signin" && <button onClick={() => setMode("signin")} className="min-h-11 text-left font-semibold text-primary underline">{t(authUi.haveAccount)}</button>}
          {mode !== "signup" && <button onClick={() => setMode("signup")} className="min-h-11 text-left font-semibold text-primary underline">{t(authUi.noAccount)}</button>}
          {mode === "signin" && <button onClick={() => setMode("forgot")} className="min-h-11 text-left font-semibold text-primary underline">{t(authUi.forgot)}</button>}
        </div>
        </EmailBlock>
      </div>
    </SiteShell>
  );
}

/** During the pilot, email sign-in is kept but folded away under one line; otherwise it shows as usual. */
function EmailBlock({ collapsed, label, children }: { collapsed: boolean; label: string; children: ReactNode }) {
  if (!collapsed) return <>{children}</>;
  return (
    <details className="rounded-xl border p-3">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-muted-foreground">{label}</summary>
      <div className="space-y-5 pt-3">{children}</div>
    </details>
  );
}
