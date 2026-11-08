import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { WebSearch } from "@/components/web-search";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { googleSearchUrl } from "@/lib/web-search";
import { directoryQuery, patientHomeUi, patientSearchShortcuts } from "@/lib/patient-home";
import { justdialUrl, savedTown } from "@/lib/say-it";

export function PatientSearch() {
  const { t } = useLang();
  const [query, setQuery] = useState<string | null>(null);
  const url = googleSearchUrl(query ?? "", "medicine");
  return <section aria-labelledby="patient-search-title" className="space-y-3">
    <h2 id="patient-search-title" className="text-xl font-bold text-primary">{t(patientHomeUi.search)}</h2>
    <WebSearch patient onSearch={setQuery} />
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Button asChild variant="outline" className="h-auto min-h-12 min-w-0 whitespace-normal px-2 py-2 text-sm">
          <a href={patientSearchShortcuts.google} target="_blank" rel="noopener noreferrer"><span>{t(patientHomeUi.googleShortcut)}</span><ExternalLink className="size-4 shrink-0" aria-hidden /></a>
        </Button>
        <Button asChild variant="outline" className="h-auto min-h-12 min-w-0 whitespace-normal px-2 py-2 text-sm">
          <a href={patientSearchShortcuts.justdial} target="_blank" rel="noopener noreferrer"><span>{t(patientHomeUi.justdialShortcut)}</span><ExternalLink className="size-4 shrink-0" aria-hidden /></a>
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t(patientHomeUi.externalSearchNote)}</p>
    </div>
    {query !== null && <div aria-live="polite" className="space-y-2 border-b pb-4">
      {url && <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center font-semibold text-primary underline">{t(patientHomeUi.medicine)} ↗</a>}
      <a href={justdialUrl(query, savedTown())} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center font-semibold text-primary underline">Justdial · {savedTown()} ↗</a>
      <Link to="/directory" search={{ q: directoryQuery(query) }} className="flex min-h-12 items-center font-semibold text-primary underline">{t(patientHomeUi.hospital)} →</Link>
      <Link to="/directory" search={{ tab: "emergency", q: directoryQuery(query) }} className="flex min-h-12 items-center font-semibold text-destructive underline">{t(patientHomeUi.emergency)} →</Link>
      <p className="text-sm text-muted-foreground">{t(patientHomeUi.source)}</p>
    </div>}
  </section>;
}
