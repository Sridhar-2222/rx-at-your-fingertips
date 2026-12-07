// Business Executive feature flag (job card §13: unfinished work stays behind flags). OFF unless VITE_BIZ_EXEC=on.
export function bizExecOn(env: Record<string, unknown> | undefined): boolean {
  return env?.["VITE_BIZ_EXEC"] === "on";
}
