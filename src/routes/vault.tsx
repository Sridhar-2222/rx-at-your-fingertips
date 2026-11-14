import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, HeartPulse, Lock, Share2, Store, UserRound } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { useVertical } from "@/lib/use-vertical";
import { doorsFor, GST_ITEMS, POCKETKEEPER_URL, showGst, VAULT_BRAND, vaultForwardText, vaultUi as u, type DoorId } from "@/lib/vault-hub";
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
  const doors = doorsFor(app);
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
        <h1 className="flex items-center gap-2 text-3xl font-bold text-primary">
          <Lock aria-hidden className="h-7 w-7" /> {t(u.title)}
        </h1>
        <p>{t(u.intro)}</p>
        {/* Generic Vault (PR #202): its home and document pages, reachable by visible buttons. */}
        <div className="grid grid-cols-2 gap-3">
          <Link to="/vault/home" className="flex min-h-16 items-center justify-center rounded-2xl bg-primary px-3 text-center text-lg font-bold text-primary-foreground">{t(u.home)}</Link>
          <Link to="/vault/documents" className="flex min-h-16 items-center justify-center rounded-2xl border-2 border-primary px-3 text-center text-lg font-bold text-primary">{t(u.documents)}</Link>
        </div>
        <a href={POCKETKEEPER_URL} className="flex min-h-16 items-center justify-center rounded-2xl border-2 border-primary px-3 text-center text-lg font-bold text-primary">{t(u.pocketkeeper)}</a>
        <ul className="space-y-3">
          {doors.map((d) => {
            const Icon = DOOR_ICON[d.id];
            return (
              <li key={d.id} className="rounded-2xl border-2 border-primary/30 bg-card hover:border-primary">
                <Link to={d.to} className="flex min-h-24 items-center gap-3 p-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon aria-hidden className="h-8 w-8" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl font-bold text-primary">{t(d.label)}</span>
                    <span className="block text-sm text-muted-foreground">{t(d.note)}</span>
                  </span>
                  <ChevronRight aria-hidden className="h-6 w-6 shrink-0 text-primary" />
                </Link>
                {d.more?.map((m) => (
                  <Link key={m.to} to={m.to} className="flex min-h-12 items-center justify-between gap-2 border-t px-4 font-semibold text-primary">
                    {t(m.label)} <ChevronRight aria-hidden className="h-5 w-5" />
                  </Link>
                ))}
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
        <p className="text-sm text-muted-foreground">{t(u.signIn)}</p>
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
