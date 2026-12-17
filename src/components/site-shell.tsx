import { PageAudio } from "@/components/page-audio";
import { BackToWhatsApp } from "@/components/back-to-whatsapp";
import { benefitUi } from "@/lib/benefit-navigation";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { businessUi } from "@/lib/business-identity";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isDeviceAccount, rememberPilotShop } from "@/lib/pilot-session";
import { useSession } from "@/hooks/use-session";
import { authUi, pilotDeviceAccessEnabled } from "@/lib/auth-content";
import type { ReactNode } from "react";
import { Car, Lock, LogOut, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { vaultHostNow, wearVaultTheme } from "@/lib/vault-app";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { accountLabel, accountsUi, clearCurrentSignInOnly, forgetAccount, savedAccounts, switchToAccount } from "@/lib/saved-accounts";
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
import { useHeaderChemist } from "@/hooks/use-header-chemist";
import { headerLines } from "@/lib/chemist-code";
import { saveVertical, verticalName, verticalPath, verticalUi } from "@/lib/verticals";

/** brand: shown instead of "Rx Fingertip" (e.g. Bharose AI Store on the vault pages). */
export type ShellBrand = { name: { en: string; te: string }; to: "/vault" | "/transport" | "/seva" | "/shop" | "/p" | "/temple/space" };
export function SiteShell({ children, brand: pageBrand }: { children: ReactNode; brand?: ShellBrand }) {
  const { t, toggle, lang } = useLang();
  // On Bharose AI Store's own address every page carries the Store's name (lib/vault-app.ts).
  const [vaultApp, setVaultApp] = useState(false);
  useEffect(() => setVaultApp(vaultHostNow()), []);
  const brand = pageBrand ?? (vaultApp ? VAULT_BRAND : undefined);
  const app = useVertical();
  const { pathname } = useLocation();
  const myChemist = useHeaderChemist();
  const chemistLines = !brand && myChemist ? headerLines(myChemist.business_name) : null;
  // The Vault's pages wear the owner's Bharose design (lib/vault-app.ts).
  useEffect(() => (pathname === "/vault" || pathname.startsWith("/vault/") ? wearVaultTheme() : undefined), [pathname]);
  const focusedPage = ["/chemist", "/photo-batch", "/purchase-invoice", "/sales-bill", "/shortages", "/stock-records", "/rx-reading", "/special-drugs", "/vault/saved"].includes(pathname);
  return (
    <div lang={lang} className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 text-foreground backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3 sm:gap-3">
          <Link to={brand?.to ?? (app ? verticalPath(app) : "/")} aria-label={chemistLines ? chemistLines.join(" ") : brand ? t(brand.name) : app ? t(verticalName[app]) : "Rx Fingertip"} className="@container flex min-h-11 min-w-0 flex-1 items-center gap-2 font-display text-base font-bold leading-tight sm:text-xl">
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">{brand ? (brand.to === "/transport" ? <Car className="h-5 w-5" /> : brand.to === "/seva" ? <span className="text-lg">🤝</span> : brand.to === "/shop" ? <span className="text-lg">🛍️</span> : brand.to === "/p" ? <span className="text-lg">💼</span> : brand.to === "/temple/space" ? <span className="text-lg">🙏</span> : <Lock className="h-5 w-5" />) : "Rx"}</span>
            {/* Wraps only between words, never inside one ("Fingert / ip", owner screenshot 29 Nov), up to two lines.
                When the bell/account/language buttons leave too little room (big phone text), only the badge shows
                instead of a clipped or broken name. The badge already says Rx, so the default name is "Fingertip". */}
            {chemistLines ? (
              // A customer who added their chemist's code (lib/chemist-code.ts): shop name and platform tag, two equal lines.
              <span aria-hidden className="hidden min-w-0 @[7rem]:block max-[400px]:text-sm">
                <span className="block truncate">{chemistLines[0]}</span>
                <span className="block truncate">{chemistLines[1]}</span>
              </span>
            ) : (
            <span aria-hidden className="hidden min-w-0 [overflow-wrap:normal] @[7rem]:line-clamp-2 max-[400px]:text-sm">
              {brand ? t(brand.name) : app ? t(verticalName[app]) : "Fingertip"}
            </span>
            )}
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
      {/* Owner, 22 Nov 2026 ("too much visible"): the read-aloud line only on the front page; the mic stays everywhere. */}
      {!focusedPage && <>{pathname === "/" && <PageAudio />}<InstallBar /><ReadingPill /></>}
      {!pathname.startsWith("/go/") && <BackToWhatsApp />}
      {pathname === "/photo-batch" ? <div className="flex-1">{children}</div> : <main className="flex-1">{children}</main>}
      {!focusedPage && <>
      {/* Owner plan 8 Nov 2026: working pages show buttons only. Pending lists, observation notes and the
          share panel are owner tools, so only the platform owner sees them. */}
      <OwnerOnly>
        {/* Folded (owner, 22 Nov 2026): the owner sees each page as users do; notes open on tap. */}
        <details className="mx-auto max-w-3xl px-4 pb-4">
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-muted-foreground">{t({ en: "Owner notes for this page (only you see this)", te: "ఈ పేజీపై యజమాని నోట్స్ (మీకు మాత్రమే)" })}</summary>
          <PagePending />
          <OwnerObservations />
          <SignedInShare />
        </details>
      </OwnerOnly>
      <footer className="border-t border-border bg-secondary/60 text-muted-foreground">
        <div className="mx-auto max-w-5xl px-4 py-6">
          {app && (
            <button
              type="button"
              onClick={() => { saveVertical(null); window.location.assign("/apps"); }}
              className="mb-2 inline-flex min-h-11 items-center rounded-md px-3 font-semibold underline"
            >
              {t(verticalUi.switchApp)}
            </button>
          )}
          <OwnerOnly>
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
          </OwnerOnly>
          <nav className="flex gap-2 text-sm">
            <Link to="/privacy" className="inline-flex min-h-11 items-center px-3 underline">{t(ui.navPrivacy)}</Link>
            <Link to="/terms" className="inline-flex min-h-11 items-center px-3 underline">{t(ui.navTerms)}</Link>
          </nav>
          <p className="mt-1 px-3 text-xs opacity-80">{t(businessUi.footer)}</p>
        </div>
      </footer>
      </>}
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
  const app = useVertical();
  const { session, ready } = useSession();
  const navigate = useNavigate();
  const qc = useQueryClient();
  if (!ready) return null;
  const pilot = pilotDeviceAccessEnabled(import.meta.env["VITE_PILOT_DEVICE_ACCESS"]);
  if (!session)
    return (
      <Link to="/auth" search={app ? { next: verticalPath(app) } : {}} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-accent px-4 text-sm font-bold text-accent-foreground">
        {t(pilot ? authUi.openStart : authUi.signIn)}
      </Link>
    );
  return (
    <>
      <OwnerModuleSwitch header />
      <ShopInboxBell />
      <Link to={app ? verticalPath(app) : "/"} className="hidden min-h-11 items-center px-2 text-sm font-semibold underline sm:inline-flex">{t(benefitUi.home)}</Link>
      <AccountMenu session={session} />
    </>
  );
}

/**
 * Account menu (owner, 9 Nov 2026): switch between the accounts used on this phone with one tap (no password),
 * add another, or sign out. Sign out always asks first: a single tap on the old icon-only button signed people out
 * by mistake and they had to sign in again.
 */
function AccountMenu({ session }: { session: NonNullable<ReturnType<typeof useSession>["session"]> }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const others = savedAccounts().filter((a) => a.id !== session.user.id);
  const me = accountLabel({ name: String((session.user.user_metadata as Record<string, unknown> | undefined)?.["full_name"] ?? ""), email: session.user.email ?? "" });

  async function leaveThisAccount() {
    await qc.cancelQueries();
    qc.clear();
    rememberPilotShop(null);
    stopReading();
  }
  async function switchTo(id: string, email: string) {
    if (busy) return;
    setBusy(true); setNote(null);
    await leaveThisAccount();
    const r = await switchToAccount(id);
    setBusy(false);
    if (r === "ok") { navigate({ to: "/", replace: true }); return; }
    setNote(t(accountsUi.switchFailed));
    void email;
    clearCurrentSignInOnly();
    window.location.assign("/auth");
  }
  async function signOut() {
    const ask = isDeviceAccount(session.user.email) ? t(authUi.signOutDeviceConfirm) : t(accountsUi.confirmSignOut);
    if (!window.confirm(ask)) return;
    await leaveThisAccount();
    forgetAccount(session.user.id);
    // "local": only this phone. Pilot shops share one account across phones, so a global sign-out would log out every phone.
    await supabase.auth.signOut({ scope: "local" });
    navigate({ to: "/", replace: true });
  }
  async function addAccount() {
    // Keeps this account remembered AND valid: signOut would end its session on the server, so only this phone's
    // current sign-in is cleared, then the page reloads on the sign-in screen. The new account is added next to it.
    await leaveThisAccount();
    clearCurrentSignInOnly();
    window.location.assign("/auth");
  }

  return (
    <details className="relative">
      <summary aria-label={t(accountsUi.menu)} title={t(accountsUi.menu)}
        className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-full border-2 border-accent px-2 text-accent [&::-webkit-details-marker]:hidden">
        <UserRound aria-hidden className="h-5 w-5" />
      </summary>
      <div className="fixed inset-x-4 top-20 z-30 space-y-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72 rounded-xl border bg-background p-3 text-foreground shadow-lg">
        <p className="text-xs text-muted-foreground">{t(accountsUi.signedInAs)}</p>
        <p className="break-all font-bold">{me}</p>
        {/* Email under the name: two accounts can share a name (owner, 28 Nov 2026: two "SRIDHAR Renukunta"). */}
        {session.user.email && session.user.email !== me && <p className="break-all text-xs text-muted-foreground">{session.user.email}</p>}
        {others.map((a) => (
          <button key={a.id} type="button" disabled={busy} onClick={() => void switchTo(a.id, a.email)}
            className="flex min-h-12 w-full items-center gap-2 rounded-lg border-2 border-primary px-3 py-1 text-left font-semibold text-primary disabled:opacity-60">
            <UserRound aria-hidden className="h-4 w-4 shrink-0" /><span className="min-w-0 break-all">{t(accountsUi.switchTo)}: {accountLabel(a)}
              {a.email && a.email !== accountLabel(a) && <span className="block text-xs font-normal">{a.email}</span>}</span>
          </button>
        ))}
        {note && <p role="alert" className="text-sm font-semibold text-destructive">{note}</p>}
        <button type="button" disabled={busy} onClick={() => void addAccount()} className="min-h-11 w-full rounded-lg px-3 text-left text-sm font-semibold underline">
          {t(accountsUi.addAccount)}
        </button>
        <button type="button" disabled={busy} onClick={() => void signOut()}
          className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-destructive">
          <LogOut aria-hidden className="h-4 w-4" />{t(accountsUi.signOut)}
        </button>
      </div>
    </details>
  );
}


