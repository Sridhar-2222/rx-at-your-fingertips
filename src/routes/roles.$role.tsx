import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { VideoPlayerBox } from "@/components/video-player-box";
import { ArrowLeft, LogIn } from "lucide-react";
import { ReachGrid } from "@/components/reach-grid";
import { authUi } from "@/lib/auth-content";
import { SiteShell } from "@/components/site-shell";
import { ROLE_IDS, roleBenefit, roles, ui, isRoleId } from "@/lib/content";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/roles/$role")({
  loader: ({ params }) => {
    if (!isRoleId(params.role)) throw notFound();
    return { role: params.role };
  },
  head: ({ loaderData }) => {
    if (!loaderData)
      return {
        meta: [{ title: "Unavailable — Rx Fingertip" }, { name: "robots", content: "noindex" }],
      };
    const r = roles[loaderData.role];
    const title = `Rx Fingertip — ${roleBenefit[loaderData.role].en}`;
    return {
      meta: [
        { title },
        { name: "description", content: r.summary.en },
        { property: "og:title", content: title },
        { property: "og:description", content: r.summary.en },
      ],
    };
  },
  component: RolePage,
});

/** Role page (owner, 8 Nov 2026): the same big buttons as that role's home, no feature list. */
function RolePage() {
  const { role } = Route.useLoaderData();
  const { t } = useLang();
  const r = roles[role];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <Link to="/" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {t(ui.backHome)}
        </Link>
        <h1 className="text-3xl font-bold text-primary">{t(roleBenefit[role])}</h1>
        {/* Owner, 22 Nov 2026: every one of the 5 roles can be tried without sign-in (sample data, nothing saved). */}
        <Link
          to="/demo/$role"
          params={{ role }}
          className="flex min-h-14 items-center justify-center rounded-xl border-2 border-accent bg-accent/15 px-4 text-center text-lg font-bold"
        >
          {t({ en: "Try it now — no sign-in (sample data)", te: "ఇప్పుడే చూడండి — లాగిన్ అవసరం లేదు (నమూనా డేటా)" })} →
        </Link>
        <ReachGrid kind={role === "doctor" ? "clinic" : role} />
        <VideoPlayerBox />
        <Link
          to="/auth"
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground"
        >
          <LogIn className="h-5 w-5" aria-hidden /> {t(authUi.signIn)}
        </Link>
        <div className="flex flex-wrap gap-2">
          {ROLE_IDS.filter((id) => id !== role).map((id) => (
            <Link
              key={id}
              to="/roles/$role"
              params={{ role: id }}
              className="inline-flex min-h-11 items-center rounded-full border-2 border-primary px-4 font-semibold text-primary"
            >
              {t(roleBenefit[id])}
            </Link>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
