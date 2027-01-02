import moduleData from "./panchangam-astronomy.json";

export type SanataniModuleRecord = (typeof moduleData.records)[number];
export type SanataniModuleCategory = (typeof moduleData.categories)[number];
export type SanataniModuleId = "panchangam" | "astronomy";

export const PANCHANGAM_ASTRONOMY_DATA = moduleData;

export function recordsFor(moduleId: SanataniModuleId): SanataniModuleRecord[] {
  return moduleData.records.filter((record) => record.category_id === moduleId);
}

export function categoryFor(moduleId: SanataniModuleId): SanataniModuleCategory {
  const category = moduleData.categories.find((item) => item.id === moduleId);
  if (!category) throw new Error(`Unknown Sanatani module: ${moduleId}`);
  return category;
}

export function moduleHasOnlyDeclaredSources(record: SanataniModuleRecord): boolean {
  const sourceIds = new Set(moduleData.sources.map((source) => source.id));
  return record.source_ids.every((sourceId) => sourceIds.has(sourceId));
}

export type PanchangCalculationInput = {
  dateTime: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  ayanamsa?: "lahiri";
};

/**
 * Validation boundary for the real ephemeris adapter.
 * This does not estimate or hardcode a Panchanga result. A calculation adapter
 * must be connected to a licensed ephemeris before this function is used to
 * display results to devotees.
 */
export function validateCalculationInput(input: PanchangCalculationInput): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(input.latitude) || input.latitude < -90 || input.latitude > 90)
    errors.push("latitude must be between -90 and 90");
  if (!Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180)
    errors.push("longitude must be between -180 and 180");
  if (!input.timeZone.trim()) errors.push("timeZone is required");
  if (Number.isNaN(Date.parse(input.dateTime))) errors.push("dateTime must be an ISO date-time");
  if (input.ayanamsa && input.ayanamsa !== "lahiri") errors.push("only Lahiri is supported in this seed");
  return errors;
}
