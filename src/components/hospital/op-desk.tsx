import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { parsePatient } from "@/lib/patient-say";
import { shareText } from "@/lib/share-text";
import { appPointerText } from "@/lib/app-pointer";
import {
  medicineLine,
  parseMedicines,
  prescriptionText,
  splitTests,
  ui as u,
  type VisitStatus,
} from "@/lib/hospital-desk";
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
  type Dept,
  type Hospital,
  type Order,
  type PatientRow,
  type Visit,
} from "./shared";

export function usePatients(h: Hospital) {
  return useQuery({
    queryKey: ["hd-patients", h.id],
    queryFn: async () => {
      const { data, error } = await hdb()
        .from("patient_register")
        .select("id, name, age, sex, phone")
        .eq("business_id", h.id)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return (data ?? []) as PatientRow[];
    },
  });
}

/** OP / Emergency: give tokens from the patient register, see today's queue, write the consultation. */
export function OpDesk({
  h,
  depts,
  me,
  myDeptIds,
}: {
  h: Hospital;
  depts: Dept[];
  me: string;
  myDeptIds: string[];
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const desks = depts.filter(
    (d) => (d.kind === "op" || d.kind === "emergency") && (h.manager || myDeptIds.includes(d.id)),
  );
  const [deptId, setDeptId] = useState<string>("");
  const dept = desks.find((d) => d.id === deptId) ?? desks[0];
  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [nn, setNn] = useState({ name: "", age: "", sex: "" });
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState(false);
  const { lang: sayLang } = useLang();
  // Say "Ravi Kumar 45 male" → name, age and sex filled in; the consent tick and the Token tap stay with the person.
  const hear = useListen(sayLang === "te" ? "te" : "en", (said) => {
    if (!said) return;
    const x = parsePatient(said);
    setNn({ name: x.name, age: x.age, sex: x.sex });
  });
  const today = todayIST();
  const patients = usePatients(h);
  const queue = useQuery({
    queryKey: ["hd-queue", dept?.id, today],
    enabled: !!dept,
    queryFn: async () => {
      const { data, error } = await hdb()
        .from("hospital_visits")
        .select(VISIT_COLS)
        .eq("department_id", dept!.id)
        .eq("visit_date", today)
        .order("token");
      if (error) throw error;
      return (data ?? []) as Visit[];
    },
  });
  const give = useMutation({
    mutationFn: async (patientId: string | null) => {
      let pid = patientId;
      if (!pid) {
        const age = nn.age.trim() ? Number(nn.age) : null;
        const { data, error } = await hdb()
          .from("patient_register")
          .insert({ business_id: h.id, name: nn.name.trim() || null, age, sex: nn.sex || null })
          .select("id")
          .single();
        if (error) throw error;
        pid = (data as { id: string }).id;
      }
      const { data, error } = await hdb()
        .from("hospital_visits")
        .insert({ business_id: h.id, department_id: dept!.id, patient_id: pid })
        .select("id")
        .single();
      if (error) throw error;
      return (data as { id: string }).id;
    },
    onSuccess: (id) => {
      setErr(false);
      setNn({ name: "", age: "", sex: "" });
      setConsent(false);
      setQ("");
      void qc.invalidateQueries({ queryKey: ["hd-queue"] });
      void qc.invalidateQueries({ queryKey: ["hd-patients", h.id] });
      setOpenId(id);
    },
    onError: () => setErr(true),
  });
  const found = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return (patients.data ?? [])
      .filter((p) => (p.name ?? "").toLowerCase().includes(s) || (p.phone ?? "").includes(s))
      .slice(0, 8);
  }, [q, patients.data]);

  if (!desks.length) return <p className="rounded-lg bg-secondary p-3">{t(u.noDept)}</p>;
  if (patients.isLoading) return <Loading />;
  if (patients.error) return <LoadFailed onRetry={() => patients.refetch()} />;
  const byId = new Map((patients.data ?? []).map((p) => [p.id, p]));
  const open = queue.data?.find((v) => v.id === openId);
  return (
    <div className="space-y-4">
      {desks.length > 1 && (
        <label className="block space-y-1">
          <span className="font-semibold">{t(u.department)}</span>
          <select
            className={input}
            value={dept?.id}
            onChange={(e) => {
              setDeptId(e.target.value);
              setOpenId(null);
            }}
          >
            {desks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {open ? (
        <Consultation
          h={h}
          v={open}
          patient={byId.get(open.patient_id)}
          depts={depts}
          me={me}
          onClose={() => setOpenId(null)}
        />
      ) : (
        <>
          <section className="space-y-2 rounded-xl border-2 border-primary p-3">
            <h3 className="text-lg font-bold">{t(u.newVisit)}</h3>
            <input
              className={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t(u.pickPatient)}
              aria-label={t(u.pickPatient)}
            />
            {found.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={give.isPending}
                onClick={() => give.mutate(p.id)}
                className={`${outline} w-full justify-between`}
              >
                <span>{patientLabel(p)}</span> <span>{t(u.giveToken)} →</span>
              </button>
            ))}
            <p className="pt-2 font-semibold">{t(u.quickPatient)}</p>
            <button type="button" onClick={hear.listening ? hear.stop : hear.listen}
              className={`${outline} w-full min-h-12 ${hear.listening ? "bg-primary text-primary-foreground" : ""}`}>
              🎤 {t({ en: "Say name, age, male/female", te: "పేరు, వయసు, మగ/ఆడ చెప్పండి" })}
            </button>
            <OnlineAsk v={hear} />
            <div className="grid grid-cols-3 gap-2">
              <input
                className={`${input} col-span-3`}
                value={nn.name}
                maxLength={120}
                onChange={(e) => setNn({ ...nn, name: e.target.value })}
                placeholder={t(u.name)}
                aria-label={t(u.name)}
              />
              <input
                className={input}
                value={nn.age}
                inputMode="numeric"
                onChange={(e) =>
                  setNn({ ...nn, age: e.target.value.replace(/\D/g, "").slice(0, 3) })
                }
                placeholder={t(u.age)}
                aria-label={t(u.age)}
              />
              <select
                className={`${input} col-span-2`}
                value={nn.sex}
                onChange={(e) => setNn({ ...nn, sex: e.target.value })}
                aria-label="sex"
              >
                <option value="">—</option>
                <option value="male">{t(u.male)}</option>
                <option value="female">{t(u.female)}</option>
                <option value="other">{t(u.other)}</option>
              </select>
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />{" "}
              {t(u.consent)}
            </label>
            <button
              type="button"
              disabled={give.isPending || !consent || (!nn.name.trim() && !nn.age)}
              onClick={() => give.mutate(null)}
              className={`${primary} w-full min-h-12`}
            >
              {t(u.giveToken)}
            </button>
          </section>
          <section className="space-y-2">
            <h3 className="text-lg font-bold">
              {t(u.today)} · {dept?.name}
            </h3>
            {queue.isLoading ? (
              <Loading />
            ) : queue.error ? (
              <LoadFailed onRetry={() => queue.refetch()} />
            ) : (
              <ul className="space-y-2">
                {(queue.data ?? []).length === 0 && (
                  <li className="text-muted-foreground">{t(u.nothing)}</li>
                )}
                {(queue.data ?? []).map((v) => (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => setOpenId(v.id)}
                      className="flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border-2 p-3 text-left"
                    >
                      <span className="text-2xl font-bold text-primary">{v.token}</span>
                      <span className="min-w-0 flex-1">{patientLabel(byId.get(v.patient_id))}</span>
                      <span className="rounded-full bg-secondary px-2 text-sm">
                        {t(u[v.status])}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      {err && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 font-semibold text-destructive">
          {t(u.failed)}
        </p>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  rows = 2,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  hint?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="flex items-center justify-between gap-2 font-semibold">
        {label} <MicButton onText={(s) => onChange(addSaid(value, s))} />
      </span>
      <textarea
        className={`${input} py-2`}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={hint}
      />
    </label>
  );
}

/** One patient's consultation: voice fields, medicines → Pharmacy, tests → Lab/Radiology, prescription to WhatsApp. */
function Consultation({
  h,
  v,
  patient,
  depts,
  me,
  onClose,
}: {
  h: Hospital;
  v: Visit;
  patient: PatientRow | undefined;
  depts: Dept[];
  me: string;
  onClose: () => void;
}) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState({
    complaints: v.complaints ?? "",
    diagnosis: v.diagnosis ?? "",
    advice: v.advice ?? "",
    meds: v.medicines.map(medicineLine).join("\n"),
    tests: "",
    follow_up: v.follow_up ?? "",
  });
  const [msg, setMsg] = useState<"saved" | "failed" | null>(null);
  const wards = depts.filter((d) => d.kind === "ip");
  const [ward, setWard] = useState(wards[0]?.id ?? "");
  const [bed, setBed] = useState("");
  const orders = useQuery({
    queryKey: ["hd-orders", v.id],
    queryFn: async () => {
      const { data, error } = await hdb()
        .from("hospital_orders")
        .select(
          "id, visit_id, kind, item, qty, status, result_note, result_path, done_at, created_at",
        )
        .eq("visit_id", v.id)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as Order[];
    },
  });
  const save = useMutation({
    mutationFn: async (status: VisitStatus) => {
      const medicines = parseMedicines(f.meds);
      const { error } = await hdb()
        .from("hospital_visits")
        .update({
          doctor_id: v.doctor_id ?? me,
          complaints: f.complaints.trim() || null,
          diagnosis: f.diagnosis.trim() || null,
          advice: f.advice.trim() || null,
          medicines,
          follow_up: f.follow_up || null,
          status,
        })
        .eq("id", v.id);
      if (error) throw error;
      // New orders only: the same test or medicine is not sent twice.
      const have = new Set((orders.data ?? []).map((o) => `${o.kind}|${o.item.toLowerCase()}`));
      const rows = [
        ...splitTests(f.tests).map((x) => ({ visit_id: v.id, kind: x.kind, item: x.item })),
        ...medicines.map((m) => ({
          visit_id: v.id,
          kind: "pharmacy",
          item: [m.name, m.dose, m.days ? `${m.days}d` : ""]
            .filter(Boolean)
            .join(" ")
            .slice(0, 120),
          qty: m.qty ? Math.min(1000, Number(m.qty)) || null : null,
        })),
      ].filter((r) => !have.has(`${r.kind}|${r.item.toLowerCase()}`));
      if (rows.length) {
        const r = await hdb().from("hospital_orders").insert(rows);
        if (r.error) throw r.error;
      }
    },
    onSuccess: () => {
      setMsg("saved");
      setF((cur) => ({ ...cur, tests: "" }));
      void qc.invalidateQueries({ queryKey: ["hd-queue"] });
      void qc.invalidateQueries({ queryKey: ["hd-orders", v.id] });
    },
    onError: () => setMsg("failed"),
  });
  const admit = useMutation({
    mutationFn: async () => {
      const { error } = await hdb()
        .from("hospital_visits")
        .update({
          department_id: ward,
          bed: bed.trim() || null,
          status: "admitted",
          doctor_id: v.doctor_id ?? me,
        })
        .eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["hd-queue"] });
      void qc.invalidateQueries({ queryKey: ["hd-ip"] });
      onClose();
    },
    onError: () => setMsg("failed"),
  });
  const tests = (orders.data ?? []).filter((o) => o.kind !== "pharmacy").map((o) => o.item);
  const rxText = () =>
    prescriptionText(
      h.name,
      patient ?? { name: null, age: null, sex: null },
      {
        token: v.token,
        visit_date: v.visit_date,
        complaints: f.complaints || null,
        diagnosis: f.diagnosis || null,
        advice: f.advice || null,
        medicines: parseMedicines(f.meds),
        follow_up: f.follow_up || null,
      },
      [...tests, ...splitTests(f.tests).map((x) => x.item)],
      lang === "te" ? "te" : "en",
    );
  return (
    <section className="space-y-3 rounded-xl border-2 border-primary p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-bold text-primary">
          {t(u.token)} {v.token} · {patientLabel(patient)}
        </h3>
        <button type="button" onClick={onClose} className={outline}>
          {t(u.close)}
        </button>
      </div>
      <Field
        label={t(u.complaints)}
        value={f.complaints}
        onChange={(x) => setF({ ...f, complaints: x })}
      />
      <Field
        label={t(u.diagnosis)}
        value={f.diagnosis}
        onChange={(x) => setF({ ...f, diagnosis: x })}
        rows={1}
      />
      <Field
        label={t(u.medicines)}
        value={f.meds}
        onChange={(x) => setF({ ...f, meds: x })}
        rows={4}
        hint={t(u.medHint)}
      />
      <Field
        label={t(u.tests)}
        value={f.tests}
        onChange={(x) => setF({ ...f, tests: x })}
        rows={1}
        hint={t(u.testHint)}
      />
      {tests.length > 0 && <p className="text-sm">✓ {tests.join(", ")}</p>}
      <Field label={t(u.advice)} value={f.advice} onChange={(x) => setF({ ...f, advice: x })} />
      <label className="block space-y-1">
        <span className="font-semibold">{t(u.followUp)}</span>
        <input
          type="date"
          className={input}
          value={f.follow_up}
          min={todayIST()}
          onChange={(e) => setF({ ...f, follow_up: e.target.value })}
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate("done")}
          className={`${primary} min-h-14 text-lg`}
        >
          {t(u.save)}
        </button>
        <button
          type="button"
          onClick={() => void shareText(appPointerText(lang === "te" ? "te" : "en", lang === "te" ? "ప్రిస్క్రిప్షన్ సిద్ధం" : "Prescription ready", v.token ? `${t(u.token)} ${v.token}` : null, window.location.origin, "/my-records"))}
          className={`${outline} min-h-14`}
        >
          {t(u.sendRx)}
        </button>
      </div>
      {wards.length > 0 && v.status !== "admitted" && (
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-secondary p-2">
          <select
            className={input}
            value={ward}
            onChange={(e) => setWard(e.target.value)}
            aria-label={t(u.ward)}
          >
            {wards.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            className={input}
            value={bed}
            maxLength={40}
            onChange={(e) => setBed(e.target.value)}
            placeholder={t(u.bed)}
            aria-label={t(u.bed)}
          />
          <button
            type="button"
            disabled={admit.isPending || !ward}
            onClick={() => admit.mutate()}
            className={outline}
          >
            {t(u.admit)}
          </button>
        </div>
      )}
      {msg && (
        <p
          role="status"
          className={`rounded-lg p-3 font-semibold ${msg === "saved" ? "bg-secondary" : "bg-destructive/10 text-destructive"}`}
        >
          {t(msg === "saved" ? u.saved : u.failed)}
        </p>
      )}
    </section>
  );
}
