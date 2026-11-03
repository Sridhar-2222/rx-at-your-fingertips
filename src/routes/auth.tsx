import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { isPilotShop, rememberPilotShop } from "@/lib/pilot-session";
import { checkSavedSignIn, pilotStart } from "@/lib/session-check";
import { useLang } from "@/lib/i18n";
import { authUi, normalizePilotCode, pilotDeviceAccessEnabled, roleForPath, safeNext, type PilotRole } from "@/lib/auth-content";
import { PilotAccessRequest } from "@/components/pilot-access-request";
import { invitedRole, parseInvitation } from "@/lib/pilot-sharing";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string; role?: import("@/lib/pilot-sharing").ShareRole | undefined; ref?: string | undefined } => {
    const n = safeNext(s["next"]);
    return { ...(n ? { next: n } : {}), ...parseInvitation(s) };
  },
  head: () => ({
    meta: [
      { title: "Sign in — Rx Fingertip" },
      { name: "description", content: "Sign in to Rx Fingertip with your pilot code, or request access for your business or personal space." },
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
  const { next, role: invited, ref: referral } = Route.useSearch();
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

  // Code sign-in first; phone-only TEST accounts remain an explicit opt-in.
  const autoRole = roleForPath(next);
  const [opening, setOpening] = useState(pilotAccessEnabled);
  const [step, setStep] = useState<"code" | "role" | "shop">("code");
  const [code, setCode] = useState("");
  async function submitCode(e: FormEvent) {
    e.preventDefault();
    if (busy || !code) return;
    await enter({ code }, null);
  }
  function openAs(role: PilotRole) {
    if (role === "chemist" && step === "role") return setStep("shop");
    return enter({ device: true, role }, role);
  }
  async function enter(body: Record<string, unknown>, role: PilotRole | null, retry = true): Promise<void> {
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
        setErr(t(status === 429 ? authUi.codeTooMany : status === 401 && role === null ? authUi.codeWrong : authUi.pilotAccessFailed));
        setOpening(false);
        return;
      }
      const s = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
      if (s.error) throw s.error;
      // Remember a shared pilot shop on this phone, so a dropped sign-in can be restored on the photo pages.
      if (role !== null) rememberPilotShop(isPilotShop(body["shop"]) ? body["shop"] : null);
      navigate({ to: next ?? (role === "patient" ? "/my-health" : "/pharmacy"), replace: true });
    } catch {
      setErr(t(authUi.pilotAccessFailed));
      setOpening(false);
    } finally {
      setBusy(false);
    }
  }

  // Returning phone: wait for its saved sign-in and reuse it; never auto-create a new account.
  // With no internet the saved sign-in is kept and the person gets "Try again".
  const [offline, setOffline] = useState(false);
  async function startPilot() {
    setOpening(true);
    setOffline(false);
    const action = pilotStart(await checkSavedSignIn(), autoRole);
    if (action === "open-page") return navigate({ to: dest, replace: true });
    if (action === "offline") { setOffline(true); setOpening(false); return; }
    setStep("code");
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
        <h1 className="text-3xl font-bold text-primary">{t(pilotAccessEnabled ? (step === "code" ? authUi.codeTitle : step === "shop" ? authUi.shopTitle : authUi.whoTitle) : title)}</h1>
        {invited && <p className="font-semibold" role="status">{t(invitedRole[invited])}</p>}
        {next && !pilotAccessEnabled && (
          <div role="status" className="space-y-2 rounded-lg border-2 border-accent bg-accent/15 p-3">
            <p className="font-semibold">{t(authUi.privatePrompt)}</p>
            <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-primary underline">← {t(authUi.backHome)}</Link>
          </div>
        )}
        {pilotAccessEnabled && opening && !err && <p role="status" className="text-lg font-semibold">{t(authUi.opening)}</p>}
        {pilotAccessEnabled && !opening && !offline && step === "code" && (
          <div className="space-y-3">
            <form onSubmit={submitCode} className="space-y-3">
              <label className="block space-y-2">
                <span className="font-semibold">{t(authUi.codeLabel)}</span>
                <input className={`${input} min-h-14 text-2xl`} inputMode="numeric" pattern="[0-9]*" maxLength={8}
                  autoComplete="off" value={code} onChange={(e) => setCode(normalizePilotCode(e.target.value))} required disabled={busy} />
              </label>
              <Button type="submit" disabled={busy || !code} className="min-h-14 w-full text-xl font-bold">
                {busy ? t(authUi.opening) : t(authUi.codeEnter)}
              </Button>
            </form>
            <Button type="button" variant="link" disabled={busy} onClick={() => { setErr(null); setStep("role"); }}
              className="min-h-12 h-auto w-full whitespace-normal text-base underline">
              {t(authUi.noCode)}
            </Button>
          </div>
        )}
        {pilotAccessEnabled && !opening && !offline && step === "shop" && (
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
        <PilotAccessRequest invited={invited} referral={referral} />
        <EmailBlock collapsed={pilotAccessEnabled} label={t(authUi.emailLater)}>
        {!pilotAccessEnabled && <>
        {/* No phone-only accounts in this build: patients can still look around with the synthetic demo (nothing saved). */}
        <Link to="/demo/$role" params={{ role: "patient" }}
          className="flex min-h-14 w-full items-center rounded-xl bg-accent px-4 text-lg font-bold text-accent-foreground">
          {t(authUi.pilotDemoPatient)} →
        </Link>
        <p className="rounded-lg bg-secondary p-3 text-sm">{t(authUi.pilotNote)}</p>
        </>}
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
