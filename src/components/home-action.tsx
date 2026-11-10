import { useState, type ReactNode } from "react";
import { ChevronDown, Mic, Search, type LucideIcon } from "lucide-react";
import { useLang } from "@/lib/i18n";
import type { BenefitText } from "@/lib/benefit-navigation";

/** Open only the tool the person picked. Keep its draft mounted after the first open. */
export function HomeAction({ title, icon = "search", children }: { title: BenefitText; icon?: "search" | "voice"; children: ReactNode }) {
  const { t } = useLang();
  const [visited, setVisited] = useState(false);
  const Icon: LucideIcon = icon === "voice" ? Mic : Search;
  return (
    <details className="group rounded-2xl border bg-card shadow-sm" onToggle={(e) => { if (e.currentTarget.open) setVisited(true); }}>
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-4 py-3 text-lg font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <Icon aria-hidden className="h-6 w-6 shrink-0" />
        <span className="min-w-0 flex-1">{t(title)}</span>
        <ChevronDown aria-hidden className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      {visited && <div className="border-t p-3 sm:p-4">{children}</div>}
    </details>
  );
}
