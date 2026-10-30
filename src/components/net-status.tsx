import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { netUi, SLOW_MS } from "@/lib/net-content";

/** True while the browser reports a network connection. Starts true so server render matches. */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return online;
}

/** Bar pinned to the bottom of every page while offline, and a short "back online" note after. */
export function OfflineBanner() {
  const { t } = useLang();
  const online = useOnline();
  const [wasOffline, setWasOffline] = useState(false);
  const [showBack, setShowBack] = useState(false);
  useEffect(() => {
    if (!online) {
      setWasOffline(true);
      setShowBack(false);
      return;
    }
    if (!wasOffline) return;
    setShowBack(true);
    const id = window.setTimeout(() => setShowBack(false), 3000);
    return () => window.clearTimeout(id);
  }, [online, wasOffline]);

  if (!online)
    return (
      <div
        role="status"
        className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground"
      >
        <WifiOff aria-hidden className="h-4 w-4 shrink-0" />
        <span>{t(netUi.offline)}</span>
      </div>
    );
  if (showBack)
    return (
      <div
        role="status"
        className="fixed inset-x-0 bottom-0 z-40 bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        {t(netUi.backOnline)}
      </div>
    );
  return null;
}

/** Loading message that adds a "network looks slow" note after a few seconds. */
export function Loading({ className = "" }: { className?: string }) {
  const { t } = useLang();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div role="status" aria-live="polite" className={`flex items-center gap-3 ${className}`}>
      <span
        aria-hidden
        className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-primary border-t-transparent"
      />
      <span>{t(slow ? netUi.slow : netUi.loading)}</span>
    </div>
  );
}

/** Loading failed: bilingual message (or a page-specific one) plus a big retry button. */
export function LoadFailed({
  onRetry,
  message,
  className = "",
}: {
  onRetry: () => void;
  message?: { en: string; te: string };
  className?: string;
}) {
  const { t } = useLang();
  return (
    <div role="alert" className={`flex flex-wrap items-center gap-3 ${className}`}>
      <p className="font-semibold text-destructive">{t(message ?? netUi.loadFailed)}</p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-lg border-2 border-primary px-4 font-semibold text-primary"
      >
        {t(netUi.retry)}
      </button>
    </div>
  );
}
