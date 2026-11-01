import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { WebSearch } from "@/components/web-search";
import { useLang } from "@/lib/i18n";
import { googleSearchUrl } from "@/lib/web-search";
import { directoryQuery, patientHomeUi } from "@/lib/patient-home";

export function PatientSearch() {
  const { t } = useLang();
  const [query, setQuery] = useState<string | null>(null);
  const url = googleSearchUrl(query ?? "", "medicine");
  return <section aria-labelledby="patient-search-title" className="space-y-3">
    <h2 id="patient-search-title" className="text-xl font-bold text-primary">{t(patientHomeUi.search)}</h2>
    <WebSearch patient onSearch={setQuery} />
    {query !== null && <div aria-live="polite" className="space-y-2 border-b pb-4">
      {url && <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center font-semibold text-primary underline">{t(patientHomeUi.medicine)} ↗</a>}
      <Link to="/directory" search={{ q: directoryQuery(query) }} className="flex min-h-12 items-center font-semibold text-primary underline">{t(patientHomeUi.hospital)} →</Link>
      <Link to="/directory" search={{ tab: "emergency", q: directoryQuery(query) }} className="flex min-h-12 items-center font-semibold text-destructive underline">{t(patientHomeUi.emergency)} →</Link>
      <p className="text-sm text-muted-foreground">{t(patientHomeUi.source)}</p>
    </div>}
  </section>;
}