// A shop opened a vault for this person (link sent by SMS / WhatsApp; owner, 23 Nov 2026). Public page: a visitor
// is asked to sign in, and the code is kept on this phone so /vault/shops finishes the claim in one tap.
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading } from "@/components/net-status";
import { ClaimCard, savePending } from "@/components/shop-vault-cards";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { bvUi as u, CLAIM_TEXT, cleanCode, validClaimCode } from "@/lib/biz-vault-core";

export const Route = createFileRoute("/vault_/claim/$code")({
  head: () => ({ meta: [{ title: "Your Bharose Store — Bharose Store" }, { name: "robots", content: "noindex" }] }),
  component: ClaimPage,
});

function ClaimPage() {
  const { t } = useLang();
  const { code: raw } = Route.useParams();
  const code = cleanCode(raw);
  const ok = validClaimCode(code);
  const { session, ready } = useSession();
  const navigate = useNavigate();
  useEffect(() => { if (ok && ready && !session) savePending("claim", code); }, [ok, ready, session, code]);
  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-md space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.myShopVaults)}</h1>
        {!ok ? <p role="alert" className="font-semibold text-destructive">{t(CLAIM_TEXT.bad_code)}</p>
          : !ready ? <Loading />
          : !session ? (
            <Link to="/auth" search={{ next: "/vault/shops" }} className="flex min-h-14 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">{t(u.signIn)}</Link>
          ) : <ClaimCard code={code} onDone={(v) => void navigate({ to: "/vault/shops", search: { v }, replace: true })} />}
      </main>
    </SiteShell>
  );
}
