import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { textMatches, snippet } from "@/lib/vault-core";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import {
  asKind,
  checkFile,
  fileFromText,
  joinLink,
  kindText,
  KINDS,
  matchesPatient,
  readableOnPhone,
  VAULT_BUSINESS_KINDS,
  vaultPath,
  vaultUi,
  type VaultKind,
} from "@/lib/customer-vault";

const BUCKET = "shop-patient-files";
const URL_SECONDS = 60;

// Universal customer vault (7 Nov 2026): chemist, distributor, hospital and clinic keep their customers' files.
// Built from the prepared chemist patient vault; data rules in supabase/AGENTS.md (shop_patient_files).
export const Route = createFileRoute("/_authenticated/customer-vault")({
  head: () => ({
    meta: [
      { title: "Customer vault — Rx Fingertip" },
      { name: "description", content: "Your business's private store for customer files, searchable by the words in them." },
    ],
  }),
  component: ShopVaultPage,
});

type Patient = {
  patient_id: string;
  patient_name: string;
  patient_phone: string | null;
  status: string;
  joined_at: string;
  file_count: number;
  shared_count: number;
};

function ShopVaultPage() {
  const { t } = useLang();
  const mine = useMyShops();
  const chemists = (mine.data ?? []).filter((s) => (VAULT_BUSINESS_KINDS as readonly string[]).includes(s.businesses?.kind ?? ""));
  const [pick, setPick] = useState("");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const biz = chemists.find((s) => s.business_id === pick) ?? chemists[0];
  const isAdmin = biz?.role === "owner" || biz?.role === "admin";

  const patients = useQuery({
    queryKey: ["shop-vault-patients", biz?.business_id],
    enabled: !!biz,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_shop_patients", {
        p_business: biz!.business_id,
      });
      if (error) throw error;
      return (data ?? []) as Patient[];
    },
  });
  // Words inside files: this business's file rows (RLS: members only) whose title or phone-read text matches.
  const inFiles = useQuery({
    queryKey: ["vault-text-search", biz?.business_id, q.trim().toLowerCase()],
    enabled: !!biz && q.trim().length >= 3,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_patient_files")
        .select("patient_id, title, ocr_text")
        .eq("business_id", biz!.business_id)
        .limit(1000);
      if (error) throw error;
      return (data ?? []).filter((f) => textMatches(q, f.title, f.ocr_text));
    },
  });
  const hitPatients = new Set((inFiles.data ?? []).map((f) => f.patient_id));
  const shown = (patients.data ?? []).filter(
    (x) => matchesPatient(q, x.patient_name, x.patient_phone) || hitPatients.has(x.patient_id),
  );

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(vaultUi.title)}</h1>
        <p className="text-muted-foreground">{t(vaultUi.intro)}</p>
        {mine.isPending && <Loading />}
        {mine.error && <LoadFailed onRetry={() => mine.refetch()} />}
        {mine.data && !biz && <NotMember message={vaultUi.noBusiness} />}
        {biz && (
          <>
            <ShopPicker
              list={chemists}
              value={biz.business_id}
              onChange={(v) => {
                setPick(v);
                setOpenId(null);
              }}
            />
            {isAdmin && <JoinCode business={biz.business_id} />}
            {patients.isPending && <Loading />}
            {patients.error && <LoadFailed onRetry={() => patients.refetch()} />}
            {patients.data && patients.data.length === 0 && (
              <p role="status" className="rounded-lg bg-secondary p-3">
                {t(vaultUi.noPatients)}
              </p>
            )}
            {patients.data && patients.data.length > 0 && (
              <>
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t(vaultUi.search)}
                  aria-label={t(vaultUi.search)}
                  className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 text-lg"
                />
                <ul className="space-y-3">
                  {shown.map((x) => (
                    <li key={x.patient_id} className="rounded-xl border-2 border-border p-3">
                      <button
                        type="button"
                        onClick={() => setOpenId(openId === x.patient_id ? null : x.patient_id)}
                        aria-expanded={openId === x.patient_id}
                        className="flex min-h-12 w-full items-center justify-between gap-3 text-left"
                      >
                        <span>
                          <span className="block text-lg font-bold">
                            {x.status === "active" ? x.patient_name || "—" : t(vaultUi.left)}
                          </span>
                          {x.patient_phone && (
                            <span className="block text-muted-foreground">{x.patient_phone}</span>
                          )}
                          {hitPatients.has(x.patient_id) && !matchesPatient(q, x.patient_name, x.patient_phone) && (
                            <span className="block text-sm font-semibold text-primary">{t(vaultUi.foundInFile)}</span>
                          )}
                          <span className="block text-sm text-muted-foreground">
                            {t(vaultUi.joined)} {new Date(x.joined_at).toLocaleDateString("en-IN")}{" "}
                            · {t(vaultUi.files)}: {x.file_count} · {t(vaultUi.shared)}:{" "}
                            {x.shared_count}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-lg bg-primary px-3 py-2 font-bold text-primary-foreground">
                          {openId === x.patient_id ? t(vaultUi.hide) : t(vaultUi.open)}
                        </span>
                      </button>
                      {openId === x.patient_id && (
                        <PatientFiles business={biz.business_id} patient={x} isAdmin={isAdmin} query={q} />
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}

function PatientFiles({
  business,
  patient,
  isAdmin,
  query,
}: {
  business: string;
  patient: Patient;
  isAdmin: boolean;
  query: string;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  const files = useQuery({
    queryKey: ["shop-vault-files", business, patient.patient_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_patient_files")
        .select("id, title, kind, file_path, created_at, doc_date, ocr_text")
        .eq("business_id", business)
        .eq("patient_id", patient.patient_id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["shop-vault-files", business, patient.patient_id] });
    qc.invalidateQueries({ queryKey: ["shop-vault-patients", business] });
  };

  async function openFile(path: string) {
    const w = window.open("", "_blank");
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, URL_SECONDS);
    if (!data?.signedUrl) {
      w?.close();
      setMsg(vaultUi.openFailed);
      return;
    }
    if (w) {
      w.opener = null;
      w.location.href = data.signedUrl;
    } else window.location.href = data.signedUrl;
  }

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data: path, error } = await supabase.rpc("delete_shop_patient_file", { p_id: id });
      if (error) throw error;
      if (path) await supabase.storage.from(BUCKET).remove([path]);
    },
    onSuccess: refresh,
    onError: () => setMsg(vaultUi.failed),
  });

  return (
    <div className="mt-3 space-y-3 border-t pt-3">
      {patient.shared_count > 0 && (
        <Link to="/patient-orders" className="block font-semibold text-primary underline">
          {t(vaultUi.seeShared)}
        </Link>
      )}
      {files.isPending && <Loading />}
      {files.error && <LoadFailed onRetry={() => files.refetch()} />}
      {files.data && files.data.length === 0 && <p>{t(vaultUi.noFiles)}</p>}
      {files.data && files.data.length > 0 && (
        <ul className="space-y-2">
          {files.data.map((f) => (
            <li
              key={f.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary p-2"
            >
              <span>
                <span className="block font-semibold">{f.title}</span>
                <span className="text-sm text-muted-foreground">
                  {t(kindText[asKind(f.kind)])}{" "}
                  · {new Date(f.doc_date ?? f.created_at).toLocaleDateString("en-IN")}
                </span>
                {query.trim().length >= 3 && textMatches(query, f.ocr_text) && (
                  <span className="block break-words text-sm italic">{snippet(f.ocr_text, query)}</span>
                )}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openFile(f.file_path)}
                  className="min-h-11 rounded-lg bg-primary px-3 font-bold text-primary-foreground"
                >
                  {t(vaultUi.open)}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(t(vaultUi.confirmRemove))) remove.mutate(f.id);
                    }}
                    className="min-h-11 rounded-lg border-2 border-destructive px-3 font-bold text-destructive"
                  >
                    {t(vaultUi.remove)}
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {patient.status === "active" ? (
        <AddFile business={business} patient={patient.patient_id} onDone={refresh} />
      ) : (
        <p role="note" className="text-sm">
          {t(vaultUi.notJoined)}
        </p>
      )}
      {msg && (
        <p role="alert" className="font-semibold text-destructive">
          {t(msg)}
        </p>
      )}
    </div>
  );
}

function AddFile({
  business,
  patient,
  onDone,
}: {
  business: string;
  patient: string;
  onDone: () => void;
}) {
  const { t, lang } = useLang();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<VaultKind>("prescription");
  const [docDate, setDocDate] = useState("");
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [readMsg, setReadMsg] = useState<{ en: string; te: string } | null>(null);
  const [file, setFile] = useState<File | null>(null);

  // Reads the photo ON THIS PHONE (Tesseract, loaded only when needed) and pre-fills empty details.
  async function pickFile(f: File | null) {
    setFile(f);
    setText("");
    setReadMsg(null);
    if (!f || checkFile(f) || !readableOnPhone(f.type)) return;
    setReading(true);
    try {
      const { recognizeCapturePhotosLocally } = await import("@/lib/chemist-photo-ocr");
      const pages = await recognizeCapturePhotosLocally(
        [{ side: "front", name: f.name, type: f.type, path: "local", size: f.size }],
        async () => f,
      );
      const raw = pages.map((pg) => pg.text).join("\n");
      const got = fileFromText(raw, lang === "te" ? "te" : "en");
      if (!got.text) { setReadMsg(vaultUi.readNone); return; }
      setText(got.text);
      setKind(got.kind);
      if (got.docDate) setDocDate((d) => d || got.docDate!);
      setTitle((cur) => cur.trim() || got.title);
      setReadMsg(vaultUi.readDone);
    } catch {
      setReadMsg(vaultUi.readNone);
    } finally {
      setReading(false);
    }
  }
  const [inputKey, setInputKey] = useState(0);
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error("needName");
      if (!file) throw new Error("badType");
      const bad = checkFile(file);
      if (bad) throw new Error(bad);
      const path = vaultPath(business, patient, file.type, crypto.randomUUID());
      const up = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw up.error;
      const { error } = await supabase.rpc("add_shop_patient_file", {
        p_business: business,
        p_patient: patient,
        p_title: title.trim(),
        p_kind: kind,
        p_file_path: path,
        p_doc_date: docDate || null,
        p_ocr_text: text || null,
      });
      if (error) {
        await supabase.storage.from(BUCKET).remove([path]);
        throw error;
      }
    },
    onSuccess: () => {
      setTitle("");
      setDocDate("");
      setText("");
      setReadMsg(null);
      setFile(null);
      setInputKey((k) => k + 1);
      setMsg(vaultUi.saved);
      onDone();
    },
    onError: (e: Error) => {
      const k = e.message as keyof typeof vaultUi;
      setMsg(
        k === "needName" || k === "tooBig" || k === "badType"
          ? vaultUi[k]
          : e.message?.includes("patient_not_joined")
            ? vaultUi.notJoined
            : vaultUi.failed,
      );
    },
  });

  return (
    <form
      className="space-y-2 rounded-lg border-2 border-dashed border-border p-3"
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        save.mutate();
      }}
    >
      <p className="font-bold">{t(vaultUi.addTitle)}</p>
      <input
        value={title}
        maxLength={120}
        onChange={(e) => setTitle(e.target.value)}
        aria-label={t(vaultUi.fileName)}
        placeholder={t(vaultUi.fileName)}
        className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3"
      />
      <select
        value={kind}
        onChange={(e) => setKind(e.target.value as VaultKind)}
        aria-label={t(vaultUi.kind)}
        className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3"
      >
        {KINDS.map((k) => (
          <option key={k} value={k}>
            {t(kindText[k])}
          </option>
        ))}
      </select>
      <label className="block">
        <span className="mb-1 block text-sm">{t(vaultUi.pick)}</span>
        <input
          key={inputKey}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
          onChange={(e) => void pickFile(e.target.files?.[0] ?? null)}
          className="block w-full"
        />
      </label>
      <p className="text-xs text-muted-foreground">{t(vaultUi.readPrivacy)}</p>
      {reading && <p role="status" className="font-semibold">{t(vaultUi.reading)}</p>}
      {readMsg && !reading && <p role="status" className="text-sm">{t(readMsg)}</p>}
      <label className="block">
        <span className="mb-1 block text-sm">{t(vaultUi.docDate)}</span>
        <input type="date" value={docDate} onChange={(e) => setDocDate(e.target.value)}
          className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" />
      </label>
      {text && (
        <details className="rounded-lg bg-secondary p-2 text-sm">
          <summary className="min-h-11 cursor-pointer font-semibold">{t(vaultUi.textFound)}</summary>
          <p className="whitespace-pre-wrap break-words">{text.slice(0, 1500)}</p>
        </details>
      )}
      <button
        type="submit"
        disabled={save.isPending || reading}
        className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
      >
        {save.isPending ? t(vaultUi.saving) : t(vaultUi.save)}
      </button>
      {msg && (
        <p role="status" className="font-semibold">
          {t(msg)}
        </p>
      )}
    </form>
  );
}

/** Owner/admin: the business's customer join code and link (the existing public /join page). */
function JoinCode({ business }: { business: string }) {
  const { t } = useLang();
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState(false);
  async function show() {
    setErr(false);
    const { data, error } = await supabase.rpc("shop_join_code", { p_business: business });
    if (error || typeof data !== "string") { setErr(true); return; }
    setCode(data);
  }
  const link = code ? joinLink(window.location.origin, code) : "";
  return (
    <section className="space-y-2 rounded-xl border-2 border-dashed border-primary p-3">
      <h2 className="font-bold">{t(vaultUi.codeTitle)}</h2>
      <p className="text-sm">{t(vaultUi.codeHelp)}</p>
      {!code ? (
        <button type="button" onClick={() => void show()} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary">
          {t(vaultUi.showCode)}
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-center font-mono text-3xl font-bold tracking-widest">{code}</p>
          <p className="break-all text-sm">{link}</p>
          <button type="button" className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground"
            onClick={() => { void navigator.clipboard?.writeText(link).then(() => setCopied(true), () => undefined); }}>
            {copied ? t(vaultUi.copied) : t(vaultUi.copy)}
          </button>
        </div>
      )}
      {err && <p role="alert" className="text-sm text-destructive">{t(vaultUi.codeOwnerOnly)}</p>}
    </section>
  );
}
