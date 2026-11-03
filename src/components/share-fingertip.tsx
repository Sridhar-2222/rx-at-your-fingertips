import { useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { buildShareLink, parseShareRole, SHARE_ROLES, shareMessage, sharingRoles, sharingUi, whatsappShareUrl, type ShareRole } from "@/lib/pilot-sharing";

export function ShareFingertip() {
  const { lang, t } = useLang();
  const [role, setRole] = useState<ShareRole>("chemist");
  const [fallback, setFallback] = useState(false);
  const [copyState, setCopyState] = useState<"copied" | "failed" | null>(null);
  async function share() {
    setCopyState(null);
    if (!navigator.share) { setFallback(true); return; }
    try { await navigator.share({ title: "Rx Fingertip", text: shareMessage(lang, role) }); }
    catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setFallback(true);
    }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(buildShareLink(role)); setCopyState("copied"); }
    catch { setCopyState("failed"); }
  }
  return (
    <details className="rounded-lg border bg-background p-3 text-foreground">
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-semibold text-primary"><Share2 aria-hidden className="h-5 w-5 shrink-0" />{t(sharingUi.title)}</summary>
      <div className="space-y-3 pt-3">
        <label className="block space-y-2">
          <span className="font-semibold">{t(sharingUi.recipient)}</span>
          <select className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 text-base" value={role} onChange={(e) => { const next = parseShareRole(e.target.value); if (next) setRole(next); setCopyState(null); }}>
            {SHARE_ROLES.map((id) => <option key={id} value={id}>{t(sharingRoles[id])}</option>)}
          </select>
        </label>
        <Button type="button" onClick={() => void share()} className="min-h-12 h-auto w-full whitespace-normal"><Share2 aria-hidden />{t(sharingUi.share)}</Button>
        {fallback && <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-12 h-auto flex-1 whitespace-normal"><a href={whatsappShareUrl(lang, role)} target="_blank" rel="noopener noreferrer">{t(sharingUi.whatsapp)}</a></Button>
          <Button type="button" variant="outline" onClick={() => void copy()} className="min-h-12 h-auto flex-1 whitespace-normal"><Copy aria-hidden />{t(sharingUi.copy)}</Button>
        </div>}
        {copyState && <p role={copyState === "failed" ? "alert" : "status"} className="text-sm">{t(copyState === "copied" ? sharingUi.copied : sharingUi.copyFailed)}</p>}
        {copyState === "failed" && <input readOnly aria-label={t(sharingUi.copy)} value={buildShareLink(role)} onFocus={(e) => e.target.select()} className="min-h-12 w-full min-w-0 rounded-lg border bg-background px-2 text-sm" />}
      </div>
    </details>
  );
}