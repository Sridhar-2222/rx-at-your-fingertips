import { categoryFor, PANCHANGAM_ASTRONOMY_DATA, recordsFor, type SanataniModuleId } from "@/lib/sanatani-panchangam-astronomy";
import { Card } from "./space-ui";

export function PanchangamAstronomyView({ moduleId }: { moduleId: SanataniModuleId }) {
  const category = categoryFor(moduleId);
  const records = recordsFor(moduleId);
  const sourceTitle = (sourceId: string) => PANCHANGAM_ASTRONOMY_DATA.sources.find((source) => source.id === sourceId)?.title ?? sourceId;

  return (
    <div className="space-y-3" data-testid={`topic-${moduleId}`}>
      <Card>
        <h2 className="text-xl font-bold">{category.title_te}</h2>
        <p className="text-sm font-semibold">{category.title_en}</p>
        <p className="mt-2 text-sm opacity-80">ఇది ప్రారంభ డేటా. ఖచ్చితమైన పంచాంగ లెక్కలు ఎఫెమెరిస్ ద్వారా లెక్కించాలి; స్థిరంగా పెట్టిన ఫలితాలు చూపించము.</p>
        <p className="mt-1 text-sm opacity-80">Seed data only. Calculated results will be shown only after the licensed ephemeris adapter and sample comparison pass.</p>
      </Card>
      {records.map((record) => (
        <Card key={record.id}>
          <h3 className="text-lg font-bold">{record.title_te}</h3>
          <p className="text-sm font-semibold">{record.title_en}</p>
          <p className="mt-2 text-sm">{record.explanation_te}</p>
          <p className="mt-2 text-sm opacity-80">{record.explanation_en}</p>
          <p className="mt-2 text-xs opacity-70">{record.regional_variation}</p>
          <p className="mt-2 text-xs font-semibold">స్థితి: {record.verification_status === "verified" ? "మూలం తనిఖీ చేయబడింది" : "ధృవీకరణ అవసరం"}</p>
          <p className="text-xs opacity-70">Sources: {record.source_ids.map(sourceTitle).join("; ")}</p>
        </Card>
      ))}
    </div>
  );
}
