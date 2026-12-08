import { DocumentPicker } from "@/components/document-picker";
import { UploadChoices } from "@/components/upload-choices";
import { normalizeUploads } from "@/lib/document-upload";
import { documentUploadUi } from "@/lib/document-upload-content";

import { MedicineSearch } from "@/components/medicine-search";
import {
  confirmedMedicineQuery,
  medicineQuery,
  medicineGoogleUrl,
  medicineSearchUi,
} from "@/lib/medicine-search";
import { createFileRoute, Link } from "@tanstack/react-router";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useMyShops } from "@/hooks/use-my-shops";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import {
  assessQuality,
  canConfirmLine,
  canMarkReviewed,
  combinedSha256,
  parseTranscription,
  RX_FIELDS,
  rxFileOk,
  rxPath,
  rxUi,
  type Quality,
  type RxField,
} from "@/lib/rx-reading";
import { rxAiProblem, rxAiUi, type RxAiAnswer } from "@/lib/rx-ai-read";

export const Route = createFileRoute("/_authenticated/rx-reading")({
  head: () => ({
    meta: [
      { title: "Prescription reading — Rx Fingertip" },
      {
        name: "description",
        content:
          "Store a prescription privately and transcribe it line by line; every line needs a person to confirm it.",
      },
    ],
  }),
  component: RxReadingPage,
});

type Rx = {
  id: string;
  title: string;
  business_id: string | null;
  status: string;
  page_count: number;
  prescriber: string | null;
  rx_date: string | null;
  created_at: string;
};
type Line = {
  id: string;
  line_no: number;
  raw_text: string;
  verify_status: string;
  source: string;
  evidence: { unreadable?: string[] } | null;
} & Record<RxField, string | null>;
type Tx = { en: string; te: string };

const card = "rounded-xl border bg-card p-4 space-y-3";
const btn =
  "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const btn2 = "min-h-11 rounded-lg border-2 border-input px-3 font-bold disabled:opacity-60";
const input = "min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

function RxReadingPage() {
  const { t } = useLang();
  const { session } = useSession();
  const shops = useMyShops();
  const userId = session?.user.id ?? "";
  const chemists = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const [scope, setScope] = useState<string>("me");
  const [open, setOpen] = useState<string | null>(null);
  const businessId = scope === "me" ? null : scope;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(rxUi.title)}</h1>
        <p
          role="note"
          className="rounded-xl border-2 border-accent bg-accent/15 p-3 text-sm font-semibold"
        >
          {t(rxUi.safety)}
        </p>
        <MedicineSearch />
        <label className="block space-y-1">
          <span className="font-semibold">{t(rxUi.scope)}</span>
          <select
            aria-label={t(rxUi.scope)}
            value={scope}
            onChange={(e) => {
              setScope(e.target.value);
              setOpen(null);
            }}
            className={input}
          >
            <option value="me">{t(rxUi.mine)}</option>
            {chemists.map((s) => (
              <option key={s.business_id} value={s.business_id}>
                {t(rxUi.shop)}: {s.businesses?.legal_name}
              </option>
            ))}
          </select>
        </label>
        {open ? (
          <Detail id={open} onBack={() => setOpen(null)} />
        ) : (
          <>
            <NewRx userId={userId} businessId={businessId} onSaved={setOpen} />
            <RxList businessId={businessId} userId={userId} onOpen={setOpen} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

async function qualityOf(f: File): Promise<Quality | null> {
  if (!f.type.startsWith("image/")) return null;
  try {
    const bmp = await createImageBitmap(f);
    const s = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * s)),
      h = Math.max(1, Math.round(bmp.height * s));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const g = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++)
      g[i] = (d[i * 4]! * 0.299 + d[i * 4 + 1]! * 0.587 + d[i * 4 + 2]! * 0.114) | 0;
    // Thresholds are tuned for full-size photos; scale the size check back up.
    const q = assessQuality(g, w, h);
    return {
      ...q,
      issues: q.issues.filter((x) => x !== "small" || Math.min(bmp.width, bmp.height) < 300),
    };
  } catch {
    return null;
  }
}

