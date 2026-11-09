import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { addPapers } from "@/lib/phone-papers";
import { addSavedMany, CATEGORIES, listSaved, saveUi } from "@/lib/vault-save";
import { mediaCounts, planImport, waImportUi as u, type WhatsAppExport } from "@/lib/whatsapp-export";

type Result = { links: number; files: number; refused: string[]; duplicates: number };

/** Preview and import of one WhatsApp chat export (read on the phone; links → own Vault, files → this phone). */
export function WhatsAppImport({ exp, shelf, onDone }: { exp: WhatsAppExport; shelf: string; onDone?: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const existing = useQuery({ queryKey: ["vault-saved"], queryFn: listSaved });
  const [category, setCategory] = useState<string>("Other");
  const [keepLinks, setKeepLinks] = useState(true);
  const [keepMedia, setKeepMedia] = useState(true);
  const [keepChat, setKeepChat] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ en: string; te: string } | null>(null);
  const [done, setDone] = useState<Result | null>(null);
  const urls = useMemo(() => (existing.data ?? []).map((s) => s.url).filter((x): x is string => Boolean(x)), [existing.data]);
  const plan = useMemo(() => planImport(exp, category, urls), [exp, category, urls]);
  const counts = mediaCounts(exp.media);

  async function run() {
    setBusy(true); setErr(null);
    const r: Result = { links: 0, files: 0, refused: [], duplicates: plan.duplicates };
    try {
      if (keepLinks && plan.links.length) r.links = await addSavedMany(plan.links);
      if (keepMedia) for (const m of plan.media) {
        const x = await addPapers(shelf, [m.file], { category, note: m.note });
        r.files += x.kept; r.refused.push(...x.refused);
      }
      if (keepChat) {
        const name = `WhatsApp chat – ${exp.chatName}.txt`.replace(/[\\/]/g, " ");
        await addPapers(shelf, [new File([exp.chatFile], name, { type: "text/plain" })], { category, note: `WhatsApp: ${exp.chatName} · ${exp.messages.length} ${u.found.en}` });
        r.files++;
      }
      setDone(r);
    } catch (e) {
      setErr((e as Error).message === "saved_limit" ? saveUi.limit : (e as Error).message.startsWith("storage") ? { en: "The phone's storage is full. Move old files to Google Drive and try again.", te: "ఫోన్ స్టోరేజ్ నిండింది. పాత ఫైల్స్‌ను Google Drive కు తరలించి మళ్లీ ప్రయత్నించండి." } : saveUi.failed);
      if (r.links || r.files) setDone(r);
    } finally {
      setBusy(false);
      void qc.invalidateQueries({ queryKey: ["vault-saved"] });
      void qc.invalidateQueries({ queryKey: ["vault-saved-phone", shelf] });
    }
  }

  const check = "flex min-h-12 items-center gap-3 rounded-lg border-2 border-input bg-background px-3 font-semibold";
  return (
    <section className="space-y-4 rounded-2xl border-2 border-[#25D366] bg-card p-4">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <MessageCircle aria-hidden className="h-6 w-6 text-[#128C7E]" /> {t(u.title)}: {exp.chatName}
      </h2>
      {!done && <p className="font-semibold">
        {exp.messages.length} {t(u.found)} · {plan.links.length} {t(u.links)} · {counts.photos} {t(u.photos)} · {counts.videos} {t(u.videos)} · {counts.others} {t(u.others)}
      </p>}
      {!done && plan.duplicates > 0 && <p className="text-sm text-muted-foreground">{plan.duplicates} {t(u.links)} {t(u.already)}</p>}
      {exp.dropped > 0 && <p className="text-sm font-semibold text-destructive">{exp.dropped} {t(u.tooBig)}</p>}
      <p className="text-sm text-muted-foreground">{t(u.privacy)}</p>
      {done ? (
        <div role="status" className="space-y-2 rounded-xl bg-secondary p-3">
          <p className="text-lg font-bold">✓ {t(u.done)}: {done.links} {t(u.links)} · {done.files} {t(saveUi.onPhone)}</p>
          {done.refused.length > 0 && <p className="text-sm font-semibold text-destructive">{t(u.refused)}: {done.refused.join(", ")}</p>}
          {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
          {onDone && <button type="button" onClick={onDone} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(saveUi.saved)} →</button>}
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <p className="font-semibold">{t(saveUi.category)}</p>
            <ul className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <li key={c}><button type="button" onClick={() => setCategory(c)} aria-pressed={category === c}
                  className={`min-h-10 rounded-full border-2 px-3 text-sm ${category === c ? "border-primary bg-primary font-bold text-primary-foreground" : "border-primary/30"}`}>{c}</button></li>
              ))}
            </ul>
          </div>
          <label className={check}><input type="checkbox" checked={keepLinks} onChange={(e) => setKeepLinks(e.target.checked)} className="h-5 w-5" /> {t(u.keepLinks)} ({plan.links.length})</label>
          <label className={check}><input type="checkbox" checked={keepMedia} onChange={(e) => setKeepMedia(e.target.checked)} className="h-5 w-5" /> {t(u.keepMedia)} ({exp.media.length})</label>
          <label className={check}><input type="checkbox" checked={keepChat} onChange={(e) => setKeepChat(e.target.checked)} className="h-5 w-5" /> {t(u.keepChat)}</label>
          <button type="button" onClick={() => void run()} disabled={busy || existing.isLoading || (!keepLinks && !keepMedia && !keepChat)}
            className="min-h-14 w-full rounded-xl bg-[#25D366] text-lg font-bold text-white disabled:opacity-50">{t(busy ? u.working : u.import)}</button>
          {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
        </>
      )}
    </section>
  );
}
