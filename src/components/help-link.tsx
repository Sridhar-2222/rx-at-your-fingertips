import { Link } from "@tanstack/react-router";
import { CircleHelp } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { reachUi } from "@/lib/reach-home";

/** The one place for explanations: every screen with buttons links here. */
export function HelpLink() {
  const { t } = useLang();
  return (
    <>
      <Link
        to="/help"
        aria-label={t(reachUi.help)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-primary/40 px-3 font-bold text-primary hover:border-primary"
      >
        <CircleHelp aria-hidden className="h-5 w-5" />
        {t(reachUi.help)}
      </Link>
      <Link
        to="/privacy"
        className="inline-flex min-h-11 items-center rounded-full border-2 border-primary/40 px-3 font-bold text-primary hover:border-primary"
      >
        Privacy
      </Link>
    </>
  );
}
