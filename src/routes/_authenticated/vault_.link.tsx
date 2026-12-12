// Bharose Customer → Link my chemist (owner, 11 Dec 2026): type the code the chemist gives; the existing claim/join pages finish it.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { linkTarget, linkUi as ui } from "@/lib/customer-home";

export const Route = createFileRoute("/_authenticated/vault_/link")({
  head: () => ({ meta: [{ title: "Link my chemist — Bharose Store" }, { name: "robots", content: "noindex" }] }),
  component: LinkChemist,
});

function LinkChemist() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const go = () => {
    const x = linkTarget(code);
    if (!x) { setBad(true); return; }
    void navigate({ to: x.to, params: { code: x.code } });
  };
  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-md space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(ui.title)}</h1>
        <label className="flex min-h-20 items-center gap-4 rounded-2xl border-2 border-primary/30 bg-card px-5 text-xl font-bold">
          <span className="text-3xl" aria-hidden>⌨️</span>
          <input value={code} onChange={(e) => { setCode(e.target.value); setBad(false); }} aria-label={t(ui.type)} placeholder={t(ui.type)}
            autoCapitalize="characters" autoComplete="off" className="min-w-0 flex-1 bg-transparent uppercase outline-none" />
        </label>
        {bad && <p role="alert" className="font-semibold text-destructive">{t(ui.bad)}</p>}
        <button type="button" onClick={go} className="flex min-h-20 w-full items-center justify-center gap-3 rounded-2xl bg-primary text-xl font-bold text-primary-foreground">
          <span aria-hidden>🔗</span>{t(ui.go)}
        </button>
      </main>
    </SiteShell>
  );
}
