// Bharose AI Store → Customer vault: saved links, notes, photos, videos and files (owner, 9 Nov 2026).
// Links and notes are the person's own (customer_vault.saved_items, owner only); files stay on this phone.
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { useAppManifest } from "@/components/app-install";
import { VaultSaved } from "@/components/vault-saved";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { shelfFor } from "@/lib/phone-papers";
import { VAULT_BRAND } from "@/lib/vault-hub";

export const Route = createFileRoute("/_authenticated/vault_/saved")({
  head: () => ({ meta: [{ title: "Saved — Bharose AI Store" }, { name: "robots", content: "noindex" }] }),
  component: VaultSavedPage,
});

function VaultSavedPage() {
  const { t } = useLang();
  useAppManifest("/apps/vault.webmanifest");
  const { session } = useSession();
  return (
    <SiteShell brand={VAULT_BRAND}>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {session && <VaultSaved shelf={shelfFor(session.user.id, "vault")} />}
        <Link to="/whatsapp-link" className="flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#25D366] px-4 font-semibold">
          <MessageCircle aria-hidden className="h-5 w-5 shrink-0 text-[#128C7E]" />
          {t({ en: "Link WhatsApp", te: "WhatsApp లింక్ చేయండి" })}
        </Link>
      </div>
    </SiteShell>
  );
}
