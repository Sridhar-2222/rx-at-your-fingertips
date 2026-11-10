import { privateTask } from "@/lib/benefit-navigation";
import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { safeNext } from "@/lib/auth-content";
import {
  newPasswordProblem,
  PW_SET_KEY,
  pwProblem,
  pwUi as u,
  type PwProblem,
} from "@/lib/password-signin";

export const Route = createFileRoute("/_authenticated/set-password")({
  validateSearch: (s: Record<string, unknown>): { next?: string | undefined; task?: string } => {
    const n = safeNext(s["next"]);
    const task = privateTask(n, s["task"]);
    return n ? { next: n, ...(task ? { task } : {}) } : {};
  },
  head: () => ({ meta: [{ title: "Set my password — Rx Fingertip" }] }),
  component: SetPasswordPage,
});

const input =
  "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 text-base";

function SetPasswordPage() {
  const { t } = useLang();
  const { next, task } = Route.useSearch();
  const navigate = useNavigate();
  const goOn = () => void navigate({ to: next ?? "/pharmacy", search: task ? { task } : {}, replace: true });
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<PwProblem | null>(null);
  const [done, setDone] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    const pre = newPasswordProblem(a, b);
    if (pre) {
      setProblem(pre);
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: a });
      if (error) {
        setProblem(pwProblem(error as { code?: string; message?: string }));
        return;
      }
      try {
        localStorage.setItem(PW_SET_KEY, "yes");
      } catch {
        /* storage blocked */
      }
      setDone(true);
      setA("");
      setB("");
    } catch {
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <SiteShell>
      <div className="mx-auto max-w-sm space-y-5 px-4 py-8">
        <BackHome />
        <h1 className="flex items-center gap-2 text-3xl font-bold text-primary">
          <KeyRound aria-hidden className="h-7 w-7" /> {t(u.setTitle)}
        </h1>
        {next && !done && (
          <p
            role="status"
            className="rounded-lg border-2 border-primary bg-primary/10 p-3 font-semibold"
          >
            ✅ {t(u.firstStep)}
          </p>
        )}
        <p>{t(u.setIntro)}</p>
        <form onSubmit={(e) => void save(e)} className="space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold">{t(u.newPassword)}</span>
            <input
              className={input}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              value={a}
              onChange={(e) => {
                setA(e.target.value);
                setProblem(null);
                setDone(false);
              }}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">{t(u.again)}</span>
            <input
              className={input}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              value={b}
              onChange={(e) => {
                setB(e.target.value);
                setProblem(null);
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="min-h-11 font-semibold text-primary underline"
          >
            {t(show ? u.hide : u.show)}
          </button>
          <button
            disabled={busy}
            className="min-h-14 w-full rounded-xl bg-primary text-xl font-bold text-primary-foreground disabled:opacity-50"
          >
            {t(u.save)}
          </button>
        </form>
        {done && (
          <p role="status" className="rounded-lg bg-secondary p-3 font-semibold">
            ✅ {t(u.saved)}
          </p>
        )}
        {(done || next) && (
          <button
            type="button"
            onClick={goOn}
            className={
              done
                ? "min-h-14 w-full rounded-xl bg-primary text-xl font-bold text-primary-foreground"
                : "min-h-11 w-full font-semibold text-primary underline"
            }
          >
            {t(done ? u.continue : u.later)}
          </button>
        )}
        {problem && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 p-3 font-semibold text-destructive"
          >
            {t(u.problems[problem])}
          </p>
        )}
        <p className="text-sm text-muted-foreground">{t(u.keep)}</p>
      </div>
    </SiteShell>
  );
}
