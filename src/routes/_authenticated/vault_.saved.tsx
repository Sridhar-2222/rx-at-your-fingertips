// Fingertip Vault → Customer vault: saved links, notes, photos, videos and files (owner, 9 Nov 2026).
// Links and notes are the person's own (customer_vault.saved_items, owner only); files stay on this phone.
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Lock, MessageCircle } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { AddToHome, useAppManifest } from "@/components/app-install";
import { VaultSaved } from "@/components/vault-saved";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { shelfFor } from "@/lib/phone-papers";
import { VAULT_BRAND, vaultUi } from "@/lib/vault-hub";

export const Route = createFileRoute("/_authenticated/vault_/saved")({
  head: () => ({ meta: [{ title: "Saved — Fingertip Vault" }, { name: "robots", content: "noindex" }] }),
  component: VaultSavedPage,
});

function VaultSavedPage() {
  const { t } = useLang();
  useAppManifest("/apps/vault.webmanifest");
  const { session } = useSession();
  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <Link to="/vault" className="inline-flex min-h-12 items-center gap-1 font-semibold text-primary underline">
          <ChevronLeft aria-hidden className="h-5 w-5" /> {t(vaultUi.title)}
        </Link>
        <h1 className="flex items-center gap-2 text-3xl font-bold text-primary">
          <Lock aria-hidden className="h-7 w-7" /> {t(vaultUi.title)}
        </h1>
        {session && <VaultSaved shelf={shelfFor(session.user.id, "vault")} />}
        <Link to="/whatsapp-link" className="flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#25D366] px-4 font-semibold">
          <MessageCircle aria-hidden className="h-5 w-5 shrink-0 text-[#128C7E]" />
          {t({ en: "Save by forwarding on WhatsApp: link your number once →", te: "WhatsApp లో ఫార్వర్డ్ చేసి సేవ్ చేయండి: మీ నంబర్‌ను ఒకసారి లింక్ చేయండి →" })}
        </Link>
        <AddToHome />
      </main>
    </SiteShell>
  );
}
