import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Building2, LogIn, Pill, Stethoscope, Truck, User } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { roles, ui, type RoleId } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { invitedRole, parseInvitation } from "@/lib/pilot-sharing";
import { authUi } from "@/lib/auth-content";
import { savedVertical } from "@/lib/verticals";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => parseInvitation(search),
  head: () => ({
    meta: [
      { title: "Rx Fingertip — medicines for chemists, distributors & patients" },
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

/** Pilot home shows only these roles; other role pages stay reachable by URL. */
const HOME_ROLES: RoleId[] = ["chemist", "distributor"];

const tile =
  "flex h-full min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-primary/30 bg-background p-3 text-center shadow-sm transition hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Opening page (owner, 8 Nov 2026): buttons only. Signed-in people go straight to their own button home. */
function Index() {
  const { t } = useLang();
  const navigate = useNavigate();
  const invitation = Route.useSearch();
  useEffect(() => {
    let live = true;
    // A phone kept in one separate app (e.g. /chemist) opens that app, not the all-in-one page.
    const app = savedVertical();
    if (app && !invitation.role) {
      void navigate({ to: `/${app}`, replace: true });
      return;
    }
    void supabase.auth.getSession().then(({ data }) => {
      if (live && data.session && !invitation.role)
        void navigate({ to: "/simple", replace: true });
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
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-2xl font-bold text-primary">{t(ui.tagline)}</h1>
        <nav aria-label={t(ui.chooseRole)}>
          <ul className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-3">
            {HOME_ROLES.map((id) => {
              const Icon = roleIcons[id];
              return (
                <li key={id} className="min-w-0">
                  {id === "chemist" || id === "distributor" ? (
                    <Link to="/simple" className={tile}>
                      <RoleTile Icon={Icon} name={t(roles[id].name)} />
                    </Link>
                  ) : (
                    <Link to="/roles/$role" params={{ role: id }} className={tile}>
                      <RoleTile Icon={Icon} name={t(roles[id].name)} />
                    </Link>
                  )}
                </li>
              );
            })}
            <li className="min-w-0">
              <Link
                to="/auth"
                className={`${tile} border-primary bg-primary text-primary-foreground hover:bg-primary/90`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-foreground/15 sm:h-12 sm:w-12">
                  <LogIn aria-hidden className="h-6 w-6" />
                </span>
                <span className="block font-bold leading-tight">{t(authUi.signIn)}</span>
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </SiteShell>
  );
}

function RoleTile({ Icon, name }: { Icon: typeof Pill; name: string }) {
  return (
    <>
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary sm:h-12 sm:w-12">
        <Icon aria-hidden className="h-6 w-6" />
      </span>
      <span className="block break-words font-bold leading-tight text-primary">{name}</span>
    </>
  );
}
