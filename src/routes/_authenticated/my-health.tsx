import { HomeAction } from "@/components/home-action";
import { benefitUi } from "@/lib/benefit-navigation";
import { useAppManifest } from "@/components/app-install";
import { PATIENT_VAULT_TITLE, VAULT_DOORS_FOR_PATIENT } from "@/lib/patient-vault-home";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PasswordHint } from "@/components/password-hint";
import { VideoPlayerBox } from "@/components/video-player-box";
import { SayIt } from "@/components/say-it";
import { compUi } from "@/lib/companion";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { mUi } from "@/lib/modules";
import { PatientSearch } from "@/components/patient-search";
import { Loading, LoadFailed } from "@/components/net-status";
import { ReachGrid } from "@/components/reach-grid";
import type { RoleKey } from "@/lib/role-colors";
import { HelpLink } from "@/components/help-link";
import { HealthSpace } from "@/components/health-space";
import { useReachKinds } from "@/hooks/use-reach-kinds";
import { canOpenReach } from "@/lib/reach-access";

export const Route = createFileRoute("/_authenticated/my-health")({
  head: () => ({
    meta: [
      { title: "My health space — Rx Fingertip" },
      {
        name: "description",
        content:
          "Find medicines, hospitals and emergency services; upload and view your private prescriptions and reports.",
      },
      { property: "og:title", content: "My health space — Rx Fingertip" },
      {
        property: "og:description",
        content: "Patient search and private prescription/report uploads on Rx Fingertip.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HealthPage,
});

/** Patient home (owner plan 8 Nov 2026): eight buttons and search only; records, vital check and refills are
 * on /my-records. Business staff opening their personal vault here keep the full health space. */
function HealthPage() {
  const { t } = useLang();
  useAppManifest("/apps/patient-vault.webmanifest"); // Five apps, step 3: installs as "Patient Bharose Store"
  const kinds = useReachKinds();
  const patient = !!kinds.data && canOpenReach("patient", kinds.data.accountType, kinds.data.kinds);
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl font-bold text-primary">{t(patient ? PATIENT_VAULT_TITLE : mUi.myHealth)}</h1>
          <HelpLink />
        </div>
        {kinds.isLoading ? (
          <Loading />
        ) : kinds.error ? (
          <LoadFailed onRetry={() => kinds.refetch()} />
        ) : patient ? (
          <>
            <Link to="/companion" className="flex min-h-16 items-center justify-center rounded-2xl bg-primary px-4 text-xl font-bold text-primary-foreground">{t(compUi.open)}</Link>
            <HomeAction title={benefitUi.ask} icon="voice"><SayIt kind="patient" /></HomeAction>
            <ReachGrid kind="patient" role="patient" />
            {/* Five apps, step 5: the Bharose Store doors sit with the health tiles (one Bharose Store). */}
            <ul className="grid grid-cols-2 gap-3">
              {VAULT_DOORS_FOR_PATIENT.map((d) => (
                <li key={d.id}>
                  <Link to={d.to} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/20 bg-[#fff4e3] p-3 text-center font-bold text-primary">
                    <span aria-hidden className="text-3xl leading-none">{d.emoji}</span>
                    {t(d.label)}
                  </Link>
                </li>
              ))}
            </ul>
            <HomeAction title={benefitUi.findCare}><PatientSearch /></HomeAction>
            <VideoPlayerBox />
            <PasswordHint />
          </>
        ) : (
          <HealthSpace />
        )}
      </div>
    </SiteShell>
  );
}
