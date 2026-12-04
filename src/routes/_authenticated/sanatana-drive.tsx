import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Button } from "@/components/ui/button";
import { Loading, LoadFailed } from "@/components/net-status";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { driveConnect, driveDisconnect, driveStatus } from "@/lib/sanatana-drive";

export const Route = createFileRoute("/_authenticated/sanatana-drive")({
  component: SanatanaDrivePage,
});

function SanatanaDrivePage() {
  const { isOwner, checking } = usePlatformOwner();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const q = useQuery({
    queryKey: ["sanatana-drive-status"],
    queryFn: driveStatus,
    enabled: isOwner,
    retry: false,
  });
  const run = async (job: () => Promise<unknown>) => {
    setBusy(true);
    setFailed(false);
    try {
      await job();
      await qc.invalidateQueries({ queryKey: ["sanatana-drive-status"] });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const s = q.data;
  return (
    <SiteShell>
      <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
        <BackHome />
        <header>
          <h1 className="text-3xl font-bold text-primary">Sanatana AI · Google Drive</h1>
          <p className="text-muted-foreground">
            Scripture documents and archives are kept in Google Drive. Owner only.
          </p>
        </header>
        {checking ? (
          <Loading />
        ) : !isOwner ? (
          <p className="rounded-2xl border-2 border-primary/15 bg-card p-4">
            This page is for the owner.
          </p>
        ) : q.isPending ? (
          <Loading />
        ) : q.isError || !s ? (
          <LoadFailed onRetry={() => void q.refetch()} />
        ) : (
          <section className="space-y-3 rounded-2xl border-2 border-primary/15 bg-card p-4">
            <p className="text-xl font-semibold">
              {s.connected
                ? "Connected"
                : s.needs_reconnect
                  ? "Google withdrew the permission. Connect again."
                  : "Not connected"}
            </p>
            {s.connected && (
              <p className="text-sm text-muted-foreground">
                Library folder: {s.folder_ready ? "ready" : "made on first use"}. This app can see
                only the files it creates.
              </p>
            )}
            {s.connected ? (
              <Button
                variant="outline"
                className="min-h-12 w-full"
                disabled={busy}
                onClick={() => void run(driveDisconnect)}
              >
                Disconnect
              </Button>
            ) : (
              <Button
                className="min-h-12 w-full"
                disabled={busy}
                onClick={() => void run(() => driveConnect())}
              >
                Connect Google Drive
              </Button>
            )}
            {failed && (
              <p className="text-sm text-destructive">That did not work. Please try again.</p>
            )}
          </section>
        )}
      </main>
    </SiteShell>
  );
}
