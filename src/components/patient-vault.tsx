import { DocumentPicker } from "@/components/document-picker";
import { SharedFilesBanner } from "@/components/shared-files-banner";
import { normalizeUpload } from "@/lib/document-upload";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, FileText, Files, Trash2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loading, LoadFailed } from "@/components/net-status";
import { RecordShares } from "@/components/vault-share";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { useLang } from "@/lib/i18n";
import { mUi, vaultFileOk } from "@/lib/modules";
import { fetchAllExact } from "@/lib/paginate";
import { todayIst } from "@/lib/iso-date";
import { vaultUi } from "@/lib/patient-vault-content";
import { patientHomeUi } from "@/lib/patient-home";
import { automaticTitle, createVaultRun, readVaultConsent, writeVaultConsent, writtenUploadDate, uploadVault, VaultUploadError, validDocumentDate, type VaultRecord, type UploadStage } from "@/lib/patient-vault";

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
export function PatientVault({ userId, compact = false, initiallyOpen = false, initialKind = "prescription" }: { userId: string; compact?: boolean; initiallyOpen?: boolean; initialKind?: "prescription" | "report" }) {
  const { t } = useLang(); const qc = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(initiallyOpen || !compact);
  const [consent, setConsent] = useState(false); const consentRef = useRef(false);
  const [selected, setSelected] = useState<File | null>(null);
  const [kind, setKind] = useState<"prescription" | "report">(initialKind);
  const [stage, setStage] = useState<UploadStage | null>(null);
  const [status, setStatus] = useState<"success" | "duplicate" | null>(null);
  const [error, setError] = useState<keyof typeof vaultUi | "fileBad" | null>(null);
  const picker = useRef<HTMLInputElement>(null), camera = useRef<HTMLInputElement>(null);
  const run = useRef(createVaultRun());
  useEffect(() => {
    run.current = createVaultRun();
    let saved = false;
    try { saved = readVaultConsent(window.localStorage, userId); } catch { /* browser storage blocked */ }
    consentRef.current = saved; setConsent(saved);
    return () => { run.current.invalidate(); consentRef.current = false; };
  }, [userId]);
  const key = ["my-records", userId];
  const records = useQuery({ queryKey: key, queryFn: async () => {
    const rows = await fetchAllExact<VaultRecord>("patient records", (from, to) => supabase.from("patient_records").select("id,title,kind,record_date,file_path,created_at", { count: "exact" }).eq("user_id", userId).order("id").range(from, to));
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
  } });
  const authorize = async () => { const { data, error } = await supabase.auth.getUser(); if (error) throw error; return data.user?.id ?? null; };
  async function start(file: File, allowed: boolean) {
    if (!allowed) return;
    if (!vaultFileOk(file)) { setError("fileBad"); return; }
    const guard = run.current, token = guard.start(); if (token === null) return;
    setError(null); setStatus(null); setStage("preparing");
    try {
      const now = Date.now();
      const outcome = await uploadVault({ user: userId, file, consent: allowed, kind, title: automaticTitle(t(kind === "report" ? mUi.report : mUi.prescription), now), date: "", now }, {
        active: () => guard.accepts(token) && consentRef.current,
        authorize, prepare: file => compressImage(file, DOCUMENT),
        find: async id => { const { data, error } = await supabase.from("patient_records").select("id,title,kind,record_date,file_path,created_at").eq("user_id", userId).eq("id", id).maybeSingle(); if (error) throw error; return data; },
        upload: async (path, small) => { const { error } = await supabase.storage.from("patient-vault").upload(path, small, { contentType: small.type, upsert: false }); if (error && !["409", "Duplicate", "23505"].includes(String((error as { statusCode?: string }).statusCode)) && !/already exists|duplicate/i.test(error.message)) throw error; },
        insert: async row => { const { error } = await supabase.from("patient_records").insert(row); if (error) throw error; },
        remove: async path => { const { error } = await supabase.storage.from("patient-vault").remove([path]); if (error) throw error; },
        stage: value => { if (guard.accepts(token)) setStage(value); },
      });
      if (guard.accepts(token)) { setStatus(outcome === "saved" ? "success" : "duplicate"); setSelected(null); await qc.invalidateQueries({ queryKey: key }); }
    } catch (e) {
      if (guard.accepts(token)) setError(e instanceof VaultUploadError ? e.code === "file" ? "fileBad" : e.code === "date" ? "badDate" : e.code === "cleanup" ? "cleanup" : "failed" : "failed");
    } finally { if (guard.accepts(token)) setStage(null); guard.finish(token); }
  }
  function choose(file: File | undefined) {
    if (!file || stage) return; file = normalizeUpload(file); setStatus(null); setError(null);
    if (!vaultFileOk(file)) { setSelected(null); setError("fileBad"); return; }
    setSelected(file); void start(file, consentRef.current);
  }
  return <section className="space-y-4" aria-labelledby="vault-title">
    {compact ? <h2 id="vault-title"><Button aria-expanded={uploadOpen} disabled={!!stage} onClick={() => setUploadOpen(!uploadOpen)} className="h-auto min-h-16 w-full whitespace-normal px-3 py-3 text-lg font-bold"><FileText />{t(patientHomeUi.upload)}</Button></h2> : <h2 id="vault-title" className="text-2xl font-bold text-primary">{t(mUi.vault)}</h2>}
    <div hidden={!uploadOpen} className="space-y-4">
    <div className="grid grid-cols-2 gap-2" role="group" aria-label={t(mUi.kind)}>
      {(["prescription", "report"] as const).map(value => <Button key={value} variant={kind === value ? "default" : "outline"} aria-pressed={kind === value} disabled={!!stage || !!selected} onClick={() => setKind(value)} className="h-auto min-h-16 whitespace-normal px-2 py-3 text-lg font-bold"><FileText />{t(value === "report" ? mUi.report : mUi.prescription)}</Button>)}
    </div>
    <p className="text-sm text-muted-foreground">{t(vaultUi.privacy)}</p>
    {compact && <p className="text-sm text-muted-foreground">{t(patientHomeUi.assistance)}</p>}
    <label className="flex min-h-12 items-start gap-3 font-semibold"><input type="checkbox" className="mt-1 size-6 shrink-0" checked={consent} disabled={!!stage} onChange={e => { const yes = e.target.checked; consentRef.current = yes; setConsent(yes); try { writeVaultConsent(window.localStorage, userId, yes); } catch { /* consent remains valid for this visit */ } if (yes && selected) void start(selected, true); }} />{t(vaultUi.consent)}</label>
    <SharedFilesBanner max={1} disabled={!!stage || !!selected} onUse={files => choose(files[0])} />
    <input ref={camera} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment" className="sr-only" aria-label={t(vaultUi.camera)} disabled={!!stage || !!selected} onChange={e => { choose(e.target.files?.[0]); e.target.value = ""; }} />
    <input ref={picker} type="file" accept="image/*" className="sr-only" aria-label={t(vaultUi.gallery)} disabled={!!stage || !!selected} onChange={e => { choose(e.target.files?.[0]); e.target.value = ""; }} />
    <div className="grid grid-cols-2 gap-2"><Button disabled={!!stage || !!selected} onClick={() => camera.current?.click()} className="h-auto min-h-14 whitespace-normal px-2 py-3 font-bold"><Camera />{t(vaultUi.camera)}</Button><Button variant="outline" disabled={!!stage || !!selected} onClick={() => picker.current?.click()} className="h-auto min-h-14 whitespace-normal px-2 py-3 font-bold"><Files />{t(vaultUi.gallery)}</Button></div>
    <DocumentPicker disabled={!!stage || !!selected} onFiles={files => choose(files[0])} />
    {selected && <p className="break-all text-sm">{selected.name}</p>}
    {selected && !consent && <p role="status">{t(vaultUi.waiting)}</p>}
    {stage && <div role="status" aria-live="polite"><Loading /><p>{t(vaultUi[stage])}</p><progress aria-label={t(vaultUi[stage])} className="w-full" /></div>}
    {status && <p role="status" className="flex items-center gap-2 font-semibold text-primary"><CheckCircle2 className="size-5 shrink-0" />{t(vaultUi[status])}</p>}
    {error && <p role="alert" className="text-destructive">{error === "fileBad" ? t(mUi.fileBad) : t(vaultUi[error])}</p>}
    {selected && !stage && <div className="flex flex-wrap gap-2">{error && consent && <Button onClick={() => void start(selected, true)} className="min-h-12">{t(vaultUi.retry)}</Button>}<Button variant="outline" className="min-h-12" onClick={() => { setSelected(null); setError(null); }}>{t(vaultUi.clear)}</Button></div>}
    </div>
    <h3 className="pt-3 text-xl font-bold">{t(vaultUi.saved)}</h3>
    {records.isPending && <Loading />}{records.error && <LoadFailed onRetry={() => void records.refetch()} />}
    {!records.error && records.data?.length === 0 && <p>{t(vaultUi.empty)}</p>}
    {!records.error && <ul className="space-y-3">{records.data?.map(record => <DocumentCard key={record.id} record={record} userId={userId} onChanged={() => void qc.invalidateQueries({ queryKey: key })} />)}</ul>}
  </section>;
}
function DocumentCard({ record: r, userId, onChanged }: { record: VaultRecord; userId: string; onChanged: () => void }) {
  const { t, lang } = useLang(); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  const [title, setTitle] = useState(r.title), [date, setDate] = useState(r.record_date ?? ""), [saved, setSaved] = useState(false);
  const uploadedDate = writtenUploadDate(r.created_at, lang);
  async function check() { const { data, error } = await supabase.auth.getUser(); if (error || data.user?.id !== userId) throw Error("scope"); }
  async function view() {
    const tab = window.open("", "_blank"); if (tab) tab.opener = null;
    try { await check(); const { data, error } = await supabase.storage.from("patient-vault").createSignedUrl(r.file_path, 60); if (error || !data) throw error; if (tab) tab.location.href = data.signedUrl; else window.location.assign(data.signedUrl); } catch { tab?.close(); setError(true); }
  }
  async function change(remove: boolean) {
    setBusy(true); setError(false); setSaved(false);
    try {
      await check();
      if (remove) {
        const { error } = await supabase.from("patient_records").delete().eq("user_id", userId).eq("id", r.id); if (error) throw error;
        const cleanup = await supabase.storage.from("patient-vault").remove([r.file_path]); if (cleanup.error) throw cleanup.error;
      } else {
        if (!title.trim() || !validDocumentDate(date)) throw Error("invalid");
        const { data, error } = await supabase.from("patient_records").update({ title: title.trim(), record_date: date || null }).eq("user_id", userId).eq("id", r.id).select("id"); if (error || data?.length !== 1) throw error; setSaved(true);
      }
      onChanged();
    } catch { setError(true); } finally { setBusy(false); }
  }
  return <li className="min-w-0 overflow-hidden rounded-lg border bg-card">
    <div className="border-b px-4 py-3 font-bold"><p>{uploadedDate ? t(vaultUi.uploaded).replace("{date}", uploadedDate) : t(vaultUi.unknown)}</p></div>
    <div className="space-y-3 p-4"><div className="flex items-start gap-2"><FileText className="mt-1 size-5 shrink-0" /><div className="min-w-0"><p className="font-semibold">{t(r.kind === "report" ? mUi.report : r.kind === "prescription" ? mUi.prescription : mUi.other)}</p><h4 className="break-words font-bold">{r.title}</h4><p className="text-sm text-muted-foreground">{t(vaultUi.ref)} {r.id.slice(0, 8)}</p>{r.record_date && <p className="text-sm">{t(vaultUi.documentDate).replace("{date}", r.record_date)}</p>}</div></div>
      <div className="flex gap-2"><Button variant="outline" onClick={() => void view()} className="min-h-12 flex-1">{t(mUi.view)}</Button><Button variant="outline" disabled={busy} aria-label={t(mUi.delete)} title={t(mUi.delete)} onClick={() => { if (window.confirm(t(mUi.confirmDelete))) void change(true); }} className="min-h-12 text-destructive"><Trash2 /></Button></div>
      <details><summary className="cursor-pointer py-2 text-sm font-semibold text-primary">{t(vaultUi.change)}</summary><form className="space-y-2" onSubmit={e => { e.preventDefault(); void change(false); }}><label className="block">{t(vaultUi.name)}<input className={input} value={title} maxLength={120} required onChange={e => setTitle(e.target.value)} /></label><label className="block">{t(vaultUi.date)}<input type="date" className={input} max={todayIst()} value={date} onChange={e => setDate(e.target.value)} /></label><p className="text-sm">{t(vaultUi.dateHint)}</p><Button disabled={busy} className="min-h-12">{t(vaultUi.save)}</Button></form></details>
      {error && <p role="alert" className="text-destructive">{t(mUi.saveFailed)}</p>}{saved && <p role="status">{t(vaultUi.correctionsSaved)}</p>}
      <RecordShares recordId={r.id} />
    </div>
  </li>;
}

