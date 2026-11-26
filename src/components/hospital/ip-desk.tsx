import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { appPointerText } from "@/lib/app-pointer";
import { dischargePrompt, followUpText, ui as u } from "@/lib/hospital-desk";
import {
  addSaid,
  hdb,
  input,
  MicButton,
  outline,
  patientLabel,
  primary,
  todayIST,
  VISIT_COLS,
  type Hospital,
  type PatientRow,
  type Visit,
} from "./shared";
import { usePatients } from "./op-desk";

/** IP: admitted patients with bed, ward notes, discharge summary (Meta AI draft, doctor checks). */
export function IpDesk({ h }: { h: Hospital }) {
  const { t } = useLang();
  const patients = usePatients(h);
  const rows = useQuery({
    queryKey: ["hd-ip", h.id],
    queryFn: async () => {
      const { data, error } = await hdb()
        .from("hospital_visits")
        .select(VISIT_COLS)
        .eq("business_id", h.id)
        .eq("status", "admitted")
        .order("admitted_at");
      if (error) throw error;
      return (data ?? []) as Visit[];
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
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold">{t(u.admittedList)}</h3>
      {(rows.data ?? []).length === 0 && <p className="text-muted-foreground">{t(u.nothing)}</p>}
      {(rows.data ?? []).map((v) => (
        <Admitted key={v.id} h={h} v={v} p={byId.get(v.patient_id)} />
      ))}
    </div>
  );
}

function Admitted({ h, v, p }: { h: Hospital; v: Visit; p: PatientRow | undefined }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [summary, setSummary] = useState(v.discharge_summary ?? "");
  const [err, setErr] = useState(false);
  const run = useMutation({
    mutationFn: async (patch: Record<string, unknown>) => {
      const { error } = await hdb().from("hospital_visits").update(patch).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(false);
      setNote("");
      void qc.invalidateQueries({ queryKey: ["hd-ip", h.id] });
    },
    onError: () => setErr(true),
  });
  const L = lang === "te" ? "te" : "en";
  return (
    <details className="group rounded-xl border-2 p-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-bold">
        <span>
          {v.bed ? `${t(u.bed)} ${v.bed} · ` : ""}
          {patientLabel(p)}
        </span>
        <span className="text-sm font-normal text-muted-foreground">{v.diagnosis ?? ""}</span>
      </summary>
      <div className="space-y-3 pt-3">
        <ul className="space-y-1 text-sm">
          {v.ip_notes.map((n, i) => (
            <li key={i}>
              <b>{n.at.slice(0, 16).replace("T", " ")}</b> {n.text}
            </li>
          ))}
        </ul>
        <label className="block space-y-1">
          <span className="flex items-center justify-between font-semibold">
            {t(u.addNote)} <MicButton onText={(s) => setNote(addSaid(note, s))} />
          </span>
          <textarea
            className={`${input} py-2`}
            rows={2}
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={!note.trim() || run.isPending}
          onClick={() =>
            run.mutate({
              ip_notes: [...v.ip_notes, { at: new Date().toISOString(), text: note.trim() }],
            })
          }
          className={`${outline} w-full`}
        >
          {t(u.addNote)}
        </button>
        <button
          type="button"
          onClick={() => void shareText(dischargePrompt(v, L))}
          className={`${outline} w-full`}
        >
          {t(u.draftSummary)}
        </button>
        <label className="block space-y-1">
          <span className="font-semibold">{t(u.summary)}</span>
          <textarea
            className={`${input} py-2`}
            rows={6}
            value={summary}
            maxLength={8000}
            onChange={(e) => setSummary(e.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!summary.trim()}
            onClick={() =>
              void shareText(
                `${appPointerText(L, L === "te" ? "డిశ్చార్జ్ సారాంశం" : "Discharge summary", h.name, window.location.origin, "/my-records")}${v.follow_up ? `\n\n${followUpText(h.name, p?.name ?? null, v.follow_up, L)}` : ""}`,
              )
            }
            className={outline}
          >
            {t(u.sendSummary)}
          </button>
          <button
            type="button"
            disabled={run.isPending || !summary.trim()}
            onClick={() => run.mutate({ discharge_summary: summary.trim(), status: "discharged" })}
            className={primary}
          >
            {t(u.discharge)}
          </button>
        </div>
        {err && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {t(u.failed)}
          </p>
        )}
      </div>
    </details>
  );
}

/** Follow-ups: visits with a follow-up date from today, with an SMS reminder (Rule 00: no WhatsApp). */
export function FollowUps({ h }: { h: Hospital }) {
  const { t, lang } = useLang();
  const patients = usePatients(h);
  const rows = useQuery({
    queryKey: ["hd-follow", h.id],
    queryFn: async () => {
      const { data, error } = await hdb()
        .from("hospital_visits")
        .select("id, patient_id, follow_up, diagnosis")
        .eq("business_id", h.id)
        .gte("follow_up", todayIST())
        .order("follow_up")
        .limit(300);
      if (error) throw error;
      return (data ?? []) as Pick<Visit, "id" | "patient_id" | "follow_up" | "diagnosis">[];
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
  return (
    <div className="space-y-2">
      <h3 className="text-lg font-bold">{t(u.dueFollowUps)}</h3>
      {(rows.data ?? []).length === 0 && <p className="text-muted-foreground">{t(u.nothing)}</p>}
      {(rows.data ?? []).map((v) => {
        const p = byId.get(v.patient_id);
        const text = followUpText(
          h.name,
          p?.name ?? null,
          v.follow_up!,
          lang === "te" ? "te" : "en",
        );
        const phone = (p?.phone ?? "").replace(/\D/g, "");
        return (
          <article
            key={v.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 p-3"
          >
            <span>
              <b>{v.follow_up}</b> · {patientLabel(p)}
              {v.diagnosis ? ` · ${v.diagnosis}` : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                if (phone.length >= 10)
                  window.location.href = `sms:+${phone.length === 10 ? `91${phone}` : phone}?body=${encodeURIComponent(text)}`;
                else void shareText(text);
              }}
              className={outline}
            >
              {t(u.remind)}
            </button>
          </article>
        );
      })}
    </div>
  );
}
