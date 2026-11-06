// "Add to home screen" bar: "Not now" is remembered on this phone for 30 days, and the bar never shows
// inside the installed app.
export const INSTALL_KEY = "rxf-install-dismissed-at";
export const INSTALL_SNOOZE_MS = 30 * 86_400_000;

export function dismissedRecently(stored: string | null, now = Date.now()): boolean {
  const at = Number(stored);
  return Number.isFinite(at) && at > 0 && at <= now && now - at < INSTALL_SNOOZE_MS;
}
export function isStandalone(matchStandalone: boolean, navigatorStandalone: unknown): boolean {
  return matchStandalone || navigatorStandalone === true;
}
export function shouldShowInstall(o: { canInstall: boolean; standalone: boolean; stored: string | null; now?: number }): boolean {
  return o.canInstall && !o.standalone && !dismissedRecently(o.stored, o.now);
}
