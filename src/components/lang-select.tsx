// Language selector: Telugu, Tamil, Kannada, English. The choice is kept on the phone (lib/i18n.tsx).
import { ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLang } from "@/lib/i18n";
import { LOCALES, isLocale, localeName } from "@/lib/i18n/locales";

const label = { en: "Change language", te: "భాష మార్చండి" };

export function LangSelect({ className }: { className?: string }) {
  const { locale, setLocale, t } = useLang();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={t(label)} data-testid="lang-select" className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap ${className ?? ""}`}>
          <span lang={locale}>{localeName(locale)}</span>
          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuRadioGroup value={locale} onValueChange={(v) => { if (isLocale(v)) setLocale(v); }}>
          {LOCALES.map((l) => (
            <DropdownMenuRadioItem key={l.code} value={l.code} lang={l.code} className="min-h-12 text-base font-semibold">
              {l.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
