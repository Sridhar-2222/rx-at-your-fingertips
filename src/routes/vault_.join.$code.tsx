// "Invite with vault" link from a shop (owner, 23 Nov 2026). Joining needs the consent tick; it links the person to
// the shop and opens their vault in one tap. A visitor signs in first; the code is kept on this phone.
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading } from "@/components/net-status";
import { JoinCard, savePending } from "@/components/shop-vault-cards";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { bvUi as u, cleanCode } from "@/lib/biz-vault-core";

export const Route = createFileRoute("/vault_/join/$code")({
  head: () => ({ meta: [{ title: "Join with Bharose Store — Bharose Store" }, { name: "robots", content: "noindex" }] }),
  component: JoinVaultPage,
});

function JoinVaultPage() {
  const { t } = useLang();
  const { code: raw } = Route.useParams();
  const code = cleanCode(raw);
  const ok = code.length >= 6;
  const { session, ready } = useSession();
  const navigate = useNavigate();
  useEffect(() => { if (ok && ready && !session) savePending("join", code); }, [ok, ready, session, code]);
  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-md space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.myShopVaults)}</h1>
        {!ok ? <p role="alert" className="font-semibold text-destructive">{t(u.shopNotFound)}</p>
          : !ready ? <Loading />
          : !session ? (
            <Link to="/auth" search={{ next: "/vault/shops" }} className="flex min-h-14 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">{t(u.signIn)}</Link>
          ) : <JoinCard code={code} onDone={() => void navigate({ to: "/vault/shops", replace: true })} />}
      </main>
    </SiteShell>
  );
}
