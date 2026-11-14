import { privateTask } from "@/lib/benefit-navigation";
import { createFileRoute, Link, Outlet, redirect, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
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
  // Waits for the phone's saved sign-in to load before deciding. Only a missing or rejected sign-in goes to /auth;
  // a network problem keeps the saved sign-in and shows "Try again" (so the pilot never makes a new empty account).
  beforeLoad: async ({ location }) => {
    const d = await checkSavedSignIn();
    if (d === "allow") return;
    if (d === "offline") throw new SignInCheckOffline();
    const task = privateTask(location.pathname, (location.search as Record<string, unknown>)["task"]);
    throw redirect({ to: "/auth", search: { next: location.pathname, ...(task ? { task } : {}) } });
  },
  errorComponent: GateError,
  component: () => <Outlet />,
});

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
