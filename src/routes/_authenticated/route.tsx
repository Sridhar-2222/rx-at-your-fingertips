import { createFileRoute, Link, Outlet, useLocation, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { GuestBrowse } from "@/components/guest-browse";
import { PinGate } from "@/components/pin-gate";
import { browsingAccess, guestInformationalPath, mayMountPrivateScreen } from "@/lib/guest-browsing";
import { SiteShell } from "@/components/site-shell";
import { checkSavedSignIn } from "@/lib/session-check";
import { authUi, safeNext } from "@/lib/auth-content";
import { vaultHostNow } from "@/lib/vault-app";
import { useLang } from "@/lib/i18n";

class SignInCheckOffline extends Error {
  constructor() {
    super("signin_check_offline");
  }
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  // Keep the saved-session/offline checks. Guests get an isolated browsing view, never private child components.
  beforeLoad: async () => {
    const d = await checkSavedSignIn();
    if (d === "offline") throw new SignInCheckOffline();
    return { browsingAccess: browsingAccess(d) };
  },
  errorComponent: GateError,
  component: BrowsingBoundary,
});

function BrowsingBoundary() {
  const context = Route.useRouteContext();
  const { pathname } = useLocation();
  if (mayMountPrivateScreen(context.browsingAccess)) return <PinGate><Outlet /></PinGate>;
  if (guestInformationalPath(pathname)) return <Outlet />;
  // Bharose AI Store (owner, 29 Nov 2026: the signed-out "demo" form saved nothing and looked broken): on the Vault's
  // own address and on every /vault page, signed-out people go straight to sign-in and come back to the same page.
  if (vaultHostNow() || pathname === "/vault" || pathname.startsWith("/vault/")) return <VaultSignIn next={safeNext(pathname)} />;
  return <GuestBrowse />;
}

const vaultSignInUi = {
  title: { en: "Sign in to open your Bharose Store", te: "మీ భరోసే స్టోర్ తెరవడానికి లాగిన్ అవ్వండి" },
  note: { en: "Your papers, photos and saved things are private. Sign in once on this phone.", te: "మీ పత్రాలు, ఫోటోలు, దాచినవి మీకు మాత్రమే. ఈ ఫోన్‌లో ఒక్కసారి లాగిన్ అవ్వండి." },
};
/** Signed-out on the Vault: one clear button to sign in (and come back here), instead of a demo form that saves nothing. */
function VaultSignIn({ next }: { next: ReturnType<typeof safeNext> }) {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-md space-y-4 px-4 py-10 text-center">
        <h1 className="font-display text-3xl font-semibold">{t(vaultSignInUi.title)}</h1>
        <p className="text-muted-foreground">{t(vaultSignInUi.note)}</p>
        <Link to="/auth" search={next ? { next } : {}} className="flex min-h-14 items-center justify-center rounded-full bg-primary px-6 text-lg font-bold text-primary-foreground">{t(authUi.signIn)}</Link>
        <Link to="/vault" className="block min-h-11 py-2 font-semibold text-primary">← {t({ en: "Bharose Store", te: "భరోసే స్టోర్" })}</Link>
      </div>
    </SiteShell>
  );
}

function GateError({ error }: ErrorComponentProps) {
  const { t } = useLang();
  const router = useRouter();
  const offline = error instanceof SignInCheckOffline || (error as Error | undefined)?.message === "signin_check_offline";
  return (
    <SiteShell>
      <div role="alert" className="mx-auto max-w-md space-y-4 px-4 py-8">
        <p className="rounded-xl border-2 border-accent bg-accent/15 p-4 text-lg font-semibold">
          {offline ? t(authUi.offlineKeep) : t(authUi.pilotAccessFailed)}
        </p>
        <Link to="/" className="flex min-h-12 items-center justify-center rounded-xl border-2 border-primary font-bold text-primary">{t(authUi.backHome)}</Link>
        <button type="button" onClick={() => void router.invalidate()}
          className="min-h-14 w-full rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">
          {t(authUi.tryAgain)}
        </button>
      </div>
    </SiteShell>
  );
}
