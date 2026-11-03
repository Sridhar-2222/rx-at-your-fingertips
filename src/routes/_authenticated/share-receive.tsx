import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/net-status";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { clearShared, destinationsFor, listShared, type SharedFile } from "@/lib/shared-files";
import { sharedUi } from "@/lib/shared-files-content";

type Search = { status?: "ok" | "none" | "failed" };
export const Route = createFileRoute("/_authenticated/share-receive")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const v = s["status"];
    return v === "ok" || v === "none" || v === "failed" ? { status: v } : {};
  },
  head: () => ({ meta: [{ title: "Shared files — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: ShareReceive,
});

function ShareReceive() {
  const { t } = useLang();
  const { status } = Route.useSearch();
  const { session, ready } = useSession();
  const [items, setItems] = useState<SharedFile[] | null>(null);
  const [account, setAccount] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void listShared().then((rows) => live && setItems(rows));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (!session) return void setAccount(null);
    let live = true;
    void supabase
      .from("profiles")
      .select("account_type")
      .eq("user_id", session.user.id)
      .maybeSingle()
      .then(({ data, error }) => live && setAccount(error ? null : (data?.account_type ?? null)));
    return () => {
      live = false;
    };
  }, [ready, session]);
  const destinations = destinationsFor(account);
  return (
    <SiteShell>
      <main className="mx-auto max-w-md space-y-4 px-4 py-6">
        <h1 className="text-2xl font-bold text-primary">{t(sharedUi.title)}</h1>
        <p className="text-sm text-muted-foreground">{t(sharedUi.intro)}</p>
        {status === "failed" && <p role="alert" className="font-semibold text-destructive">{t(sharedUi.failed)}</p>}
        {status === "none" && <p role="alert" className="font-semibold text-destructive">{t(sharedUi.rejected)}</p>}
        {items === null || account === undefined ? (
          <Loading />
        ) : items.length === 0 ? (
          <p>{t(sharedUi.none)}</p>
        ) : (
          <>
            <ul className="space-y-1 rounded-lg border p-3">
              {items.map((s) => (
                <li key={s.id} className="break-all text-sm">
                  {s.file.name}
                </li>
              ))}
            </ul>
            {destinations.length === 0 ? (
              <p role="status">{t(sharedUi.noDestination)}</p>
            ) : (
              <section className="space-y-2" aria-label={t(sharedUi.chooseWhere)}>
                <h2 className="text-lg font-bold">{t(sharedUi.chooseWhere)}</h2>
                {destinations.map((d) => (
                  <Button key={d.to} asChild className="h-auto min-h-16 w-full flex-col items-start whitespace-normal px-4 py-3 text-left">
                    <Link to={d.to}>
                      <span className="text-lg font-bold">{t(d.title)}</span>
                      <span className="text-sm font-normal">{t(d.hint)}</span>
                    </Link>
                  </Button>
                ))}
              </section>
            )}
            <Button
              variant="outline"
              className="min-h-12 w-full"
              onClick={() => {
                void clearShared().then(() => setItems([]));
              }}
            >
              {t(sharedUi.discard)}
            </Button>
          </>
        )}
      </main>
    </SiteShell>
  );
}
