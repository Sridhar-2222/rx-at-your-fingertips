import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { ACCOUNT_TYPES, accountTypeLabel, errorKey, errorText, welcomeUi, workspaceKind, type AccountType, type ErrorKey } from "@/lib/auth-content";

export const Route = createFileRoute("/_authenticated/welcome")({
  head: () => ({
    meta: [
      { title: "Welcome — Rx Fingertip" },
      { name: "description", content: "Choose your account type and open your own workspace." },
      { property: "og:title", content: "Welcome — Rx Fingertip" },
      { property: "og:description", content: "Set up your Rx Fingertip account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  const { t } = useLang();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [type, setType] = useState<AccountType | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ErrorKey | null>(null);

  async function saveType(tp: AccountType) {
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").update({ account_type: tp }).eq("user_id", u.user!.id);
    if (error) throw new Error(error.message);
  }

  async function go(e: FormEvent | null, createBiz: boolean) {
    e?.preventDefault();
    if (!type) return;
    setBusy(true); setErr(null);
    try {
      await saveType(type);
      const kind = workspaceKind[type];
      if (createBiz && kind) {
        const { error } = await supabase.rpc("create_my_workspace", { p_kind: kind, p_name: name });
        if (error) throw new Error(error.message);
      }
      await qc.invalidateQueries({ queryKey: ["mine"] });
      navigate({ to: "/pharmacy" });
    } catch (x) {
      setErr(errorKey(x instanceof Error ? x.message : ""));
    } finally { setBusy(false); }
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-md space-y-5 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(welcomeUi.title)}</h1>
        <p>{t(welcomeUi.pick)}</p>
        <div role="radiogroup" aria-label={t(welcomeUi.accountType)} className="grid gap-2">
          {ACCOUNT_TYPES.map((a) => (
            <button key={a} type="button" role="radio" aria-checked={type === a} onClick={() => setType(a)}
              className={`min-h-14 rounded-xl border-2 px-4 text-left text-lg font-bold ${type === a ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"}`}>
              {t(accountTypeLabel[a])}
            </button>
          ))}
        </div>
        {type === "patient" && (
          <div className="space-y-3 rounded-xl border bg-card p-4">
            <p>{t(welcomeUi.patientBody)}</p>
            <button disabled={busy} onClick={() => go(null, false)} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(welcomeUi.patientSave)}</button>
          </div>
        )}
        {type && type !== "patient" && (
          <form onSubmit={(e) => go(e, true)} className="space-y-3 rounded-xl border bg-card p-4">
            <label className="block space-y-1">
              <span className="font-semibold">{t(welcomeUi.bizName)}</span>
              <input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" />
            </label>
            <button disabled={busy} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(welcomeUi.create)}</button>
            <p className="rounded-lg bg-accent/15 p-3 text-sm">{t(welcomeUi.joinNote)}</p>
            <button type="button" disabled={busy} onClick={() => go(null, false)} className="min-h-11 w-full font-semibold text-primary underline">{t(welcomeUi.justStaff)}</button>
          </form>
        )}
        {err && <p role="alert" className="font-semibold text-destructive">{t(errorText[err])}</p>}
      </div>
    </SiteShell>
  );
}
