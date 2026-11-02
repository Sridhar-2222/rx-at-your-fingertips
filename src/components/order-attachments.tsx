import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, FileText } from "lucide-react";
import { useState } from "react";
import { DocumentPicker } from "@/components/document-picker";
import { supabase } from "@/integrations/supabase/client";
import { normalizeUpload } from "@/lib/document-upload";
import { useLang } from "@/lib/i18n";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import {
  checkOrderFile,
  cleanFileName,
  orderFileError,
  orderFilePath,
  orderFileUi as ui,
  ORDER_FILE_LIMIT,
} from "@/lib/order-attachments";

type Attachment = { id: string; file_name: string; file_path: string; mime_type: string; created_at: string };
/** A selected file keeps its id across retries, so a lost response never creates a duplicate. */
type Pending = { id: string; file: File };

/**
 * Original order photo/PDF for one order. The ordering chemist can add files (canAdd);
 * the distributor of the order only views them. Access is enforced by RLS and storage rules.
 */
export function OrderAttachments({ order, chemist, canAdd, distributorView = false }: {
  order: string;
  chemist: string;
  canAdd: boolean;
  distributorView?: boolean;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const key = ["order-files", order];
  const files = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_attachments")
        .select("id, file_name, file_path, mime_type, created_at")
        .eq("order_id", order)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as Attachment[];
    },
  });
  const [pending, setPending] = useState<Pending | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [openErr, setOpenErr] = useState(false);

  const upload = useMutation({
    mutationFn: async (job: Pending) => {
      const small = job.file.type.startsWith("image/") ? await compressImage(job.file, DOCUMENT) : job.file;
      const path = orderFilePath(chemist, order, job.id, small.type);
      const up = await supabase.storage.from("order-files").upload(path, small, { contentType: small.type, upsert: false });
      // A retry after a lost response finds the object already there; finish attaching it.
      if (up.error && !/exists|duplicate/i.test(up.error.message)) throw up.error;
      const { error } = await supabase.rpc("attach_order_file", {
        p_id: job.id, p_order: order, p_path: path, p_name: cleanFileName(job.file.name), p_mime: small.type,
      });
      if (error) throw error;
    },
    onSuccess: () => { setPending(null); void qc.invalidateQueries({ queryKey: key }); },
    onError: (e) => setErr(t(ui[orderFileError((e as { message?: string })?.message ?? "")])),
  });

  const pick = (list: File[]) => {
    const raw = list[0];
    if (!raw) return;
    const file = normalizeUpload(raw);
    setErr(null);
    const bad = checkOrderFile(file);
    if (bad) { setErr(t(ui[bad])); return; }
    if ((files.data?.length ?? 0) >= ORDER_FILE_LIMIT) { setErr(t(ui.tooMany)); return; }
    const job = { id: crypto.randomUUID(), file };
    setPending(job);
    upload.mutate(job);
  };

  const open = async (a: Attachment) => {
    setOpenErr(false);
    const w = window.open("", "_blank");
    const { data, error } = await supabase.storage.from("order-files").createSignedUrl(a.file_path, 120);
    if (error || !data) { w?.close(); setOpenErr(true); return; }
    if (w) w.location.href = data.signedUrl; else window.location.href = data.signedUrl;
  };

  const list = files.data ?? [];
  if (!canAdd && list.length === 0) return null;
  return (
    <section className="mt-2 space-y-2 rounded-lg border-2 border-dashed border-accent p-2" aria-label={t(ui.title)}>
      <p className="text-sm font-bold">{t(ui.title)}</p>
      {distributorView && list.length > 0 && <p className="text-xs text-muted-foreground">{t(ui.distributorHint)}</p>}
      {list.length > 0 && (
        <ul className="space-y-1">
          {list.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-1"><FileText aria-hidden size={16} className="shrink-0" /><span className="truncate">{a.file_name}</span></span>
              <button type="button" onClick={() => void open(a)} className="min-h-11 shrink-0 rounded-lg border-2 border-primary px-3 font-bold text-primary">{t(ui.open)}</button>
            </li>
          ))}
        </ul>
      )}
      {canAdd && list.length === 0 && !pending && <p className="text-xs text-muted-foreground">{t(ui.none)}</p>}
      {canAdd && list.length < ORDER_FILE_LIMIT && (
        <div className="space-y-2">
          <label className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary px-3 py-2 font-semibold text-primary ${upload.isPending ? "opacity-50" : ""}`}>
            <Camera aria-hidden size={20} />
            {t(ui.camera)}
            <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={upload.isPending}
              onChange={(e) => { pick(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
          </label>
          <DocumentPicker disabled={upload.isPending} onFiles={pick} />
          <p className="text-xs text-muted-foreground">{t(ui.hint)}</p>
        </div>
      )}
      {upload.isPending && <p role="status" className="text-sm">{t(ui.uploading)} {pending && cleanFileName(pending.file.name)}</p>}
      {err && (
        <div role="alert" className="space-y-1">
          <p className="text-sm font-semibold text-destructive">{err}</p>
          {pending && !upload.isPending && (
            <button type="button" onClick={() => { setErr(null); upload.mutate(pending); }} className="min-h-11 rounded-lg border-2 border-primary px-3 font-bold text-primary">
              {t(ui.retry)}
            </button>
          )}
        </div>
      )}
      {openErr && <p role="alert" className="text-sm font-semibold text-destructive">{t(ui.openFailed)}</p>}
    </section>
  );
}
