import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, Lock, Share2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { useVertical } from "@/lib/use-vertical";
import { vaultForwardText, vaultItemsFor, vaultUi as u } from "@/lib/vault-hub";
import { canInstall, onInstallChange, promptInstall } from "@/lib/pwa";
import { savedVertical, verticalManifest } from "@/lib/verticals";

/** Rx Vault installs as its own home-screen app (owner, 9 Nov 2026). */
export const VAULT_MANIFEST = "/apps/vault.webmanifest";
const installTxt = {
  add: { en: "📲 Add Rx Vault to home screen", te: "📲 Rx Vault ను హోమ్ స్క్రీన్‌కు చేర్చండి" },
  how: { en: "In Chrome: menu ⋮ → Add to Home screen → Add.", te: "Chrome లో: మెనూ ⋮ → Add to Home screen → Add." },
};
function setManifest(href: string) {
  const link = typeof document === "undefined" ? null : document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (link && link.getAttribute("href") !== href) link.setAttribute("href", href);
}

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
  // While the Vault page is open, "Add to Home screen" installs Rx Vault; leaving restores this phone's app.
  useEffect(() => {
    setManifest(VAULT_MANIFEST);
    return () => setManifest(verticalManifest(savedVertical()));
  }, []);
  const [installable, setInstallable] = useState(false);
  const [showHow, setShowHow] = useState(false);
  useEffect(() => {
    const update = () => setInstallable(canInstall());
    update();
    return onInstallChange(update);
  }, []);
  const standalone = typeof window !== "undefined" && (() => { try { return window.matchMedia("(display-mode: standalone)").matches; } catch { return false; } })();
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
        {!standalone && (
          <div className="space-y-2">
            <button type="button" onClick={() => { if (installable) void promptInstall(); else setShowHow(true); }}
              className="flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-primary px-4 text-lg font-bold text-primary">
              {t(installTxt.add)}
            </button>
            {showHow && <p className="rounded-lg bg-secondary p-3 text-sm">{t(installTxt.how)}</p>}
          </div>
        )}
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
