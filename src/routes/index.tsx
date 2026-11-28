import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Building2, Pill, Stethoscope, Truck, User } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import type { RoleId } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { invitedRole, parseInvitation } from "@/lib/pilot-sharing";
import { authUi } from "@/lib/auth-content";
import { FIVE_APPS, homeFor, homeUi } from "@/lib/five-apps";
import { vaultHostNow } from "@/lib/vault-app";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => parseInvitation(search),
  head: () => ({
    meta: [
      { title: "Rx Fingertip — five apps" },
      {
        name: "description",
        content:
          "Rx Fingertip: a mobile-first app for Indian chemists, distributors, patients, hospitals and doctors. Telugu and English.",
      },
      { property: "og:title", content: "Rx Fingertip" },
      {
        property: "og:description",
        content: "Medicines, stock and care — at your fingertips. Early preview.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

export const roleIcons: Record<RoleId, typeof Pill> = {
  chemist: Pill,
  distributor: Truck,
  patient: User,
  hospital: Building2,
  doctor: Stethoscope,
};

const tile =
  "flex h-full min-h-36 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-primary/20 p-3 text-center shadow-sm transition active:scale-[0.98] hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * One home (owner, 25 Nov 2026; docs/PLAN-5-APPS.md step 1): exactly five big tiles + Sign in, nothing else.
 * Signed-in people go straight to their own app (homeFor). The voice mic stays (SiteShell).
 */
function Index() {
  const { t } = useLang();
  const navigate = useNavigate();
  const invitation = Route.useSearch();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    if (vaultHostNow()) { void navigate({ to: "/vault", replace: true }); return; }
    if (invitation.role) return;
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!live) return;
      if (!data.session) return setSignedIn(false);
      setSignedIn(true);
      const { data: rows, error } = await supabase
        .from("business_members")
        .select("businesses(kind)");
      if (!live) return;
      // Offline or a failed read: stay on the five tiles rather than guess the wrong app.
      if (error) return;
      const kinds = (rows ?? []).map(
        (r) => (r as { businesses?: { kind?: string | null } | null }).businesses?.kind,
      );
      void navigate({ to: homeFor(kinds), replace: true });
    });
    return () => {
      live = false;
    };
  }, [navigate, invitation.role]);
  return (
    <SiteShell>
      {invitation.role && (
        <section className="border-b bg-secondary">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <p className="font-semibold">{t(invitedRole[invitation.role])}</p>
            <Link
              to="/auth"
              search={invitation}
              className="inline-flex min-h-12 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground"
            >
              {t(authUi.codeEnter)} →
            </Link>
          </div>
        </section>
      )}
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <nav aria-label={t(homeUi.apps)}>
          <ul className="grid grid-cols-2 gap-3">
            {FIVE_APPS.map((a, i) => (
              <li
                key={a.id}
                className={i === FIVE_APPS.length - 1 ? "col-span-2 min-w-0" : "min-w-0"}
              >
                <Link to={a.to} className={`${tile} ${a.tone}`}>
                  <span aria-hidden className="text-5xl leading-none">
                    {a.emoji}
                  </span>
                  <span className="block break-words text-lg font-bold leading-tight text-primary">
                    {t(a.name)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {signedIn === false && (
          <Link
            to="/auth"
            className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground shadow"
          >
            {t(homeUi.signIn)}
          </Link>
        )}
      </div>
    </SiteShell>
  );
}
