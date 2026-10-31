import { useEffect, useState } from "react";
import { canInstall, onInstallChange, promptInstall } from "@/lib/pwa";
import { useLang } from "@/lib/i18n";

const p = (en: string, te: string) => ({ en, te });
const txt = {
  ask: p("Add Rx Fingertip to your home screen", "Rx Fingertip ను మీ హోమ్ స్క్రీన్‌కు చేర్చండి"),
  add: p("Add", "చేర్చండి"),
  later: p("Not now", "ఇప్పుడు కాదు"),
};
const KEY = "rxf-install-dismissed";

/** Slim bar under the header, shown only when the phone can install the app. */
export function InstallBar() {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(KEY) === "1";
    } catch {
      // storage blocked: just show it
    }
    const update = () => setShow(!dismissed && canInstall());
    update();
    return onInstallChange(update);
  }, []);
  if (!show) return null;
  return (
    <div className="bg-accent text-accent-foreground">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2">
        <span aria-hidden>📲</span>
        <p className="min-w-0 flex-1 text-sm font-semibold">{t(txt.ask)}</p>
        <button type="button" onClick={() => void promptInstall()} className="min-h-11 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">
          {t(txt.add)}
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              sessionStorage.setItem(KEY, "1");
            } catch {
              // ignore
            }
            setShow(false);
          }}
          className="min-h-11 px-2 text-sm underline"
        >
          {t(txt.later)}
        </button>
      </div>
    </div>
  );
}
