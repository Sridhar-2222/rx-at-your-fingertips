import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { isPilotShop, rememberPilotShop } from "@/lib/pilot-session";
import { checkSavedSignIn, pilotStart } from "@/lib/session-check";
import { useLang } from "@/lib/i18n";
import { authUi, matchesTestLogin, pilotDeviceAccessEnabled, roleForPath, safeNext, TEST_LOGIN_ROLES, TEST_LOGIN_ROLE_CODES, testLoginConfig, type PilotRole } from "@/lib/auth-content";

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
  const testLogin = testLoginConfig(import.meta.env as Record<string, unknown>);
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

  // Pilot (owner: "no code, open the page directly"): this phone gets its own TEST account the first time.
  // The role comes from the page asked for; if the page does not say, one tap on "Who are you?".
  const autoRole = roleForPath(next);
  const [opening, setOpening] = useState(pilotAccessEnabled);
  const [step, setStep] = useState<"role" | "shop">(autoRole === "chemist" ? "shop" : "role");
  function openAs(role: PilotRole) {
    if (role === "chemist" && step === "role") return setStep("shop");
    return enter({ device: true, role }, role);
  }
  async function enter(body: Record<string, unknown>, role: PilotRole, retry = true): Promise<void> {
    setBusy(true);
    setOpening(true);
    setErr(null);
    try {
      const { data, error } = await supabase.functions.invoke("pilot-access", { body });
      if (error) {
        const st = (error as { context?: { status?: number } }).context?.status;
        if (st === 503 && retry) {
          await new Promise((r) => setTimeout(r, 1500));
          return enter(body, role, false);
        }
        const status = (error as { context?: { status?: number } }).context?.status;
        setErr(t(status === 429 ? authUi.codeTooMany : authUi.pilotAccessFailed));
        setOpening(false);
        return;
      }
      const s = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
      if (s.error) throw s.error;
      // Remember a shared pilot shop on this phone, so a dropped sign-in can be restored on the photo pages.
      rememberPilotShop(isPilotShop(body["shop"]) ? body["shop"] : null);
      navigate({ to: next ?? (role === "patient" ? "/my-health" : "/pharmacy"), replace: true });
    } catch {
      setErr(t(authUi.pilotAccessFailed));
      setOpening(false);
    } finally {
      setBusy(false);
    }
  }

  // Returning phone: wait for its saved sign-in and reuse it. A new test account is made only when there is none;
  // with no internet the saved sign-in is kept and the person gets "Try again" instead of a new empty account.
  const [offline, setOffline] = useState(false);
  async function startPilot() {
    setOpening(true);
    setOffline(false);
    const action = pilotStart(await checkSavedSignIn(), autoRole);
    if (action === "open-page") return navigate({ to: dest, replace: true });
    if (action === "offline") { setOffline(true); setOpening(false); return; }
    if (action === "make-account" && autoRole) return void openAs(autoRole);
    setOpening(false);
  }
  useEffect(() => {
    if (!pilotAccessEnabled) return;
    void startPilot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const title = mode === "signin" ? authUi.signIn : mode === "signup" ? authUi.signUp : authUi.sendReset;
  return (
    <SiteShell>
      <div className="mx-auto max-w-sm space-y-5 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(pilotAccessEnabled ? (step === "shop" ? authUi.shopTitle : authUi.whoTitle) : title)}</h1>
        {next && !pilotAccessEnabled && (
          <div role="status" className="space-y-2 rounded-lg border-2 border-accent bg-accent/15 p-3">
            <p className="font-semibold">{t(authUi.privatePrompt)}</p>
            <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-primary underline">← {t(authUi.backHome)}</Link>
          </div>
        )}
        {pilotAccessEnabled && opening && !err && <p role="status" className="text-lg font-semibold">{t(authUi.opening)}</p>}
        {pilotAccessEnabled && !opening && step === "shop" && (
          <div className="space-y-3">
            <p className="text-sm">{t(authUi.shopNote)}</p>
            {([["33", authUi.shop33], ["mega", authUi.shopMega]] as const).map(([shop, label]) => (
              <button key={shop} type="button" disabled={busy} onClick={() => void enter({ shop }, "chemist")}
                className="min-h-16 w-full rounded-xl bg-primary px-4 text-left text-xl font-bold text-primary-foreground disabled:opacity-60">
                {t(label)} →
              </button>
            ))}
            <button type="button" disabled={busy} onClick={() => void enter({ device: true, role: "chemist" }, "chemist")}
              className="min-h-12 w-full rounded-xl border-2 border-primary px-4 text-left font-semibold text-primary disabled:opacity-60">
              {t(authUi.shopOther)}
            </button>
            <button type="button" onClick={() => setStep("role")} className="min-h-11 font-semibold text-primary underline">← {t(authUi.back)}</button>
          </div>
        )}
        {pilotAccessEnabled && offline && (
          <div role="alert" className="space-y-3">
            <p className="rounded-xl border-2 border-accent bg-accent/15 p-4 text-lg font-semibold">{t(authUi.offlineKeep)}</p>
            <button type="button" onClick={() => void startPilot()}
              className="min-h-14 w-full rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">{t(authUi.tryAgain)}</button>
          </div>
        )}
        {pilotAccessEnabled && !opening && !offline && step === "role" && (          <div className="space-y-3">
            <button type="button" disabled={busy} onClick={() => void openAs("patient")}
              className="min-h-16 w-full rounded-xl bg-accent px-4 text-left text-xl font-bold text-accent-foreground disabled:opacity-60">
              {t(authUi.continuePatient)} →
              <span className="block text-sm font-semibold">{t(authUi.continuePatientNote)}</span>
            </button>
            <p className="text-sm">{t(authUi.whoNote)}</p>
            {([
              ["chemist", authUi.roleChemist], ["distributor", authUi.roleDistributor], ["patient", authUi.rolePatient],
              ["hospital", authUi.roleHospital], ["doctor", authUi.roleDoctor],
            ] as const).map(([role, label]) => (
              <button key={role} type="button" disabled={busy} onClick={() => void openAs(role)}
                className="min-h-14 w-full rounded-xl bg-primary px-4 text-left text-lg font-bold text-primary-foreground disabled:opacity-60">
                {t(label)} →
              </button>
            ))}
          </div>
        )}
        {err && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{err}</p>}
        {msg && <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">{msg}</p>}
        {!pilotAccessEnabled && (
        <EmailBlock collapsed={false} label={t(authUi.emailLater)}>
        {testLogin.enabled && <TestLogin onCode={(role) => void enter({ code: TEST_LOGIN_ROLE_CODES[role] }, role)} busy={busy} />}
        {/* No phone-only accounts in this build: patients can still look around with the synthetic demo (nothing saved). */}
        <Link to="/demo/$role" params={{ role: "patient" }}
          className="flex min-h-14 w-full items-center rounded-xl bg-accent px-4 text-lg font-bold text-accent-foreground">
          {t(authUi.pilotDemoPatient)} →
        </Link>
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
        )}
      </div>
    </SiteShell>
  );
}

/**
 * Pilot test sign-in: type the fixed Test ID + code, then tap a role to open a shared DEMO account
 * (reuses the existing pilot-access codes 101-106). Off at launch via VITE_TEST_LOGIN; never reaches a real account.
 */
function TestLogin({ onCode, busy }: { onCode: (role: PilotRole) => void; busy: boolean }) {
  const { t } = useLang();
  const cfg = testLoginConfig(import.meta.env as Record<string, unknown>);
  const [open, setOpen] = useState(false);
  const [handle, setHandle] = useState("");
  const [code, setCode] = useState("");
  const [ok, setOk] = useState(false);
  const [bad, setBad] = useState(false);
  const check = (e: FormEvent) => {
    e.preventDefault();
    if (matchesTestLogin(handle, code, cfg)) { setOk(true); setBad(false); } else { setBad(true); }
  };
  const input2 = "min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 text-base focus:border-primary focus:outline-none";
  return (
    <details className="rounded-xl border-2 border-accent p-3" open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary className="flex min-h-11 cursor-pointer items-center font-bold text-primary">{t(authUi.testOpen)}</summary>
      <div className="space-y-3 pt-3">
        <p className="text-sm text-muted-foreground">{t(authUi.testHint)}</p>
        {!ok ? (
          <form onSubmit={check} className="space-y-3">
            <label className="block space-y-1"><span className="font-semibold">{t(authUi.testHandle)}</span>
              <input className={input2} value={handle} autoCapitalize="none" onChange={(e) => setHandle(e.target.value)} aria-invalid={bad} />
            </label>
            <label className="block space-y-1"><span className="font-semibold">{t(authUi.testCode)}</span>
              <input className={input2} value={code} inputMode="text" autoCapitalize="none" onChange={(e) => setCode(e.target.value)} aria-invalid={bad} />
            </label>
            {bad && <p role="alert" className="text-sm font-semibold text-destructive">{t(authUi.testBadCode)}</p>}
            <button className="min-h-12 w-full rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">{t(authUi.testTitle)}</button>
          </form>
        ) : (
          <div className="space-y-2">
            <p className="font-semibold">{t(authUi.testPickRole)}</p>
            {TEST_LOGIN_ROLES.map((role) => (
              <button key={role} type="button" disabled={busy} onClick={() => onCode(role)}
                className="min-h-14 w-full rounded-xl bg-accent px-4 text-left text-lg font-bold text-accent-foreground disabled:opacity-60">
                {t(authUi[("role" + role.charAt(0).toUpperCase() + role.slice(1)) as keyof typeof authUi])} →
              </button>
            ))}
          </div>
        )}
      </div>
    </details>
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
