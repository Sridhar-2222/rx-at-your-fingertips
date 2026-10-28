import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { authUi } from "@/lib/auth-content";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Rx Fingertip" },
      { name: "description", content: "Set a new Rx Fingertip password." },
      { property: "og:title", content: "Reset password — Rx Fingertip" },
      { property: "og:description", content: "Set a new password for your Rx Fingertip account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const { t } = useLang();
  const [pw, setPw] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) setErr(error.message);
    else setDone(true);
  }
  return (
    <SiteShell>
      <div className="mx-auto max-w-sm space-y-4 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(authUi.setPassword)}</h1>
        {done ? (
          <>
            <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3 font-semibold">{t(authUi.passwordSaved)}</p>
            <Link to="/pharmacy" className="inline-flex min-h-12 items-center rounded-xl bg-primary px-4 font-bold text-primary-foreground">{t(authUi.myPharmacy)}</Link>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block space-y-1">
              <span className="font-semibold">{t(authUi.newPassword)}</span>
              <input type="password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" autoComplete="new-password" />
            </label>
            {err && <p role="alert" className="text-sm font-semibold text-destructive">{err}</p>}
            <button className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(authUi.setPassword)}</button>
          </form>
        )}
      </div>
    </SiteShell>
  );
}