function NewRx({
  userId,
  businessId,
  onSaved,
}: {
  userId: string;
  businessId: string | null;
  onSaved: (id: string) => void;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState<(Quality | null)[]>([]);
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pick = async (fl: FileList | File[] | null) => {
    const list = normalizeUploads(fl);
    setErr(null);
    if (list.length > 10 || list.some((f) => !rxFileOk(f))) {
      setFiles([]);
      setQuality([]);
      setErr(t(rxUi.badFile));
      return;
    }
    setFiles(list);
    setQuality(await Promise.all(list.map(qualityOf)));
  };
  const m = useMutation({
    mutationFn: async () => {
      const sha = await combinedSha256(await Promise.all(files.map((f) => f.arrayBuffer())));
      const ins = await supabase
        .from("prescriptions")
        .insert({
          title: title.trim(),
          business_id: businessId,
          consent_at: new Date().toISOString(),
          file_sha256: sha,
          page_count: files.length,
        })
        .select("id")
        .single();
      if (ins.error) throw ins.error;
      const id = ins.data.id as string;
      for (let i = 0; i < files.length; i++) {
        const f = await compressImage(files[i]!, DOCUMENT); // after the duplicate check, which hashes the original
        const path = rxPath({ businessId, userId }, id, i + 1, f.type);
        const up = await supabase.storage.from("rx-scans").upload(path, f, { contentType: f.type });
        if (up.error) throw up.error;
        const pg = await supabase
          .from("prescription_pages")
          .insert({ prescription_id: id, page_no: i + 1, file_path: path, mime_type: f.type });
        if (pg.error) throw pg.error;
      }
      return id;
    },
    onSuccess: (id) => {
      setTitle("");
      setFiles([]);
      setQuality([]);
      setConsent(false);
      qc.invalidateQueries({ queryKey: ["rx-list"] });
      onSaved(id);
    },
    onError: (e) =>
      setErr(t((e as { code?: string }).code === "23505" ? rxUi.duplicate : rxUi.failed)),
  });
  const ready = title.trim().length >= 1 && title.trim().length <= 120 && files.length > 0;
  return (
    <form
      className={card}
      onSubmit={(e) => {
        e.preventDefault();
        setErr(null);
        if (!consent) {
          setErr(t(rxUi.needConsent));
          return;
        }
        if (ready) m.mutate();
      }}
      noValidate
      aria-label={t(rxUi.upload)}
    >
      <label className="block space-y-1">
        <span className="font-semibold">{t(rxUi.name)}</span>
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          className={input}
        />
      </label>
      <p className="font-semibold">{t(rxUi.pages)}</p>
      <UploadChoices multiple onFiles={(files) => void pick(files)} />
      <p className="text-sm text-muted-foreground">{t(rxUi.tips)}</p>
      {quality.length > 0 && (
        <ul className="space-y-1 text-sm" aria-live="polite">
          {quality.map((q, i) => (
            <li key={i}>
              {t(rxUi.page)} {i + 1}:{" "}
              {q === null
                ? "PDF"
                : q.issues.length === 0
                  ? `✓ ${t(rxUi.q_ok)}`
                  : q.issues.map((x) => `⚠ ${t(rxUi[`q_${x}`])}`).join(" · ")}
            </li>
          ))}
        </ul>
      )}
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-5 w-5"
        />
        <span>{t(rxUi.consent)}</span>
      </label>
      <button className={btn} disabled={!ready || m.isPending}>
        {t(rxUi.upload)}
      </button>
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {err}
        </p>
      )}
    </form>
  );
}

