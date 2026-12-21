import { PinSignIn } from "@/components/pin-forms";
import { NEW_PIN_OFFER_KEY } from "@/lib/my-pin";
import { privateTask } from "@/lib/benefit-navigation";
import { inNativeApp } from "@/lib/native-app";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { afterEmailSignIn, PW_SET_KEY, pwProblem, pwUi, type PwProblem } from "@/lib/password-signin";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { checkSavedSignIn } from "@/lib/session-check";
import { useLang } from "@/lib/i18n";
import { authUi, normalizeOtp, OTP_RESEND_SECONDS, otpProblem, safeNext, validEmail, validOtp, type OtpProblem } from "@/lib/auth-content";
import { invitedRole, parseInvitation } from "@/lib/pilot-sharing";
import { botLink } from "@/lib/role-vault";

// Sign-in with a one-time code sent by email (owner decision 7 Nov 2026: "replace pilot codes with proper sign-in",
// "For pilot, OTP only"). Replaces the guessable pilot codes (101/102/"open directly"), which the server no longer
// accepts. Each person has their own account; shop records belong to the shop, and owners add staff by email.
export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string; task?: string; role?: import("@/lib/pilot-sharing").ShareRole | undefined; ref?: string | undefined } => {
    const n = safeNext(s["next"]);
    const task = privateTask(n, s["task"]);
    return { ...(n ? { next: n } : {}), ...(task ? { task } : {}), ...parseInvitation(s) };
  },
  head: () => ({
    meta: [
      { title: "Sign in — Rx Fingertip" },
      { name: "description", content: "Sign in to Rx Fingertip with a one-time code sent to your email, or request access for your business or personal space." },
      { property: "og:title", content: "Sign in — Rx Fingertip" },
      { property: "og:description", content: "Telugu-first sign-in for pharmacy staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const input = "min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 text-base focus:border-primary focus:outline-none";
const problemText = { wrong: authUi.otpWrong, too_many: authUi.otpTooMany, bad_email: authUi.otpBadEmail, failed: authUi.otpFailed } satisfies Record<OtpProblem, unknown>;

function AuthPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const { next, task, role: invited } = Route.useSearch();
  const dest = next ?? "/pharmacy";
  const [checking, setChecking] = useState(true);
  const [offline, setOffline] = useState(false);
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<OtpProblem | null>(null);
  const [wait, setWait] = useState(0);
  // Password sign-in (owner, 8 Nov 2026): remembered on this phone once chosen.
  const [mode, setMode] = useState<"new" | "code" | "password">(() => {
    try { return localStorage.getItem("rxf-signin-mode") === "password" ? "password" : "code"; } catch { return "code"; }
  });
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwErr, setPwErr] = useState<PwProblem | null>(null);
  // Arrived from the email's sign-in link (tokens in the address), captured before the client clears them.
  const [fromLink] = useState(() => typeof window !== "undefined" && /access_token|token_hash|[?&]code=/.test(window.location.hash + window.location.search));
  const viaPassword = useRef(false);
  // Email / password are a backup behind "Other ways to sign in", open at once for a phone that already used them,
  // an email sign-in link, or a staff invitation (those are email-based). Inside the installed Android / iPhone app they are
  // open at once too (owner, 5 Dec 2026: the app must open Rx Desk, not send people back to WhatsApp to sign in).
  const [others, setOthers] = useState(() => {
    if (fromLink || invited || inNativeApp()) return true;
    try { return !!localStorage.getItem("rxf-signin-mode") || localStorage.getItem(PW_SET_KEY) === "yes"; } catch { return false; }
  });
  // After an email sign-in, this phone sets a password once, so the next sign-in needs no email.
  function goAfterEmail() {
    // Email code or email link: the PIN gate offers a new PIN once (forgotten PIN, owner 21 Dec 2026).
    try { sessionStorage.setItem(NEW_PIN_OFFER_KEY, "1"); } catch { /* private mode */ }
    let set = false;
    try { set = localStorage.getItem(PW_SET_KEY) === "yes"; } catch { /* storage blocked */ }
    const g = afterEmailSignIn(dest, set);
    if (g.next) void navigate({ to: "/set-password", search: { next: g.next, ...(task ? { task } : {}) }, replace: true });
    else void navigate({ to: dest, search: task ? { task } : {}, replace: true });
  }
  function pickMode(m: "new" | "code" | "password") {
    setMode(m); setProblem(null); setPwErr(null);
    // "Create account" is a one-time choice; the phone remembers only code / password for next time.
    if (m !== "new") { try { localStorage.setItem("rxf-signin-mode", m); } catch { /* storage blocked */ } }
  }
  async function signInPassword(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!validEmail(email)) { setProblem("bad_email"); return; }
    setBusy(true); setProblem(null); setPwErr(null);
    viaPassword.current = true;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error || !data.session) { setPwErr(pwProblem(error as { code?: string; message?: string } | null)); return; }
      try { localStorage.setItem(PW_SET_KEY, "yes"); } catch { /* storage blocked */ }
      navigate({ to: dest, search: task ? { task } : {}, replace: true });
    } catch { setPwErr("failed"); } finally { setBusy(false); }
  }

  // A phone that is already signed in goes straight on; no internet keeps the saved sign-in ("Try again"),
  // never treated as signed out. A sign-in link from the email also lands here and is picked up the same way.
  async function checkSaved() {
    setChecking(true);
    setOffline(false);
    const d = await checkSavedSignIn();
    if (d === "allow") return fromLink ? goAfterEmail() : navigate({ to: dest, search: task ? { task } : {}, replace: true });
    if (d === "offline") setOffline(true);
    setChecking(false);
  }
  useEffect(() => { void checkSaved(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => {
    if (wait <= 0) return;
    const h = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(h);
  }, [wait]);
  useEffect(() => {
    // The email's sign-in link (if the template has one) signs in in the background: follow it.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session && !viaPassword.current) goAfterEmail();
    });
    return () => data.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dest, navigate]);

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    if (busy || wait > 0) return;
    if (!validEmail(email)) { setProblem("bad_email"); return; }
    setBusy(true);
    setProblem(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/auth${next ? `?${new URLSearchParams({ next, ...(task ? { task } : {}) }).toString()}` : ""}`,
          ...(name.trim() ? { data: { full_name: name.trim() } } : {}),
        },
      });
      if (error) { setProblem(otpProblem(error as { status?: number; code?: string; message?: string })); return; }
      setStep("code");
      setCode("");
      setWait(OTP_RESEND_SECONDS);
    } catch {
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (busy || !validOtp(code)) return;
    setBusy(true);
    setProblem(null);
    try {
      const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: "email" });
      if (error || !data.session) { setProblem(error ? otpProblem(error as { status?: number; code?: string; message?: string }) : "wrong"); return; }
      goAfterEmail();
    } catch {
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-sm space-y-5 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(mode === "new" && step === "email" ? authUi.newTitle : authUi.otpTitle)}</h1>
        {invited && <p className="font-semibold" role="status">{t(invitedRole[invited])}</p>}
        {next && (
          <div role="status" className="space-y-2 rounded-lg border-2 border-accent bg-accent/15 p-3">
            <p className="font-semibold">{t(authUi.privatePrompt)}</p>
            <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-primary underline">← {t(authUi.backHome)}</Link>
          </div>
        )}
        {checking && !offline && <p role="status" className="text-lg font-semibold">{t(authUi.opening)}</p>}
        {offline && (
          <div role="alert" className="space-y-3">
            <p className="rounded-xl border-2 border-accent bg-accent/15 p-4 text-lg font-semibold">{t(authUi.offlineKeep)}</p>
            <button type="button" onClick={() => void checkSaved()} className="min-h-14 w-full rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">{t(authUi.tryAgain)}</button>
          </div>
        )}

        {!checking && !offline && step === "email" && (
          <PinSignIn onSignedIn={() => void navigate({ to: dest, search: task ? { task } : {}, replace: true })} />
        )}
        {!checking && !offline && step === "email" && (
          <section className="space-y-3 rounded-2xl border-2 border-primary bg-primary/5 p-4">
            <h2 className="text-xl font-bold">{t(authUi.waTitle)}</h2>
            <p>{t(authUi.waIntro)}</p>
            <a href={botLink("Hi")} target="_blank" rel="noopener noreferrer"
              className="flex min-h-16 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xl font-bold text-primary-foreground">
              <span aria-hidden="true">📲</span>{t(authUi.waButton)}
            </a>
          </section>
        )}
        {!checking && !offline && step === "email" && !others && (
          <button type="button" onClick={() => setOthers(true)} className="min-h-12 w-full font-semibold text-primary underline">
            {t(authUi.waOther)}
          </button>
        )}

        {!checking && !offline && step === "email" && others && (
          <div className="space-y-2">
            <div role="group" className="grid grid-cols-2 gap-2">
              {(["code", "password"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={mode === m} onClick={() => pickMode(m)}
                  className={`min-h-12 rounded-xl border-2 font-bold ${mode === m ? "border-primary bg-primary text-primary-foreground" : "border-primary text-primary"}`}>
                  {t(m === "code" ? pwUi.tabCode : pwUi.tabPassword)}
                </button>
              ))}
            </div>
            <button type="button" aria-pressed={mode === "new"} onClick={() => pickMode("new")}
              className={`min-h-12 w-full rounded-xl border-2 border-dashed font-bold ${mode === "new" ? "border-primary bg-primary text-primary-foreground" : "border-primary text-primary"}`}>
              {t(pwUi.tabNew)}
            </button>
          </div>
        )}
        {!checking && !offline && others && step === "email" && mode === "password" && (
          <form onSubmit={(e) => void signInPassword(e)} className="space-y-4">
            <p>{t(pwUi.passwordIntro)}</p>
            <label className="block space-y-1">
              <span className="font-semibold">{t(authUi.email)}</span>
              <input className={input} type="email" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); setProblem(null); setPwErr(null); }} required autoComplete="email" disabled={busy} />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">{t(pwUi.password)}</span>
              <input className={input} type={showPw ? "text" : "password"} value={password} onChange={(e) => { setPassword(e.target.value); setPwErr(null); }} required autoComplete="current-password" disabled={busy} />
            </label>
            <button type="button" onClick={() => setShowPw(!showPw)} className="min-h-11 font-semibold text-primary underline">{t(showPw ? pwUi.hide : pwUi.show)}</button>
            <Button type="submit" disabled={busy || !email.trim() || !password} className="min-h-14 w-full text-xl font-bold">
              {busy ? t(authUi.wait) : t(pwUi.signIn)}
            </Button>
            {pwErr && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{t(pwUi.problems[pwErr])}</p>}
            {(pwErr === "wrong" || pwErr === "unconfirmed") && (
              <button type="button" onClick={() => pickMode("new")} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary">
                {t(pwUi.tryNew)}
              </button>
            )}
          </form>
        )}

        {!checking && !offline && others && step === "email" && mode === "new" && (
          <form onSubmit={sendCode} className="space-y-4">
            <div role="status" className="rounded-lg bg-secondary p-3 font-semibold">{t(authUi.newIntro)}</div>
            <label className="block space-y-1">
              <span className="font-semibold">{t(authUi.newName)}</span>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" disabled={busy} />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">{t(authUi.email)}</span>
              <input className={input} type="email" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); setProblem(null); }} required autoComplete="email" disabled={busy} />
            </label>
            <Button type="submit" disabled={busy || !email.trim()} className="min-h-14 w-full text-xl font-bold">
              {busy ? t(authUi.wait) : t(authUi.newSend)}
            </Button>
          </form>
        )}

        {!checking && !offline && others && step === "email" && mode === "code" && (
          <form onSubmit={sendCode} className="space-y-4">
            <p>{t(authUi.otpIntro)}</p>
            <label className="block space-y-1">
              <span className="font-semibold">{t(authUi.email)}</span>
              <input className={input} type="email" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); setProblem(null); }} required autoComplete="email" disabled={busy} />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">{t(authUi.otpName)}</span>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" disabled={busy} />
            </label>
            <Button type="submit" disabled={busy || !email.trim()} className="min-h-14 w-full text-xl font-bold">
              {busy ? t(authUi.wait) : t(authUi.otpSend)}
            </Button>
          </form>
        )}

        {!checking && !offline && step === "code" && (
          <div className="space-y-4">
            <p role="status" className="font-semibold">{t(authUi.otpSent)} <span className="break-all">{email.trim().toLowerCase()}</span></p>
            <p className="text-sm">{t(authUi.otpCheck)}</p>
            <form onSubmit={verify} className="space-y-3">
              <label className="block space-y-2">
                <span className="font-semibold">{t(authUi.otpCode)}</span>
                <input className={`${input} min-h-14 text-center text-2xl tracking-widest`} inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code"
                  maxLength={10} value={code} onChange={(e) => { setCode(normalizeOtp(e.target.value)); setProblem(null); }} required disabled={busy} />
              </label>
              <Button type="submit" disabled={busy || !validOtp(code)} className="min-h-14 w-full text-xl font-bold">
                {busy ? t(authUi.wait) : t(authUi.otpVerify)}
              </Button>
            </form>
            <p className="text-sm text-muted-foreground">{t(authUi.otpSpam)}</p>
            <div className="flex flex-col gap-1">
              <button type="button" disabled={busy || wait > 0} onClick={() => void sendCode()} className="min-h-11 text-left font-semibold text-primary underline disabled:no-underline disabled:opacity-60">
                {wait > 0 ? `${t(authUi.otpResendIn)} ${wait}s` : t(authUi.otpResend)}
              </button>
              <button type="button" disabled={busy} onClick={() => { setStep("email"); setProblem(null); }} className="min-h-11 text-left font-semibold text-primary underline">
                {t(authUi.otpOtherEmail)}
              </button>
            </div>
          </div>
        )}

        {problem && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{t(problemText[problem])}</p>}
        {!checking && !offline && (others || step === "code") && <p className="rounded-lg bg-secondary p-3 text-sm">{t(authUi.otpShopNote)}</p>}
      </div>
    </SiteShell>
  );
}
