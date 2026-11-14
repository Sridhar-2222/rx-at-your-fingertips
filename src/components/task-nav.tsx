import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, House } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { benefitUi } from "@/lib/benefit-navigation";
import { verticalPath } from "@/lib/verticals";
import { useVertical } from "@/lib/use-vertical";
import { homeUi } from "@/lib/role-home";

/** "← My pharmacy" link at the top of task screens, so nobody has to scroll to the footer. Hidden when signed out. */
export function BackHome() {
  const { t } = useLang();
  const router = useRouter();
  const app = useVertical();
  const home = app ? verticalPath(app) : "/pharmacy";
  const { session, ready } = useSession();
  if (!ready || !session) return null;
  return (
    <nav aria-label={t(benefitUi.back)} className="flex items-center gap-2">
      <button type="button" onClick={() => { if (router.history.canGoBack()) router.history.back(); else void router.navigate({ to: home }); }} className="inline-flex min-h-12 items-center gap-2 rounded-xl border bg-card px-3 font-semibold text-primary focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft aria-hidden className="h-5 w-5" />{t(benefitUi.back)}
      </button>
    <Link
      to={home}
      className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-primary underline-offset-4 hover:underline"
    >
      <House aria-hidden className="h-5 w-5" />
      {t(benefitUi.home)}
    </Link>
    </nav>
  );
}

/** A "you are not in a shop of this kind" message that also says what to do next. */
export function NotMember({ message, setupTo = "/pharmacy" }: { message: { en: string; te: string }; setupTo?: "/pharmacy" | "/welcome" }) {
  const { t } = useLang();
  return (
    <div role="status" className="space-y-3 rounded-xl border-2 border-accent bg-accent/15 p-4">
      <p>{t(message)}</p>
      <Link
        to={setupTo}
        className="inline-flex min-h-12 items-center rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground"
      >
        {t(homeUi.goSetup)}
      </Link>
    </div>
  );
}

