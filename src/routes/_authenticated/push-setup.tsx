// Owner-only: one-time set-up of phone reminders (step 7c). Makes the VAPID key pair and a scheduler password
// INSIDE THIS BROWSER (WebCrypto) — nothing is sent anywhere — and shows exactly where to paste each value.
// Values are never stored by the app and must never be sent in chat.
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading } from "@/components/net-status";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { b64u, newVapidKeys } from "@/lib/web-push";

export const Route = createFileRoute("/_authenticated/push-setup")({
  head: () => ({ meta: [{ title: "Reminders set-up" }, { name: "robots", content: "noindex" }] }),
  component: PushSetup,
});

type Keys = { publicKey: string; privateKey: string; cron: string };

function Row({ name, value, where }: { name: string; value: string; where: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <li className="space-y-1 rounded-lg border-2 p-3">
      <p className="font-mono font-bold">{name}</p>
      <p className="text-sm text-muted-foreground">{where}</p>
      <p className="break-all rounded bg-secondary p-2 font-mono text-xs">{value}</p>
      <button type="button" onClick={() => { void navigator.clipboard?.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="min-h-11 rounded-lg border px-3 font-semibold">{copied ? "✓ Copied" : "Copy"}</button>
    </li>
  );
}

function PushSetup() {
  const { isOwner, checking } = usePlatformOwner();
  const [k, setK] = useState<Keys | null>(null);
  if (checking) return <SiteShell><main className="mx-auto max-w-2xl px-4 py-6"><Loading /></main></SiteShell>;
  if (!isOwner) return <SiteShell><main className="mx-auto max-w-2xl px-4 py-6"><p>Only the app owner can open this page.</p></main></SiteShell>;
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">Phone reminders — one-time set-up</h1>
        <p>These values are made on this phone only. Do not send them in any chat. Paste each one where shown, then this page can be closed (nothing is saved here).</p>
        <button type="button" onClick={async () => { const v = await newVapidKeys(); setK({ ...v, cron: b64u(crypto.getRandomValues(new Uint8Array(32))) }); }} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground">Make the keys</button>
        {k && (
          <ol className="space-y-3">
            <Row name="VAPID_PUBLIC_KEY" value={k.publicKey} where="Lovable → project → Settings → Secrets → Add secret" />
            <Row name="VAPID_PRIVATE_KEY" value={k.privateKey} where="Lovable → Secrets (keep secret)" />
            <Row name="VAPID_SUBJECT" value="mailto:support@rxfinger.com" where="Lovable → Secrets (a contact address for push services)" />
            <Row name="PUSH_CRON_SECRET" value={k.cron} where="BOTH: Lovable → Secrets, AND GitHub → repository → Settings → Secrets and variables → Actions → New repository secret" />
          </ol>
        )}
        <p className="text-sm">Also needed in Lovable Secrets: RXF_SERVICE_KEY = the Supabase "secret" key (Supabase → Project Settings → API Keys → Secret keys → copy). Lovable does not allow names starting with SUPABASE_. After saving, press Publish once so the server sees the new secrets.</p>
      </main>
    </SiteShell>
  );
}
