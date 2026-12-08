// Business Executive feature flag (job card §13: unfinished work stays behind flags). OFF unless VITE_BIZ_EXEC=on.
export function bizExecOn(env: Record<string, unknown> | undefined): boolean {
  return env?.["VITE_BIZ_EXEC"] === "on";
}

/** Businesses whose talk page shows the live call button (comma list of business words; empty = none). */
export function liveWords(raw: unknown): Set<string> {
  if (typeof raw !== "string") return new Set();
  return new Set(raw.split(",").map((w) => w.trim().toLowerCase()).filter((w) => /^[a-z0-9]{3,20}$/.test(w)));
}
