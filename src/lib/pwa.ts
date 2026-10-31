// Installable-app (PWA) helpers. The service worker lives in public/sw.js.

/** Register the service worker only on the real published site: never in dev, never in the Lovable editor preview. */
export function shouldRegisterSw(hostname: string, isProd: boolean, inIframe: boolean): boolean {
  if (!isProd || inIframe) return false;
  if (hostname === "localhost" || hostname === "127.0.0.1") return false;
  if (hostname.startsWith("id-preview--") || hostname.includes("lovableproject.com")) return false;
  return true;
}

export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  let inIframe = true;
  try {
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }
  if (!shouldRegisterSw(window.location.hostname, import.meta.env.PROD, inIframe)) return;
  const register = () =>
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Installability is optional; the app works the same without it.
    });
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

// "Add to home screen": Chrome on Android fires beforeinstallprompt when the site can be installed.
// We keep the event and show our own button, so one tap opens the phone's install dialog.
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}
export function canInstall(): boolean {
  return deferred !== null;
}
export function onInstallChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export async function promptInstall(): Promise<boolean> {
  const ev = deferred;
  if (!ev) return false;
  await ev.prompt();
  const choice = await ev.userChoice.catch(() => ({ outcome: "dismissed" }));
  deferred = null;
  notify();
  return choice.outcome === "accepted";
}