function RxList({
  businessId,
  userId,
  onOpen,
}: {
  businessId: string | null;
  userId: string;
  onOpen: (id: string) => void;
}) {
  const { t } = useLang();
  const q = useQuery({
    queryKey: ["rx-list", businessId ?? "me", userId],
    enabled: !!userId,
    queryFn: async () => {
      let s = supabase
        .from("prescriptions")
        .select("id, title, business_id, status, page_count, prescriber, rx_date, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      s = businessId
        ? s.eq("business_id", businessId)
        : s.is("business_id", null).eq("user_id", userId);
      const { data, error } = await s;
      if (error) throw error;
      return (data ?? []) as Rx[];
    },
  });
  return (
    <section className={card} aria-labelledby="rx-list-h">
      <h2 id="rx-list-h" className="text-xl font-bold text-primary">
        {t(rxUi.list)}
      </h2>
      {q.error && (
        <p role="alert" className="text-destructive">
          {t(rxUi.failed)}
        </p>
      )}
      {q.data?.length === 0 && <p>{t(rxUi.empty)}</p>}
      <ul className="space-y-2">
        {q.data?.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border p-3">
            <span className="min-w-0">
              <b className="break-words">{r.title}</b>
              <br />
              <span className="text-xs text-muted-foreground">
                {new Date(r.created_at).toLocaleDateString("en-IN")} · {r.page_count} {t(rxUi.page)}
              </span>
            </span>
            <span
              className={`shrink-0 rounded-full px-2 text-xs font-bold ${r.status === "reviewed" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}
            >
              {t(r.status === "reviewed" ? rxUi.reviewed : rxUi.needsReview)}
            </span>
            <button type="button" className={btn2} onClick={() => onOpen(r.id)}>
              {t(rxUi.open)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Detail({ id, onBack }: { id: string; onBack: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const rx = useQuery({
    queryKey: ["rx", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescriptions")
        .select("id, title, business_id, status, page_count, prescriber, rx_date, created_at")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as Rx;
    },
  });
  const pages = useQuery({
    queryKey: ["rx-pages", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescription_pages")
        .select("page_no, file_path, mime_type")
        .eq("prescription_id", id)
        .order("page_no");
      if (error) throw error;
      return data ?? [];
    },
  });
  const lines = useQuery({
    queryKey: ["rx-lines", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescription_lines")
        .select(
          "id, line_no, raw_text, verify_status, source, evidence, medicine_name, strength, formulation, dosage, frequency, duration",
        )
        .eq("prescription_id", id)
        .order("line_no");
      if (error) throw error;
      return (data ?? []) as unknown as Line[];
    },
  });
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["rx-lines", id] });
    qc.invalidateQueries({ queryKey: ["rx", id] });
    qc.invalidateQueries({ queryKey: ["rx-list"] });
  };
  const add = useMutation({
    mutationFn: async () => {
      const start = Math.max(0, ...(lines.data ?? []).map((l) => l.line_no));
      const rows = parseTranscription(text)
        .slice(0, 60 - start)
        .map((c, i) => ({
          prescription_id: id,
          line_no: start + i + 1,
          raw_text: c.raw_text,
          medicine_name: c.medicine_name,
          strength: c.strength,
          formulation: c.formulation,
          dosage: c.dosage,
          frequency: c.frequency,
          duration: c.duration,
          field_confidence: c.field_confidence,
          evidence: c.evidence,
          source: c.source,
        }));
      if (rows.length === 0) return;
      const { error } = await supabase.from("prescription_lines").insert(rows);
      if (error) throw error;
    },
    onSuccess: () => {
      setText("");
      refresh();
    },
    onError: () => setErr(t(rxUi.failed)),
  });
  // AI reading (owner, 8 Dec 2026): only after the patient's-agreement tick; the answer becomes UNVERIFIED lines
  // (source "ocr") that a person confirms one by one, exactly like typed lines.
  const [aiOk, setAiOk] = useState(false);
  const [aiMsg, setAiMsg] = useState<{ m: Tx; bad: boolean; more?: boolean } | null>(null);
  const aiRead = useMutation({
    mutationFn: async (): Promise<{ m: Tx; bad: boolean; more?: boolean }> => {
      const start = Math.max(0, ...(lines.data ?? []).map((l) => l.line_no));
      if (start >= 60) return { m: rxAiUi.full, bad: true };
      const { data: s } = await supabase.auth.getSession();
      const res = await fetch("/api/rx-read", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${s.session?.access_token ?? ""}` },
        body: JSON.stringify({ rx: id, consent: true }),
      });
      const body = (await res.json().catch(() => null)) as RxAiAnswer | null;
      if (!res.ok || !body?.ok || !body.lines) return { m: rxAiProblem(body?.error), bad: true };
      const rows = body.lines.slice(0, 60 - start).map((c, i) => ({
        prescription_id: id,
        line_no: start + i + 1,
        raw_text: c.raw_text,
        medicine_name: c.medicine_name,
        strength: c.strength,
        formulation: c.formulation,
        dosage: c.dosage,
        frequency: c.frequency,
        duration: c.duration,
        field_confidence: c.field_confidence,
        evidence: c.evidence,
        source: "ocr",
      }));
      if (rows.length === 0) return { m: rxAiUi.nothing, bad: true };
      const { error } = await supabase.from("prescription_lines").insert(rows);
      if (error) throw error;
      return { m: rxAiUi.done, bad: false, more: (body.pages_left ?? 0) > 0 };
    },
    onSuccess: (r) => {
      setAiMsg(r);
      if (!r.bad) refresh();
    },
    onError: () => setAiMsg({ m: rxAiUi.failed, bad: true }),
  });
  const review = useMutation({
    mutationFn: async (status: "reviewed" | "needs_review") => {
      const { error } = await supabase.from("prescriptions").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => setErr(t(rxUi.failed)),
  });
  const del = useMutation({
    mutationFn: async () => {
      const paths = (pages.data ?? []).map((p) => p.file_path);
      const { error } = await supabase.from("prescriptions").delete().eq("id", id);
      if (error) throw error;
      if (paths.length) await supabase.storage.from("rx-scans").remove(paths);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rx-list"] });
      onBack();
    },
    onError: () => setErr(t(rxUi.failed)),
  });
  const openPage = async (path: string) => {
    const w = window.open("", "_blank");
    const { data, error } = await supabase.storage.from("rx-scans").createSignedUrl(path, 60);
    if (error || !data) {
      w?.close();
      setErr(t(rxUi.failed));
      return;
    }
    if (w) w.location.href = data.signedUrl;
    else window.location.href = data.signedUrl;
  };
  if (rx.isLoading) return <p>…</p>;
  if (rx.error || !rx.data)
    return (
      <p role="alert" className="text-destructive">
        {t(rxUi.failed)}
      </p>
    );
  const r = rx.data;
  const reviewed = r.status === "reviewed";
  const ls = lines.data ?? [];
  return (
    <section className={card} aria-labelledby="rx-h">
      <button type="button" className={btn2} onClick={onBack}>
        ← {t(rxUi.back)}
      </button>
      <h2 id="rx-h" className="break-words text-xl font-bold text-primary">
        {r.title}
      </h2>
      <div className="flex flex-wrap gap-2">
        {(pages.data ?? []).map((p) => (
          <button
            key={p.page_no}
            type="button"
            className={btn2}
            onClick={() => openPage(p.file_path)}
          >
            {!p.mime_type.startsWith("image/")
              ? t(documentUploadUi.open)
              : `${t(rxUi.page)} ${p.page_no}`}
          </button>
        ))}
      </div>
      {!reviewed && (
        <div className="space-y-2 rounded-lg bg-muted/50 p-3">
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0"
              checked={aiOk}
              onChange={(e) => setAiOk(e.target.checked)}
            />
            <span>{t(rxAiUi.consent)}</span>
          </label>
          <button
            type="button"
            className={btn2}
            disabled={aiRead.isPending}
            onClick={() => {
              setErr(null);
              if (!aiOk) {
                setAiMsg({ m: rxAiUi.needConsent, bad: true });
                return;
              }
              setAiMsg(null);
              aiRead.mutate();
            }}
          >
            {t(rxAiUi.read)}
          </button>
          {aiRead.isPending && <p className="text-sm">{t(rxAiUi.reading)}</p>}
          {aiMsg && !aiRead.isPending && (
            <p role={aiMsg.bad ? "alert" : "status"} className={aiMsg.bad ? "text-destructive" : "font-semibold"}>
              {t(aiMsg.m)}
              {aiMsg.more ? ` ${t(rxAiUi.pagesLeft)}` : ""}
            </p>
          )}
        </div>
      )}
      {!reviewed && (
        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="font-semibold">{t(rxUi.transcribe)}</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              className="w-full rounded-lg border-2 border-input bg-background p-3"
            />
          </label>
          <button
            type="button"
            className={btn}
            disabled={!text.trim() || add.isPending}
            onClick={() => {
              setErr(null);
              add.mutate();
            }}
          >
            {t(rxUi.addLines)}
          </button>
        </div>
      )}
      <h3 className="text-lg font-bold">
        {t(rxUi.lines)} ({ls.length})
      </h3>
      <ul className="space-y-3">
        {ls.map((l) => (
          <LineCard
            key={l.id}
            line={l}
            businessId={r.business_id}
            locked={reviewed}
            onChanged={refresh}
            onError={() => setErr(t(rxUi.failed))}
          />
        ))}
      </ul>
      {!reviewed ? (
        <>
          <button
            type="button"
            className={btn}
            disabled={!canMarkReviewed(ls) || review.isPending}
            onClick={() => review.mutate("reviewed")}
          >
            {t(rxUi.markReviewed)}
          </button>
          {!canMarkReviewed(ls) && (
            <p className="text-sm text-muted-foreground">{t(rxUi.reviewHint)}</p>
          )}
        </>
      ) : (
        <button type="button" className={btn2} onClick={() => review.mutate("needs_review")}>
          {t(rxUi.reopen)}
        </button>
      )}
      {r.business_id === null ? (
        <button
          type="button"
          className="min-h-11 rounded-lg border-2 border-destructive px-3 font-bold text-destructive"
          onClick={() => {
            if (window.confirm(t(rxUi.delConfirm))) del.mutate();
          }}
        >
          {t(rxUi.del)}
        </button>
      ) : (
        <p className="text-xs text-muted-foreground">{t(rxUi.shopNoDelete)}</p>
      )}
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {err}
        </p>
      )}
    </section>
  );
}

