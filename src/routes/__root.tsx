import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps, Navigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { LangProvider, useLang } from "../lib/i18n";
import { netUi } from "../lib/net-content";
import { OfflineBanner } from "../components/net-status";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { registerServiceWorker } from "../lib/pwa";
import { VoiceAssistant } from "../components/voice-assistant";
import { VAULT_MANIFEST_HREF, vaultHostNow, wearVaultTheme } from "@/lib/vault-app";
import { BOT_ONLY, pageStays, testerMayOpen } from "@/lib/bot-only";
import { useTester } from "@/hooks/use-tester";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { BotOnlyLanding } from "../components/bot-only-landing";
import { ChangeNotes } from "../components/change-notes";

function NotFoundComponent() {
  const { t } = useLang();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t(netUi.notFoundTitle)}</h2>
        <p className="mt-2 text-muted-foreground">{t(netUi.notFoundBody)}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t(netUi.goHome)}
          </Link>
        </div>
      </div>
    </div>
  );
}

// Shown outside the language provider, so both languages are printed together (Telugu first).
function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {netUi.errorTitle.te}
          <span className="mt-1 block text-base font-normal">{netUi.errorTitle.en}</span>
        </h1>
        <p className="mt-3 text-muted-foreground">{netUi.errorBody.te}</p>
        <p className="mt-1 text-sm text-muted-foreground">{netUi.errorBody.en}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {netUi.retry.te} / {netUi.retry.en}
          </button>
          <a
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-input bg-background px-5 font-semibold text-foreground"
          >
            {netUi.goHome.te} / {netUi.goHome.en}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#e6f4f1" }, // light top bar (owner, 29 Nov 2026: no dark colours)
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Rx Fingertip" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { title: "Rx Fingertip" },
      { name: "description", content: "Rx Fingertip — medicines, stock and care at your fingertips." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Noto+Sans+Telugu:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Sans+Kannada:wght@400;600;700&display=swap" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="te">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <RootContent />
    </QueryClientProvider>
  );
}

// Query hooks (including the tester check) must run below the provider, not in its parent.
function RootContent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  // Bot-only mode (lib/bot-only.ts): every page but the kept few shows the "Chat on WhatsApp" screen; the voice
  // helper (a page feature) is not shown.
  // Tester switch (issue #682 Stage 0.1): approved TEST accounts may open a fixed list of hidden screens again.
  const { isTester, checking: testerChecking } = useTester(testerMayOpen(pathname), queryClient);
  const botScreen = BOT_ONLY && !pageStays(pathname, isTester);
  useEffect(() => {
    registerServiceWorker();
    // Remember each account used on this phone, so switching needs no password (lib/saved-accounts.ts).
    void import("@/lib/saved-accounts").then((m) => m.startRememberingAccounts());
    // Standalone Bharose AI Store (lib/vault-app.ts): Bharose design everywhere and the Vault's home-screen icon.
    if (vaultHostNow()) {
      wearVaultTheme();
      document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.setAttribute("href", VAULT_MANIFEST_HREF);
      document.title = "Bharose Store";
    }
  }, []);

  // Required: nested routes render here. Removing <Outlet /> breaks all child routes.
  return (
      <LangProvider>
        <OfflineBanner />
        {/* Owner, 12 Dec 2026: "open the front page straight into screen 01" — the front page and every hidden page open the
            owner's work screens (/work) instead of the old cards screen. BotOnlyLanding stays in the code for rollback. */}
        {botScreen ? (testerChecking ? null : <Navigate to="/work" replace />) : <Outlet />}
        {!BOT_ONLY && <VoiceAssistant />}
        {/* Edit button for change notes, only on phones opened once with ?edit=on (owner, 21 Dec 2026). */}
        <ChangeNotes />
      </LangProvider>
  );
}
