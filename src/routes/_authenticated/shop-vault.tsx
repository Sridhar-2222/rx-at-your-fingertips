import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import {
  checkFile,
  kindText,
  KINDS,
  matchesPatient,
  vaultPath,
  vaultUi,
  type VaultKind,
} from "@/lib/shop-vault-content";

const BUCKET = "shop-patient-files";
const URL_SECONDS = 60;

export const Route = createFileRoute("/_authenticated/shop-vault")({
  head: () => ({
    meta: [
      { title: "Patient vault — Rx Fingertip" },
      { name: "description", content: "Your chemist shop's private store for patient files." },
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
  const chemists = (mine.data ?? []).filter((s) => s.businesses?.kind === "chemist");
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
  const shown = (patients.data ?? []).filter((x) =>
    matchesPatient(q, x.patient_name, x.patient_phone),
  );

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(vaultUi.title)}</h1>
        <p className="text-muted-foreground">{t(vaultUi.intro)}</p>
        {mine.isPending && <Loading />}
        {mine.error && <LoadFailed onRetry={() => mine.refetch()} />}
        {mine.data && !biz && <NotMember message={vaultUi.noChemist} />}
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
            {patients.isPending && <Loading />}
            {patients.error && <LoadFailed onRetry={() => patients.refetch()} />}
            {patients.data && patients.data.length === 0 && (
              <p role="status" className="rounded-lg bg-secondary p-3">
                {t(vaultUi.noPatients)}{" "}
                <Link to="/patient-orders" className="font-semibold text-primary underline">
                  →
                </Link>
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
                        <PatientFiles business={biz.business_id} patient={x} isAdmin={isAdmin} />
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
}: {
  business: string;
  patient: Patient;
  isAdmin: boolean;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  const files = useQuery({
    queryKey: ["shop-vault-files", business, patient.patient_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_patient_files")
        .select("id, title, kind, file_path, created_at")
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
                  {t(kindText[(f.kind as VaultKind) in kindText ? (f.kind as VaultKind) : "other"])}{" "}
                  · {new Date(f.created_at).toLocaleDateString("en-IN")}
                </span>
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
  const { t } = useLang();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<VaultKind>("prescription");
  const [file, setFile] = useState<File | null>(null);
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
      });
      if (error) {
        await supabase.storage.from(BUCKET).remove([path]);
        throw error;
      }
    },
    onSuccess: () => {
      setTitle("");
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
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full"
        />
      </label>
      <button
        type="submit"
        disabled={save.isPending}
        className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground"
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
