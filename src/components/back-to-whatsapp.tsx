// "← Back to WhatsApp" on every page reached from a bot link (/go/<code> sets the mark for this tab only).
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { backToWhatsApp, FROM_WA_KEY, goText } from "@/lib/wa-go";

export function BackToWhatsApp() {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => { try { setShow(sessionStorage.getItem(FROM_WA_KEY) === "1"); } catch { setShow(false); } }, []);
  if (!show) return null;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-2">
      <a href={backToWhatsApp()} className="inline-flex min-h-11 items-center rounded-full border-2 border-primary px-4 text-base font-bold text-primary">
        {t(goText.back)}
      </a>
    </div>
  );
}
