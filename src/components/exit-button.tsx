// Exit button on every SiteShell page for people who came in from a bot link or use the installed app
// (rules in src/lib/exit-app.ts). Does not sign out.
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { exitLabel, exitTarget, exitText, exitWay, showsExit } from "@/lib/exit-app";
import { inNativeApp } from "@/lib/native-app";
import { FROM_WA_KEY } from "@/lib/wa-go";

export function ExitButton({ pathname }: { pathname: string }) {
  const { t } = useLang();
  const [from, setFrom] = useState<{ wa: boolean; native: boolean } | null>(null);
  useEffect(() => {
    let wa = false;
    try { wa = sessionStorage.getItem(FROM_WA_KEY) === "1"; } catch { wa = false; }
    setFrom({ wa, native: inNativeApp() });
  }, []);
  if (!from || !showsExit({ fromWhatsApp: from.wa, native: from.native, pathname })) return null;
  const leave = () => {
    const target = exitTarget(exitWay(from.wa));
    try { window.close(); } catch { /* a page the person opened cannot close itself */ }
    // Still here a moment later: the page could not close, so leave to where the person came from.
    window.setTimeout(() => { window.location.href = target; }, 200);
  };
  return (
    <div className="mx-auto flex w-full max-w-3xl justify-end px-4 pt-2">
      <button type="button" onClick={leave} aria-label={t(exitLabel)}
        className="inline-flex min-h-11 items-center rounded-full border-2 border-primary px-4 text-base font-bold text-primary">
        ✕ {t(exitText)}
      </button>
    </div>
  );
}
