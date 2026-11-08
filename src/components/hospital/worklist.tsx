import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loading, LoadFailed } from "@/components/net-status";
import { UploadChoices } from "@/components/upload-choices";
import { useLang } from "@/lib/i18n";
import { ui as u, type OrderKind } from "@/lib/hospital-desk";
import {
  hdb,
  input,
  outline,
  patientLabel,
  primary,
  type Hospital,
  type Order,
  type PatientRow,
} from "./shared";
import { usePatients } from "./op-desk";

type Row = Order & {
  hospital_visits: { patient_id: string; token: number; visit_date: string } | null;
};

/** Lab, Radiology or Pharmacy: what was ordered, mark done, attach the report, send it to the patient. */
export function Worklist({ h, kind }: { h: Hospital; kind: OrderKind }) {
  const { t } = useLang();
  const patients = usePatients(h);
  const rows = useQuery({
    queryKey: ["hd-work", h.id, kind],
    queryFn: async () => {
      const since = new Date(Date.now() - 2 * 86400_000).toISOString();
      const { data, error } = await hdb()
        .from("hospital_orders")
        .select(
          "id, visit_id, kind, item, qty, status, result_note, result_path, done_at, created_at, hospital_visits(patient_id, token, visit_date)",
        )
        .eq("business_id", h.id)
        .eq("kind", kind)
        .or(`status.eq.ordered,done_at.gte.${since}`)
        .order("created_at")
        .limit(300);
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });
  if (rows.isLoading || patients.isLoading) return <Loading />;
  if (rows.error || patients.error)
    return (
      <LoadFailed
        onRetry={() => {
          void rows.refetch();
          void patients.refetch();
        }}
      />
    );
  const byId = new Map((patients.data ?? []).map((p) => [p.id, p]));
  const todo = (rows.data ?? []).filter((r) => r.status === "ordered");
  const done = (rows.data ?? []).filter((r) => r.status === "done");
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold">{t(u.worklist)}</h3>
      {todo.length === 0 && <p className="text-muted-foreground">{t(u.nothing)}</p>}
      {todo.map((r) => (
        <Item key={r.id} h={h} r={r} p={byId.get(r.hospital_visits?.patient_id ?? "")} />
      ))}
      {done.length > 0 && <h3 className="pt-2 text-lg font-bold">{t(u.finished)}</h3>}
      {done.map((r) => (
        <Item key={r.id} h={h} r={r} p={byId.get(r.hospital_visits?.patient_id ?? "")} />
      ))}
    </div>
  );
}

function Item({ h, r, p }: { h: Hospital; r: Row; p: PatientRow | undefined }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [note, setNote] = useState(r.result_note ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState(false);
  const report = r.kind !== "pharmacy";
  const finish = useMutation({
    mutationFn: async () => {
      let path = r.result_path;
      if (file) {
        const ext =
          file.type === "application/pdf"
            ? "pdf"
            : (file.type.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
        path = `${h.id}/${r.id}/${Date.now()}.${ext}`;
        const up = await hdb()
          .storage.from("hospital-files")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (up.error) throw up.error;
      }
      const { error } = await hdb()
        .from("hospital_orders")
        .update({ status: "done", result_note: note.trim() || null, result_path: path })
        .eq("id", r.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(false);
      setFile(null);
      void qc.invalidateQueries({ queryKey: ["hd-work", h.id, r.kind] });
    },
    onError: () => setErr(true),
  });
  async function openReport(share: boolean) {
    if (!r.result_path) return;
    const s = await hdb().storage.from("hospital-files").createSignedUrl(r.result_path, 60);
    if (s.error || !s.data) return setErr(true);
    if (!share) return void window.open(s.data.signedUrl, "_blank", "noopener,noreferrer");
    const blob = await (await fetch(s.data.signedUrl)).blob();
    const f = new File([blob], `${r.item}.${r.result_path.split(".").pop()}`, { type: blob.type });
    const text = `${h.name}\n${r.item}${note ? `: ${note}` : ""}`;
    try {
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], text });
      else await navigator.share({ text });
    } catch {
      /* cancelled */
    }
  }
  return (
    <article
      className={`space-y-2 rounded-xl border-2 p-3 ${r.status === "done" ? "opacity-80" : "border-primary"}`}
    >
      <p className="font-bold">
        {r.item}
        {r.qty ? ` × ${r.qty}` : ""}{" "}
        <span className="font-normal text-muted-foreground">
          · {t(u.token)} {r.hospital_visits?.token} · {patientLabel(p)}
        </span>
      </p>
      {r.status === "ordered" ? (
        <>
          {report && (
            <>
              <input
                className={input}
                value={note}
                maxLength={2000}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t(u.resultNote)}
                aria-label={t(u.resultNote)}
              />
              <p className="text-sm font-semibold">
                {t(u.attach)}
                {file ? `: ${file.name}` : ""}
              </p>
              <UploadChoices onFiles={(fs) => setFile(fs[0] ?? null)} />
            </>
          )}
          <button
            type="button"
            disabled={finish.isPending}
            onClick={() => finish.mutate()}
            className={`${primary} w-full min-h-12`}
          >
            {t(report ? u.markDone : u.dispensed)}
          </button>
        </>
      ) : (
        <>
          {r.result_note && <p>{r.result_note}</p>}
          {r.result_path && (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => void openReport(false)} className={outline}>
                {t(u.viewReport)}
              </button>
              <button type="button" onClick={() => void openReport(true)} className={outline}>
                {t(u.shareReport)}
              </button>
            </div>
          )}
        </>
      )}
      {err && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {t(u.failed)}
        </p>
      )}
    </article>
  );
}