function LineCard({
  line,
  businessId,
  locked,
  onChanged,
  onError,
}: {
  line: Line;
  businessId: string | null;
  locked: boolean;
  onChanged: () => void;
  onError: () => void;
}) {
  const { t } = useLang();
  const [f, setF] = useState<Record<RxField, string>>(
    () => Object.fromEntries(RX_FIELDS.map((k) => [k, line[k] ?? ""])) as Record<RxField, string>,
  );
  const unclear = new Set(line.evidence?.unreadable ?? []);
  const confirmed = line.verify_status === "confirmed";
  const save = useMutation({
    mutationFn: async (verify_status?: string) => {
      const vals = Object.fromEntries(RX_FIELDS.map((k) => [k, f[k].trim() || null]));
      const { error } = await supabase
        .from("prescription_lines")
        .update({ ...vals, ...(verify_status ? { verify_status } : {}) })
        .eq("id", line.id);
      if (error) throw error;
    },
    onSuccess: onChanged,
    onError,
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("prescription_lines").delete().eq("id", line.id);
      if (error) throw error;
    },
    onSuccess: onChanged,
    onError,
  });
  const status: Tx = confirmed
    ? rxUi.confirmed
    : line.verify_status === "unreadable"
      ? rxUi.unreadable
      : rxUi.unverified;
  const off = locked || confirmed;
  const medicine = confirmedMedicineQuery(line);
  const google = medicine ? medicineGoogleUrl(medicine) : null;
  return (
    <li className="space-y-2 rounded-lg border p-3" data-testid="rx-line">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 break-words text-sm">
          <span className="text-muted-foreground">{t(rxUi.raw)}:</span> {line.raw_text || "—"}
        </p>
        <span
          className={`shrink-0 rounded-full px-2 text-xs font-bold ${confirmed ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}
        >
          {t(status)}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {RX_FIELDS.map((k) => (
          <label key={k} className="block space-y-1">
            <span className="text-sm font-semibold">{t(rxUi[k])}</span>
            <input
              value={f[k]}
              disabled={off}
              placeholder={unclear.has(k) && !f[k] ? t(rxUi.unreadable) : ""}
              onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))}
              className={`${input} ${unclear.has(k) && !f[k] ? "border-destructive" : ""}`}
              aria-label={t(rxUi[k])}
            />
          </label>
        ))}
      </div>
      {medicine && google ? (
        <div className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <Link
              className={btn2 + " inline-flex items-center justify-center"}
              to="/stock-records"
              search={{
                q: medicineQuery(line.medicine_name),
                ...(businessId ? { shop: businessId } : {}),
              }}
            >
              {t(medicineSearchUi.stock)} →
            </Link>
            <a
              className={btn2 + " inline-flex items-center justify-center"}
              href={google}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t(medicineSearchUi.google)} ↗
            </a>
          </div>
          <p className="text-sm text-muted-foreground">{t(medicineSearchUi.lineNote)}</p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t(medicineSearchUi.confirmed)}</p>
      )}
      {!locked && (
        <div className="flex flex-wrap gap-2">
          {confirmed ? (
            <button type="button" className={btn2} onClick={() => save.mutate("unverified")}>
              {t(rxUi.undo)}
            </button>
          ) : (
            <>
              <button
                type="button"
                className={btn2}
                disabled={save.isPending}
                onClick={() => save.mutate(undefined)}
              >
                {t(rxUi.save)}
              </button>
              <button
                type="button"
                className="min-h-11 rounded-lg bg-primary px-3 font-bold text-primary-foreground disabled:opacity-60"
                disabled={
                  !canConfirmLine({ medicine_name: f.medicine_name || null }) || save.isPending
                }
                onClick={() => save.mutate("confirmed")}
              >
                {t(rxUi.confirm)}
              </button>
              <button
                type="button"
                className={btn2}
                disabled={save.isPending}
                onClick={() => save.mutate("unreadable")}
              >
                {t(rxUi.markUnreadable)}
              </button>
              <button
                type="button"
                className={btn2}
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
              >
                {t(rxUi.remove)}
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
