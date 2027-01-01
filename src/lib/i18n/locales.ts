// Languages of the app. Telugu and English are written next to each other in the code as {en, te} pairs.
// Tamil and Kannada live in catalogs keyed by the English text (./ta.ts, ./kn.ts), loaded only when chosen.
// A text with no catalog entry shows in English. List what is missing: bun scripts/i18n/extract.ts --missing ta
export type Locale = "te" | "ta" | "kn" | "en";
export type Catalog = Readonly<Record<string, string>>;

/** Shown in the selector; a language is always named in its own script, never translated. */
export const LOCALES: readonly { code: Locale; name: string }[] = [
  { code: "te", name: "తెలుగు" },
  { code: "ta", name: "தமிழ்" },
  { code: "kn", name: "ಕನ್ನಡ" },
  { code: "en", name: "English" },
];
export const DEFAULT_LOCALE: Locale = "te";

export const isLocale = (v: unknown): v is Locale => LOCALES.some((l) => l.code === v);
export const localeName = (l: Locale) => LOCALES.find((x) => x.code === l)?.name ?? "English";

export async function loadCatalog(l: "ta" | "kn"): Promise<Catalog> {
  return l === "ta" ? (await import("./ta")).default : (await import("./kn")).default;
}

export function translate(s: { en: string; te: string }, locale: Locale, catalog: Catalog | null): string {
  if (locale === "te") return s.te;
  if (locale === "en") return s.en;
  return catalog?.[s.en] ?? s.en;
}
