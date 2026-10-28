import { statusLabel, type StockStatus } from "@/lib/stock-content";
import { useLang } from "@/lib/i18n";

export function StatusPill({ status }: { status: StockStatus }) {
  const { t } = useLang();
  const tone =
    status === "planned"
      ? "bg-accent text-accent-foreground"
      : status === "running_elsewhere"
        ? "bg-secondary text-secondary-foreground"
        : "bg-destructive/15 text-destructive";
  return <span className={`inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`}>{t(statusLabel[status])}</span>;
}
