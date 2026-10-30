import { useLang } from "@/lib/i18n";
import { psUi } from "@/lib/patient-shops";

/** Loading failed: bilingual message plus a retry button. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLang();
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2">
      <p className="text-destructive">{t(psUi.loadFailed)}</p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-lg border-2 px-4 font-semibold"
      >
        {t(psUi.retry)}
      </button>
    </div>
  );
}
