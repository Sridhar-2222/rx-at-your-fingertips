import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, ExternalLink, FileText, ImageIcon, MessageCircle, Search, StickyNote, Trash2, Video } from "lucide-react";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { addPapers, getPaper, kindOf, listPapers, removePaper, safeOpenType, type PaperInfo } from "@/lib/phone-papers";
import { UploadChoices } from "@/components/upload-choices";
import { PaperViewer, viewableInline } from "@/components/paper-viewer";
import { WhatsAppImport } from "@/components/whatsapp-import";
import { SocialImport } from "@/components/social-import";
import { socialUi } from "@/lib/social-import";
import { readWhatsAppExport, waImportUi, type WhatsAppExport } from "@/lib/whatsapp-export";
import { addSaved, CATEGORIES, extractUrl, listSaved, matches, removeSaved, saveUi as u, sourceOf, titleFrom, type SavedItem } from "@/lib/vault-save";

type Row = { key: string; at: number; category: string; title: string; note: string | null; url: string | null; source: string | null; saved?: SavedItem; paper?: PaperInfo & { category?: string; note?: string } };

/** Everything the person saved: links and notes (their own Vault, text) and files (this phone), searchable. */
export function VaultSaved({ shelf }: { shelf: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const cloud = useQuery({ queryKey: ["vault-saved"], queryFn: listSaved });
  const phone = useQuery({ queryKey: ["vault-saved-phone", shelf], queryFn: () => listPapers(shelf) });
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [newCat, setNewCat] = useState<string>("Other");
  const [ask, setAsk] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [fileMsg, setFileMsg] = useState<string | null>(null);
  const [wa, setWa] = useState<WhatsAppExport | null | "reading" | "not">(null);
  const [waOpen, setWaOpen] = useState(false);
  const [socialOpen, setSocialOpen] = useState(false);
  const [limit, setLimit] = useState(200);
  const refreshPhone = () => void qc.invalidateQueries({ queryKey: ["vault-saved-phone", shelf] });

  // Camera photo / video, gallery or any file: kept on this phone with the chosen category (and the note typed).
  async function keepFiles(files: File[]) {
    setFileMsg(null);
    try {
      const r = await addPapers(shelf, files, extractUrl(text) ? { category: newCat } : { category: newCat, note: text });
      if (r.refused.length) setFileMsg(`${t(waImportUi.refused)}: ${r.refused.join(", ")}`);
      if (r.kept && !extractUrl(text)) setText("");
      refreshPhone();
    } catch { setFileMsg(t({ en: "The phone's storage is full. Move old files to Google Drive and try again.", te: "ఫోన్ స్టోరేజ్ నిండింది. పాత ఫైల్స్‌ను Google Drive కు తరలించి మళ్లీ ప్రయత్నించండి." })); }
  }
  async function pickExport(files: File[]) {
    setWa("reading");
    setWa((await readWhatsAppExport(files).catch(() => null)) ?? "not");
  }

  const rows: Row[] = useMemo(() => {
    const a: Row[] = (cloud.data ?? []).map((s) => ({ key: `s:${s.id}`, at: Date.parse(s.created_at), category: s.category, title: s.title || s.url || s.note || "", note: s.title ? s.note : null, url: s.url, source: s.source, saved: s }));
    const b: Row[] = ((phone.data ?? []) as (PaperInfo & { category?: string; note?: string })[]).filter((x) => x.category).map((x) => ({ key: `p:${x.id}`, at: x.added, category: x.category!, title: x.name, note: x.note ?? null, url: null, source: null, paper: x }));
    return [...a, ...b].sort((x, y) => y.at - x.at);
  }, [cloud.data, phone.data]);
  const shown = rows.filter((r) => (!cat || r.category === cat) && (!q.trim() || matches({ title: r.title, note: r.note, url: r.url, category: r.category, source: r.source }, q)));
  const used = CATEGORIES.filter((c) => rows.some((r) => r.category === c));

  const add = useMutation({
    mutationFn: () => {
      const url = extractUrl(text);
      return addSaved({ url, title: url ? titleFrom({ text }) : null, note: url ? null : text.trim(), category: newCat, source: sourceOf(url) });
    },
    onSuccess: () => { setText(""); void qc.invalidateQueries({ queryKey: ["vault-saved"] }); },
  });
  const del = useMutation({ mutationFn: removeSaved, onSuccess: () => { setAsk(null); void qc.invalidateQueries({ queryKey: ["vault-saved"] }); } });

  async function openPaper(id: string) {
    const f = await getPaper(id); if (!f) return;
    const type = safeOpenType(f);
    if (!type) { const file = new File([f.blob], f.name, { type: f.type }); try { if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }); } catch { /* cancelled */ } return; }
    const url = URL.createObjectURL(new Blob([f.blob], { type }));
    window.open(url, "_blank", "noopener"); setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{t(u.saved)} {rows.length ? `(${rows.length})` : ""}</h2>
      <details className="rounded-xl bg-secondary">
        <summary className="min-h-12 cursor-pointer px-4 py-3 font-bold">
          {t({ en: "Add to Bharose Store", te: "భరోసే స్టోర్‌లో దాచండి" })}
        </summary>
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) add.mutate(); }} className="space-y-2 rounded-xl bg-secondary p-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000} placeholder={t(u.pasteLink)} aria-label={t(u.pasteLink)} className="w-full rounded-lg border-2 border-input bg-background p-2" />
        <div className="flex gap-2">
          <select value={newCat} onChange={(e) => setNewCat(e.target.value)} aria-label={t(u.category)} className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-input bg-background px-2">
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button disabled={!text.trim() || add.isPending} className="min-h-12 shrink-0 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50">{t(u.add)}</button>
        </div>
        {add.error && <p role="alert" className="text-sm font-semibold text-destructive">{t((add.error as Error).message === "saved_limit" ? u.limit : u.failed)}</p>}
        <UploadChoices onFiles={(f) => void keepFiles(f)} multiple />
        {fileMsg && <p role="alert" className="text-sm font-semibold text-destructive">{fileMsg}</p>}
        </form>
      </details>
      <div className="space-y-2">
        <button type="button" onClick={() => setWaOpen(!waOpen)} aria-expanded={waOpen}
          className="flex min-h-12 w-full items-center gap-2 rounded-xl border-2 border-[#25D366] px-4 font-bold">
          <MessageCircle aria-hidden className="h-5 w-5 text-[#128C7E]" /> {t(waImportUi.how)}
        </button>
        {waOpen && (
          wa && typeof wa === "object" ? <WhatsAppImport exp={wa} shelf={shelf} onDone={() => { setWa(null); setWaOpen(false); }} /> : (
            <div className="space-y-2 rounded-xl bg-secondary p-3">
              <p className="text-sm">{t(waImportUi.steps)}</p>
              <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg bg-[#25D366] px-3 text-center font-bold text-white">
                {t(waImportUi.choose)}
                <input type="file" multiple className="sr-only" aria-label={t(waImportUi.choose)} onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) void pickExport(f); }} />
              </label>
              {wa === "reading" && <p role="status" className="text-sm">{t(waImportUi.reading)}</p>}
              {wa === "not" && <p role="alert" className="text-sm font-semibold text-destructive">{t(waImportUi.notChat)}</p>}
            </div>
          )
        )}
        <button type="button" onClick={() => setSocialOpen(!socialOpen)} aria-expanded={socialOpen}
          className="flex min-h-12 w-full items-center gap-2 rounded-xl border-2 border-primary/30 px-4 font-bold">
          <Download aria-hidden className="h-5 w-5 text-primary" /> {t(socialUi.title)}
        </button>
        {socialOpen && <SocialImport onDone={() => setSocialOpen(false)} />}
      </div>
      {rows.length > 0 && (
        <>
          <label className="flex items-center gap-2 rounded-lg border-2 border-input bg-background px-3">
            <Search aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(u.search)} aria-label={t(u.search)} className="min-h-12 w-full min-w-0 bg-transparent outline-none" />
          </label>
          {used.length > 1 && (
            <ul className="flex flex-wrap gap-2">
              {[null, ...used].map((c) => (
                <li key={c ?? "all"}><button type="button" onClick={() => setCat(c)} aria-pressed={cat === c}
                  className={`min-h-10 rounded-full border-2 px-3 text-sm ${cat === c ? "border-primary bg-primary font-bold text-primary-foreground" : "border-primary/30"}`}>{c ?? t(u.all)}</button></li>
              ))}
            </ul>
          )}
        </>
      )}
      {cloud.isLoading || phone.isLoading ? <Loading /> : cloud.error ? <LoadFailed onRetry={() => void cloud.refetch()} /> : !rows.length ? (
        <p className="text-sm text-muted-foreground">{t(u.emptySaved)}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {shown.slice(0, limit).map((r) => (
            <li key={r.key} className="flex items-start gap-3 px-3 py-3">
              {r.url ? <ExternalLink aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" /> : r.paper ? (kindOf(r.paper) === "video" ? <Video aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" /> : kindOf(r.paper) === "photo" ? <ImageIcon aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" /> : <FileText aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" />) : <StickyNote aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" />}
              <div className="min-w-0 flex-1">
                {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="block break-words font-semibold underline">{r.title}</a>
                  : r.paper ? <button type="button" aria-expanded={viewableInline(r.paper) ? view === r.key : undefined} onClick={() => { if (viewableInline(r.paper!)) setView(view === r.key ? null : r.key); else void openPaper(r.paper!.id); }} className="block break-all text-left font-semibold underline">{r.title}</button>
                  : <p className="whitespace-pre-wrap break-words font-semibold">{r.title}</p>}
                {r.note && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{r.note}</p>}
                <p className="text-xs text-muted-foreground">{[r.category, r.source, r.paper ? t(u.onPhone) : null, new Date(r.at).toLocaleDateString("en-IN")].filter(Boolean).join(" · ")}</p>
                {r.paper && view === r.key && <div className="mt-2"><PaperViewer id={r.paper.id} name={r.paper.name} /></div>}
              </div>
              {(r.saved || r.paper) && (ask === r.key ? (
                <span className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => { if (r.saved) del.mutate(r.saved.id); else void removePaper(r.paper!.id).then(() => { setAsk(null); refreshPhone(); }); }} className="min-h-10 rounded-lg bg-destructive px-2 text-xs font-bold text-white">{t(u.remove)}</button>
                  <button type="button" onClick={() => setAsk(null)} className="min-h-10 rounded-lg border px-2 text-xs font-bold">✕</button>
                </span>
              ) : (
                <button type="button" aria-label={t(u.remove)} onClick={() => setAsk(r.key)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border"><Trash2 aria-hidden className="h-4 w-4" /></button>
              ))}
            </li>
          ))}
        </ul>
      )}
      {shown.length > limit && (
        <button type="button" onClick={() => setLimit(limit + 200)} className="min-h-12 w-full rounded-xl border-2 border-primary/30 font-bold">
          {t({ en: `Show more (${shown.length - limit} more)`, te: `మరిన్ని చూపండి (ఇంకా ${shown.length - limit})` })}
        </button>
      )}
    </section>
  );
}
