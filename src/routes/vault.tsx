import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Lock, Share2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { useVertical } from "@/lib/use-vertical";
import { vaultForwardText, vaultItemsFor, vaultUi as u } from "@/lib/vault-hub";

// One Vault page for every app; each item opens an existing private page (sign-in asked there).
export const Route = createFileRoute("/vault")({
  head: () => ({
    meta: [
      { title: "Rx Vault — Rx Fingertip" },
      {
        name: "description",
        content: "GST bills, profit & GST books and health records, kept safe in one place.",
      },
    ],
  }),
  component: VaultPage,
});

function VaultPage() {
  const { t, lang } = useLang();
  const app = useVertical();
  const items = vaultItemsFor(app === "patient");
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="flex items-center gap-2 text-3xl font-bold text-primary">
          <Lock aria-hidden className="h-7 w-7" /> {t(u.title)}
        </h1>
        <p>{t(u.intro)}</p>
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.to}>
              <Link
                to={i.to}
                className="flex min-h-16 items-center justify-between gap-3 rounded-xl border-2 border-primary/30 bg-card p-4 hover:border-primary"
              >
                <span>
                  <span className="block text-lg font-bold text-primary">{t(i.label)}</span>
                  <span className="block text-sm text-muted-foreground">{t(i.note)}</span>
                </span>
                <ChevronRight aria-hidden className="h-6 w-6 shrink-0 text-primary" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">{t(u.signIn)}</p>
        <button
          type="button"
          onClick={() =>
            void shareText(vaultForwardText(lang === "te" ? "te" : "en", origin, app === "patient"))
          }
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-lg font-bold text-white"
        >
          <Share2 aria-hidden className="h-5 w-5" /> {t(u.forward)}
        </button>
      </div>
    </SiteShell>
  );
}
