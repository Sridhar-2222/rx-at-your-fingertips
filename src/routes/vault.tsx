import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeftRight, ChevronRight, Lock, Share2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { grUi } from "@/lib/groups";
import { VAULT_BRAND, vaultForwardText, vaultUi as u } from "@/lib/vault-hub";
import { PAIRS, ROLES, roleUi as r, savedRole, type RoleId } from "@/lib/role-vault";
import { canInstall, onInstallChange, promptInstall } from "@/lib/pwa";
import { savedVertical, verticalManifest } from "@/lib/verticals";
import { vaultHostNow } from "@/lib/vault-app";

/** Bharose AI Store installs as its own home-screen app (owner, 9 Nov 2026). */
export const VAULT_MANIFEST = "/apps/vault.webmanifest";
function setManifest(href: string) {
  const link = typeof document === "undefined" ? null : document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (link && link.getAttribute("href") !== href) link.setAttribute("href", href);
}

// One Vault for everyone. Owner, 28 Nov 2026: two roles per pair (chemist–patient, hospital–patient, doctor–patient,
// auto driver–passenger, business owner–customer), the WhatsApp bot between them, the Vault as each role's tool.
// So /vault only asks "Who are you?"; each role's page is /vault/r/<role> (lib/role-vault.ts).
export const Route = createFileRoute("/vault")({
  head: () => ({
    meta: [
      { title: "Bharose Store" },
      {
        name: "description",
        content: "A free, safe place for everyone: your links, photos, videos and bills; your business; your health papers.",
      },
    ],
  }),
  component: VaultPage,
});

function VaultPage() {
  const { t, lang } = useLang();
  const [last, setLast] = useState<RoleId | null>(null);
  const [vaultApp, setVaultApp] = useState(false);
  useEffect(() => { setLast(savedRole()); setVaultApp(vaultHostNow()); }, []);
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  // While the Vault page is open, "Add to Home screen" installs Bharose AI Store; leaving restores this phone's app.
  useEffect(() => {
    setManifest(VAULT_MANIFEST);
    return () => { if (!vaultHostNow()) setManifest(verticalManifest(savedVertical())); };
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
    <SiteShell brand={VAULT_BRAND}>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {!standalone && !vaultApp && <BackHome />}
        <h1 className="flex items-center gap-2 font-display text-4xl font-semibold leading-tight">
          <Lock aria-hidden className="h-7 w-7" /> {t(u.title)}
        </h1>
        {/* Not text-muted-foreground: styles.css hides grey helper lines in main. */}
        <p className="text-lg font-semibold text-primary">{t(u.tagline)}</p>
        {last && (
          <Link to="/vault/r/$role" params={{ role: last }} className="flex min-h-14 items-center justify-between gap-3 rounded-full bg-primary px-5 text-lg font-semibold text-primary-foreground shadow-lg shadow-primary/20">
            <span>{t(r.again)} {t(ROLES[last].label)}</span><ChevronRight aria-hidden className="h-5 w-5" />
          </Link>
        )}
        {/* Bharose-style picker (owner liked "What do you want to use today?"): one card per pair, two big sides. */}
        <section aria-labelledby="who" className="space-y-3">
          <div>
            <h2 id="who" className="font-display text-2xl font-semibold">{t(r.who)}</h2>
            <p className="text-sm text-muted-foreground">{t(r.sub)}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {PAIRS.map(([a, b]) => (
              <li key={`${a}-${b}`} className="rounded-3xl border bg-card p-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <Link to="/vault/r/$role" params={{ role: a }} className="flex min-h-16 flex-1 items-center justify-center rounded-2xl bg-primary/10 px-2 text-center text-lg font-semibold text-primary">{t(ROLES[a].label)}</Link>
                  <ArrowLeftRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
                  <Link to="/vault/r/$role" params={{ role: b }} className="flex min-h-16 flex-1 items-center justify-center rounded-2xl bg-mint px-2 text-center text-lg font-semibold text-mint-foreground">{t(ROLES[b].label)}</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <div className="flex flex-wrap gap-2">
          <Link to="/vault/groups" className="rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground">{t(grUi.title)}</Link>
          <Link to="/vault/home" className="rounded-full border px-4 py-2 font-semibold">{t(u.home)}</Link>
          <Link to="/vault/documents" className="rounded-full border px-4 py-2 font-semibold">{t(u.documents)}</Link>
        </div>
        {!standalone && (
          <div className="space-y-2">
            <button type="button" onClick={() => { if (installable) void promptInstall(); else setShowHow(true); }}
              className="flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-primary px-4 text-lg font-bold text-primary">
              {t(u.install)}
            </button>
            {showHow && <p className="rounded-lg bg-secondary p-3 text-sm">{t(u.installHow)}</p>}
          </div>
        )}
        <button
          type="button"
          onClick={() => void shareText(vaultForwardText(lang === "te" ? "te" : "en", origin))}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-lg font-bold text-white"
        >
          <Share2 aria-hidden className="h-5 w-5" /> {t(u.forward)}
        </button>
      </div>
    </SiteShell>
  );
}
