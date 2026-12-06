// Bharose Store, customer home (owner, 6 Dec 2026): the linked chemist's name on top, then big one-word buttons.
// No descriptions. Buttons not built yet show "Soon" and are never linked.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { myVaults } from "@/lib/biz-vault";
import { CUSTOMER_BUTTONS, customerUi as ui, linkedChemist } from "@/lib/customer-home";

export const Route = createFileRoute("/_authenticated/vault_/customer")({
  head: () => ({ meta: [{ title: "Bharose Customer — Bharose Store" }, { name: "robots", content: "noindex" }] }),
  component: CustomerHome,
});

const big = "flex min-h-20 w-full items-center gap-4 rounded-2xl border-2 px-5 text-xl font-bold";

function CustomerHome() {
  const { lang, t } = useLang();
  const list = useQuery({ queryKey: ["my-biz-vaults"], queryFn: myVaults });
  const chemist = linkedChemist(list.data);
  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(ui.title)}</h1>
        {chemist ? (
          <div className={`${big} border-primary bg-primary/10 text-primary`}>
            <span className="text-3xl" aria-hidden>💊</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{t(ui.myChemist)}</span>{chemist}</span>
          </div>
        ) : (
          <Link to="/vault/shops" className={`${big} border-primary bg-primary/10 text-primary`}>
            <span className="text-3xl" aria-hidden>🔗</span>
            <span>{t(ui.link)}</span>
          </Link>
        )}
        <ul className="space-y-3">
          {CUSTOMER_BUTTONS.map((b) => (
            <li key={b.id}>
              {b.to ? (
                <Link to={b.to} className={`${big} border-primary/30 bg-card hover:border-primary`}>
                  <span className="text-3xl" aria-hidden>{b.icon}</span>
                  <span>{b.label[lang]}</span>
                </Link>
              ) : (
                <div aria-disabled="true" className={`${big} border-dashed border-muted-foreground/40 opacity-70`}>
                  <span className="text-3xl" aria-hidden>{b.icon}</span>
                  <span className="flex-1">{b.label[lang]}</span>
                  <span className="text-xs font-semibold">{t(ui.soon)}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </main>
    </SiteShell>
  );
}
