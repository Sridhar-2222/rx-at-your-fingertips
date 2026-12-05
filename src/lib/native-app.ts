// Are these pages running inside one of our installed apps (Android Capacitor shell, later the iPhone shell)?
// Used only for small screen choices (for example: show email / password sign-in at once instead of sending the person
// out to WhatsApp). Never a permission check.
type CapacitorBridge = { isNativePlatform?: () => boolean; getPlatform?: () => string };

export function inNativeApp(): boolean {
  try {
    const cap = (globalThis as { Capacitor?: CapacitorBridge }).Capacitor;
    return !!cap?.isNativePlatform?.();
  } catch {
    return false;
  }
}
