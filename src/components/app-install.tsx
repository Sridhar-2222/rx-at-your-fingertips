import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { canInstall, onInstallChange, promptInstall } from "@/lib/pwa";
import { savedVertical, verticalManifest } from "@/lib/verticals";
import { bizUi } from "@/lib/biz-app";

/** While this page is open, "Add to Home screen" installs THIS app (its own manifest); leaving restores the phone's app. */
export function useAppManifest(href: string) {
  useEffect(() => {
    const set = (h: string) => {
      const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (link && link.getAttribute("href") !== h) link.setAttribute("href", h);
    };
    set(href);
    return () => set(verticalManifest(savedVertical()));
  }, [href]);
}

/** "Add to home screen": the phone's install prompt when offered, else the Chrome menu steps. Hidden once installed. */
export function AddToHome() {
  const { t } = useLang();
  const [can, setCan] = useState(false);
  const [how, setHow] = useState(false);
  useEffect(() => { const u = () => setCan(canInstall()); u(); return onInstallChange(u); }, []);
  const standalone = typeof window !== "undefined" && (() => { try { return window.matchMedia("(display-mode: standalone)").matches; } catch { return false; } })();
  if (standalone) return null;
  return (
    <div className="space-y-2">
      <button type="button" onClick={() => { if (can) void promptInstall(); else setHow(true); }}
        className="min-h-12 w-full rounded-xl border-2 border-primary px-4 font-bold text-primary">{t(bizUi.addToHome)}</button>
      {how && <p className="rounded-lg bg-secondary p-3 text-sm">{t(bizUi.addHow)}</p>}
    </div>
  );
}
