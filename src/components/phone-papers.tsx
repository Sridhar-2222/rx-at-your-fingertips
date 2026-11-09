import { useCallback, useEffect, useState } from "react";
import { FileText, ImageIcon, Sheet, Share2, Trash2, Video, File as FileIcon } from "lucide-react";
import { UploadChoices } from "@/components/upload-choices";
import { PaperViewer, viewableInline } from "@/components/paper-viewer";
import { useLang } from "@/lib/i18n";
import { addPapers, getPaper, kindOf, listPapers, removePaper, safeOpenType, shelfBytes, sizeText, type PaperInfo } from "@/lib/phone-papers";

const p = (en: string, te: string) => ({ en, te });
const ui = {
  onPhone: p("Kept on this phone only (not uploaded). Back up important papers to your Google Drive with Share.", "ఈ ఫోన్‌లో మాత్రమే (అప్‌లోడ్ కాదు). ముఖ్యమైన పత్రాలను Share తో మీ Google Drive కు బ్యాకప్ చేయండి."),
  empty: p("Nothing here yet.", "ఇంకా ఏమీ లేవు."),
  open: p("Open", "తెరవండి"),
  share: p("Share", "షేర్"),
  remove: p("Remove from this phone?", "ఈ ఫోన్ నుండి తీసివేయాలా?"),
  yes: p("Remove", "తీసివేయండి"),
  no: p("Keep", "ఉంచండి"),
  full: p("The phone's storage is full. Move old papers to Google Drive and try again.", "ఫోన్ స్టోరేజ్ నిండింది. పాత పత్రాలను Google Drive కు తరలించి మళ్లీ ప్రయత్నించండి."),
  using: p("Using", "వాడుతోంది"),
  refused: p("Not kept (programs and web pages can carry viruses):", "ఉంచలేదు (ప్రోగ్రామ్‌లు, వెబ్ పేజీల్లో వైరస్ ఉండవచ్చు):"),
};
const ICON = { photo: ImageIcon, video: Video, pdf: FileText, sheet: Sheet, doc: FileText, file: FileIcon } as const;

/** Universal uploads kept on the phone: Camera · Gallery · Any file / WhatsApp, then open, share or remove. */
export function PhonePapers({ shelf }: { shelf: string }) {
  const { t } = useLang();
  const [list, setList] = useState<PaperInfo[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const load = useCallback(() => { listPapers(shelf).then(setList).catch(() => setList([])); }, [shelf]);
  useEffect(load, [load]);

  async function add(files: File[]) {
    setErr(null);
    try {
      const r = await addPapers(shelf, files);
      if (r.refused.length) setErr(`${t(ui.refused)} ${r.refused.join(", ")}`);
      load();
    } catch { setErr(t(ui.full)); }
  }
  async function openIt(id: string) {
    const f = await getPaper(id); if (!f) return;
    const type = safeOpenType(f);
    if (!type) { void shareIt(id); return; } // opened only by the phone's own app, never inside this site
    const url = URL.createObjectURL(new Blob([f.blob], { type }));
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  async function shareIt(id: string) {
    const f = await getPaper(id); if (!f) return;
    const file = new File([f.blob], f.name, { type: f.type });
    try {
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: f.name }); return; }
    } catch { return; /* cancelled */ }
    // No Share list: save a copy for the phone's own app (never opened inside this site).
    const url = URL.createObjectURL(new Blob([f.blob], { type: "application/octet-stream" }));
    const a = document.createElement("a"); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  return (
    <div className="space-y-3">
      <UploadChoices onFiles={(f) => void add(f)} multiple video />
      <p className="text-xs text-muted-foreground">{t(ui.onPhone)}</p>
      {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
      {list.length === 0 ? <p className="text-muted-foreground">{t(ui.empty)}</p> : (
        <>
          <p className="text-xs text-muted-foreground">{t(ui.using)}: {sizeText(shelfBytes(list))}</p>
          <ul className="divide-y rounded-xl border">
            {list.map((x) => {
              const Icon = ICON[kindOf(x)];
              return (
                <li key={x.id} className="px-3 py-2">
                <div className="flex items-center gap-3">
                  <Icon aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                  <button type="button" aria-expanded={viewableInline(x) ? view === x.id : undefined} onClick={() => { if (viewableInline(x)) setView(view === x.id ? null : x.id); else void openIt(x.id); }} className="min-w-0 flex-1 text-left">
                    <span className="block truncate font-semibold">{x.name}</span>
                    <span className="block text-xs text-muted-foreground">{new Date(x.added).toLocaleDateString("en-IN")} · {sizeText(x.size)}</span>
                  </button>
                  {ask === x.id ? (
                    <span className="flex gap-1">
                      <button type="button" onClick={() => { void removePaper(x.id).then(load); setAsk(null); }} className="min-h-10 rounded-lg bg-destructive px-2 text-xs font-bold text-white">{t(ui.yes)}</button>
                      <button type="button" onClick={() => setAsk(null)} className="min-h-10 rounded-lg border px-2 text-xs font-bold">{t(ui.no)}</button>
                    </span>
                  ) : (
                    <span className="flex gap-1">
                      <button type="button" aria-label={t(ui.share)} onClick={() => void shareIt(x.id)} className="grid h-10 w-10 place-items-center rounded-lg border"><Share2 aria-hidden className="h-4 w-4" /></button>
                      <button type="button" aria-label={t(ui.remove)} onClick={() => setAsk(x.id)} className="grid h-10 w-10 place-items-center rounded-lg border"><Trash2 aria-hidden className="h-4 w-4" /></button>
                    </span>
                  )}
                </div>
                {view === x.id && <div className="mt-2"><PaperViewer id={x.id} name={x.name} /></div>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
