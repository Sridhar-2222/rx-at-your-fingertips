import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { homeUi } from "@/lib/role-home";

/** "← My pharmacy" link at the top of task screens, so nobody has to scroll to the footer. Hidden when signed out. */
export function BackHome() {
  const { t } = useLang();
  const { session, ready } = useSession();
  if (!ready || !session) return null;
  return (
    <Link
      to="/pharmacy"
      className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-primary underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden className="h-4 w-4" />
      {t(homeUi.backHome)}
    </Link>
  );
}

/** A "you are not in a shop of this kind" message that also says what to do next. */
export function NotMember({ message }: { message: { en: string; te: string } }) {
  const { t } = useLang();
  return (
    <div role="status" className="space-y-3 rounded-xl border-2 border-accent bg-accent/15 p-4">
      <p>{t(message)}</p>
      <Link
        to="/pharmacy"
        className="inline-flex min-h-12 items-center rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground"
      >
        {t(homeUi.goSetup)}
      </Link>
    </div>
  );
}
