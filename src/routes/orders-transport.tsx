// Orders & Transport (owner, 25 Nov 2026; docs/PLAN-5-APPS.md): two big doors until step 6 joins them into one app.
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { FIVE_APPS, ORDERS_TRANSPORT } from "@/lib/five-apps";

export const Route = createFileRoute("/orders-transport")({ component: OrdersTransport });

function OrdersTransport() {
  const { t } = useLang();
  const me = FIVE_APPS.find((a) => a.id === "orders-transport")!;
  return (
    <SiteShell>
      <main className="mx-auto max-w-md space-y-4 px-4 py-6">
        <h1 className="text-2xl font-bold text-primary">
          {me.emoji} {t(me.name)}
        </h1>
        <ul className="grid gap-3">
          {ORDERS_TRANSPORT.map((d) => (
            <li key={d.id}>
              <Link
                to={d.to}
                className="flex min-h-28 items-center gap-4 rounded-2xl border-2 border-primary/30 bg-background px-5 text-xl font-bold text-primary shadow-sm active:scale-[0.98]"
              >
                <span aria-hidden className="text-4xl">
                  {d.emoji}
                </span>
                {t(d.name)}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </SiteShell>
  );
}
