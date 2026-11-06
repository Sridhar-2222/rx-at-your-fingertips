import { Link } from "@tanstack/react-router";
import { ArrowLeft, Briefcase, ChevronRight } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { bizUi } from "@/lib/biz";

const back = "inline-flex min-h-12 items-center gap-2 rounded-lg border-2 border-border px-3 font-semibold text-primary hover:border-primary";

export function BackToHome() {
  const { t } = useLang();
  return <Link to="/pharmacy" className={back}><ArrowLeft aria-hidden className="h-5 w-5" />{t(bizUi.backHome)}</Link>;
}

export function BackToBiz() {
  const { t } = useLang();
  return <Link to="/biz" className={back}><ArrowLeft aria-hidden className="h-5 w-5" />{t(bizUi.backBiz)}</Link>;
}

/** The one big "Business" main-function button on the chemist front page. */
export function BusinessButton() {
  const { t } = useLang();
  return (
    <Link to="/biz" className="flex min-h-20 items-center gap-3 rounded-2xl border-2 border-primary/30 bg-background p-3 shadow-sm hover:border-primary hover:bg-primary/5">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Briefcase aria-hidden className="h-7 w-7" /></span>
      <span className="min-w-0 flex-1"><span className="block text-lg font-bold text-primary">{t(bizUi.business)}</span><span className="block text-sm text-muted-foreground">{t(bizUi.businessHint)}</span></span>
      <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-primary" />
    </Link>
  );
}
