import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, HeartPulse, Lock, Share2, Store, UserRound } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { useVertical } from "@/lib/use-vertical";
import { doorsFor, GST_ITEMS, showGst, VAULT_BRAND, vaultForwardText, vaultUi as u, type DoorId } from "@/lib/vault-hub";
import { canInstall, onInstallChange, promptInstall } from "@/lib/pwa";
import { savedVertical, verticalManifest } from "@/lib/verticals";

/** Fingertip Vault installs as its own home-screen app (owner, 9 Nov 2026). */
export const VAULT_MANIFEST = "/apps/vault.webmanifest";
function setManifest(href: string) {
  const link = typeof document === "undefined" ? null : document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (link && link.getAttribute("href") !== href) link.setAttribute("href", href);
}
const DOOR_ICON: Record<DoorId, typeof Store> = { customer: UserRound, business: Store, patient: HeartPulse };

// One Vault for everyone (homes, street vendors, kirana, big businesses): three doors to existing private pages
// (sign-in is asked there). GST is an optional fold for businesses that have GST.
export const Route = createFileRoute("/vault")({
  head: () => ({
    meta: [
      { title: "Fingertip Vault" },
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
  const app = useVertical();
  // Five apps (plan step 2): Business and Patient vaults are their own tiles on "/", so only the Customer door here.
  const doors = doorsFor(app).filter((d) => d.id === "customer");
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  // While the Vault page is open, "Add to Home screen" installs Fingertip Vault; leaving restores this phone's app.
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
    <SiteShell brand={VAULT_BRAND}>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {!standalone && <BackHome />}
        <h1 className="flex items-center gap-2 font-display text-4xl font-semibold leading-tight">
          <Lock aria-hidden className="h-7 w-7" /> {t(u.title)}
        </h1>
        {/* Clean Bharo-Se-Arch style (owner, 20 Nov 2026): big cards, titles only, no instruction text. */}
        <div className="grid grid-cols-2 gap-3">
          <Link to="/vault/home" className="flex min-h-16 items-center justify-center rounded-full bg-primary px-4 text-center text-lg font-semibold text-primary-foreground shadow-lg shadow-primary/20">{t(u.home)}</Link>
          <Link to="/vault/documents" className="flex min-h-16 items-center justify-center rounded-full border border-border bg-card px-4 text-center text-lg font-semibold">{t(u.documents)}</Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {doors.map((d, i) => {
            const Icon = DOOR_ICON[d.id];
            const tone = ["bg-primary/10 text-primary", "bg-accent/15 text-accent-foreground", "bg-mint text-mint-foreground"][i % 3];
            return (
              <li key={d.id} className="rounded-3xl border bg-card shadow-sm">
                <Link to={d.to} className="flex min-h-24 items-center gap-4 p-5">
                  <span className={`grid size-14 shrink-0 place-items-center rounded-2xl ${tone}`}><Icon aria-hidden className="h-7 w-7" /></span>
                  <span className="min-w-0 flex-1 font-display text-xl font-semibold">{t(d.label)}</span>
                  <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
                </Link>
                {d.more?.length ? (
                  <div className="flex flex-wrap gap-2 px-5 pb-4">
                    {d.more.map((m) => (
                      <Link key={m.to} to={m.to} className="rounded-full bg-secondary px-3 py-1.5 text-sm font-semibold">{t(m.label)}</Link>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
        {showGst(app) && (
          <details className="rounded-xl border-2 border-dashed border-primary/30 p-3">
            <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t(u.gstTitle)}</summary>
            <ul className="mt-2 space-y-2">
              {GST_ITEMS.map((i) => (
                <li key={i.to}>
                  <Link to={i.to} className="flex min-h-14 items-center justify-between gap-3 rounded-lg bg-secondary px-3">
                    <span><span className="block font-bold">{t(i.label)}</span><span className="block text-sm text-muted-foreground">{t(i.note)}</span></span>
                    <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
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
