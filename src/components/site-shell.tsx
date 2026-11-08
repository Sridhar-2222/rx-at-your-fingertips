import { Link, useNavigate } from "@tanstack/react-router";
import { businessUi } from "@/lib/business-identity";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isDeviceAccount, rememberPilotShop } from "@/lib/pilot-session";
import { useSession } from "@/hooks/use-session";
import { authUi, pilotDeviceAccessEnabled } from "@/lib/auth-content";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { ui } from "@/lib/content";
import { stockUi } from "@/lib/stock-content";
import { dashUi } from "@/lib/dashboard-content";
import { ssUi } from "@/lib/shop-stock";
import { captureTitles } from "@/lib/chemist-capture";
import { orUi } from "@/lib/orders";
import { useLang } from "@/lib/i18n";
import { mUi } from "@/lib/modules";
import { psUi } from "@/lib/patient-shops";
import { ShopInboxBell } from "@/components/shop-inbox";
import { InstallBar } from "@/components/install-bar";
import { OwnerObservations } from "@/components/owner-observations";
import { PagePending } from "@/components/page-pending";
import { ShareFingertip } from "@/components/share-fingertip";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { OwnerModuleSwitch } from "@/components/owner-module-switch";
import { ReadingPill } from "@/components/reading-pill";
import { stopReading } from "@/lib/label-reader";
import { useVertical } from "@/lib/use-vertical";
import { saveVertical, verticalName, verticalUi } from "@/lib/verticals";

export function SiteShell({ children }: { children: ReactNode }) {
  const { t, toggle, lang } = useLang();
  const app = useVertical();
  return (
    <div lang={lang} className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:gap-3">
          <Link to="/" className="flex min-h-11 min-w-0 items-center gap-2 font-display text-lg font-bold leading-tight sm:text-xl">
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">Rx</span>
            {app ? t(verticalName[app]) : "Rx Fingertip"}
          </Link>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <AccountButton />
            <button
              type="button"
              onClick={toggle}
              aria-label={t(ui.langAria)}
              className="min-h-11 rounded-full border-2 border-accent px-2.5 text-sm font-semibold text-accent sm:px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t(ui.langLabel)}
            </button>
          </div>
        </div>
      </header>
      <InstallBar />
      <ReadingPill />
      <main className="flex-1">{children}</main>
      {/* Owner plan 8 Nov 2026: working pages show buttons only. Pending lists, observation notes and the
          share panel are owner tools, so only the platform owner sees them. */}
      <OwnerOnly>
        <PagePending />
        <OwnerObservations />
        <SignedInShare />
      </OwnerOnly>
      <footer className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-5xl px-4 py-6">
          {app && (
            <button
              type="button"
              onClick={() => { saveVertical(null); window.location.assign("/"); }}
              className="mb-2 inline-flex min-h-11 items-center rounded-md px-3 font-semibold underline"
            >
              {t(verticalUi.switchApp)}
            </button>
          )}
          <details className="group">
            <summary className="min-h-11 cursor-pointer font-semibold">{t(ui.moreLinks)}</summary>
            <nav className="flex flex-wrap gap-2 pt-2">
            {([
              ["/pharmacy", authUi.myPharmacy],
              ["/shop-stock", captureTitles.product],
              ["/stock-records", ssUi.title],
              ["/orders", orUi.title],
              ["/shortages", mUi.shortTitle],
              ["/stock-import", mUi.impTitle],
              ["/patient-orders", psUi.shopTitle],
              ["/my-health", mUi.myHealth],
              ["/my-shops", psUi.myShops],
              ["/directory", mUi.dirTitle],
              ["/dashboards", dashUi.navDash],
              ["/stock", stockUi.navStock],
              ["/apps", verticalUi.appsTitle],
              ["/about", ui.navAbout],
              ["/contact", ui.navContact],
              ["/privacy", ui.navPrivacy],
              ["/terms", ui.navTerms],
            ] as const).map(([to, label]) => (
              <Link key={to} to={to} className="inline-flex min-h-11 items-center rounded-md px-3 underline-offset-4 hover:underline">
                {t(label)}
              </Link>
            ))}
            <Link to="/photo-review" className="inline-flex min-h-11 items-center rounded-md px-3 underline-offset-4 hover:underline">
              {t({ en: "Photo Desk review", te: "ఫోటో డెస్క్ సమీక్ష" })}
            </Link>
            <Link to="/improvement-register" className="inline-flex min-h-11 items-center rounded-md px-3 underline-offset-4 hover:underline">
              {t({ en: "Improvement register", te: "మెరుగుదల రిజిస్టర్" })}
            </Link>
            </nav>
          </details>
          <p className="mt-3 px-3 text-sm opacity-80">{t(ui.footer)}</p>
          <p className="mt-1 px-3 text-xs opacity-80">{t(businessUi.footer)}</p>
        </div>
      </footer>
    </div>
  );
}

/** Renders its children only for the platform owner (UI only; data access is unchanged). */
function OwnerOnly({ children }: { children: ReactNode }) {
  const { isOwner } = usePlatformOwner();
  return isOwner ? <>{children}</> : null;
}

/** Available on welcome and every signed-in home without reading account data into an invitation. */
function SignedInShare() {
  const { session, ready } = useSession();
  if (!ready || !session) return null;
  return <div className="mx-auto w-full max-w-2xl px-4 py-4"><ShareFingertip /></div>;
}

export function SoonBadge() {
  const { t } = useLang();
  return (
    <span className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
      {t(ui.comingSoon)}
    </span>
  );
}

export function DocPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SiteShell>
      <article className="mx-auto max-w-2xl space-y-4 px-4 py-8 leading-relaxed">
        <h1 className="text-3xl font-bold text-primary">{title}</h1>
        {children}
      </article>
    </SiteShell>
  );
}

function AccountButton() {
  const { t } = useLang();
  const { session, ready } = useSession();
  const navigate = useNavigate();
  const qc = useQueryClient();
  if (!ready) return null;
  const pilot = pilotDeviceAccessEnabled(import.meta.env["VITE_PILOT_DEVICE_ACCESS"]);
  if (!session)
    return (
      <Link to="/auth" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-accent px-4 text-sm font-bold text-accent-foreground">
        {t(pilot ? authUi.openStart : authUi.signIn)}
      </Link>
    );
  return (
    <>
      <OwnerModuleSwitch header />
      <ShopInboxBell />
      <Link to="/pharmacy" className="hidden min-h-11 items-center px-2 text-sm font-semibold underline sm:inline-flex">{t(authUi.myPharmacy)}</Link>
      <button
        type="button"
        onClick={async () => {
          // A phone-only test account has no password: signing out ends it for good, so say so plainly first.
          if (isDeviceAccount(session.user.email) && !window.confirm(t(authUi.signOutDeviceConfirm))) return;
          await qc.cancelQueries();
          qc.clear();
          // "local": only this phone. Pilot shops share one account across phones, so a global sign-out would log out every phone.
          rememberPilotShop(null); // signed out on purpose: do not reconnect this phone by itself
          stopReading();
          await supabase.auth.signOut({ scope: "local" });
          navigate({ to: "/", replace: true });
        }}
        aria-label={t(authUi.signOut)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-3 text-sm font-bold text-accent-foreground"
      >
        <LogOut aria-hidden className="h-4 w-4" />
        <span className="hidden sm:inline">{t(authUi.signOut)}</span>
      </button>
    </>
  );
}
