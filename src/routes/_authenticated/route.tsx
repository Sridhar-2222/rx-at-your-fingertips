import { createFileRoute, Link, Outlet, useLocation, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { GuestBrowse } from "@/components/guest-browse";
import { PinGate } from "@/components/pin-gate";
import { browsingAccess, guestInformationalPath, mayMountPrivateScreen } from "@/lib/guest-browsing";
import { SiteShell } from "@/components/site-shell";
import { checkSavedSignIn } from "@/lib/session-check";
import { authUi } from "@/lib/auth-content";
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
  return guestInformationalPath(pathname) ? <Outlet /> : <GuestBrowse />;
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
