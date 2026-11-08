import { useVertical } from "@/lib/use-vertical";
import { verticalKind } from "@/lib/verticals";
import { useEffect, useMemo, useRef, useState } from "react";
import { shareText, shareUi } from "@/lib/share-text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Mic, Pencil, Share2, Trash2, Utensils } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { CONDITIONS } from "@/lib/diet-plan";
import {
  ageGroup,
  blankPatient,
  bmi,
  formProblem,
  patientShareText,
  parseSpokenPatient,
  prUi as u,
  toRow,
  type PatientForm,
  type Sex,
  type Food,
} from "@/lib/patient-register";

export const Route = createFileRoute("/_authenticated/patient-register")({
  head: () => ({ meta: [{ title: "Patient register — Rx Fingertip" }] }),
  component: PatientRegisterPage,
});

type Row = {
  id: string;
  name: string | null;
  phone: string | null;
  age: number | null;
  sex: Sex | null;
  food: Food | null;
  conditions: string[];
  height_cm: number | null;
  weight_kg: number | null;
  note: string | null;
  created_at: string;
};
// The table is new (20261108064727) and not in the generated types yet.
const db = () => supabase as unknown as SupabaseClient;
const KINDS = ["hospital", "clinic", "chemist"];
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const chip = (on: boolean) =>
  `min-h-11 rounded-full border-2 px-3 text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary text-primary"}`;

function PatientRegisterPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const app = useVertical();
  // In Rx Hospital only hospitals show, in Rx Doctor only clinics, in Rx Chemist only shops.
  const appKind = app ? verticalKind[app] : null;
  const all = (shops.data ?? []).filter((s) => KINDS.includes(s.businesses?.kind ?? ""));
  const inApp = appKind ? all.filter((s) => s.businesses?.kind === appKind) : all;
  const list = inApp.length ? inApp : all;
  const shop = list.find((s) => s.business_id === picked) ?? list[0];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        {shop?.businesses?.legal_name && (
          <p className="text-xl font-bold">{shop.businesses.legal_name}</p>
        )}
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <p>{t(u.intro)}</p>
        {shops.isLoading ? (
          <Loading />
        ) : shops.error ? (
          <LoadFailed onRetry={() => shops.refetch()} />
        ) : !shop ? (
          <NotMember message={u.noShop} />
        ) : (
          <>
            <ShopPicker list={list} value={shop.business_id} onChange={setPicked} />
            <Register
              key={shop.business_id}
              biz={shop.business_id}
              bizName={shop.businesses?.legal_name ?? ""}
              canDelete={shop.role === "owner" || shop.role === "admin"}
            />
          </>
        )}
      </div>
    </SiteShell>
  );
}

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function Register({
  biz,
  bizName,
  canDelete,
}: {
  biz: string;
  bizName: string;
  canDelete: boolean;
}) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState<PatientForm>(blankPatient());
  const [editing, setEditing] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [q, setQ] = useState("");
  const rec = useRef<Recognition | null>(null);
  useEffect(() => () => rec.current?.stop(), []);

  const rows = useQuery({
    queryKey: ["patient-register", biz],
    queryFn: async () => {
      const { data, error } = await db()
        .from("patient_register")
        .select("id,name,phone,age,sex,food,conditions,height_cm,weight_kg,note,created_at")
        .eq("business_id", biz)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rows.data ?? []).filter(
      (r) => !s || (r.name ?? "").toLowerCase().includes(s) || (r.phone ?? "").includes(s),
    );
  }, [rows.data, q]);

  const save = useMutation({
    mutationFn: async () => {
      const problem = formProblem(f, editing ? true : consent);
      if (problem) throw new Error(problem);
      const row = toRow(f);
      const { error } = editing
        ? await db().from("patient_register").update(row).eq("id", editing).eq("business_id", biz)
        : await db()
            .from("patient_register")
            .insert({ ...row, business_id: biz });
      if (error) throw new Error("failed");
    },
    onSuccess: () => {
      setF(blankPatient());
      setEditing(null);
      setConsent(false);
      setHeard("");
      setMsg({ ok: true, text: t(u.saved) });
      void qc.invalidateQueries({ queryKey: ["patient-register", biz] });
    },
    onError: (e) => {
      const k = (e as Error).message as keyof typeof u.problems;
      setMsg({ ok: false, text: t(u.problems[k] ?? u.failed) });
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db()
        .from("patient_register")
        .delete()
        .eq("id", id)
        .eq("business_id", biz);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["patient-register", biz] }),
  });

  function listen() {
    const w = window as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const R = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!R) {
      setMsg({ ok: false, text: t(u.noVoice) });
      return;
    }
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new R();
    r.lang = lang === "te" ? "te-IN" : "en-IN";
    r.interimResults = false;
    r.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      setHeard(said);
      setF((cur) => parseSpokenPatient(said, cur));
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    rec.current = r;
    setMsg(null);
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
    }
  }

  const set = <K extends keyof PatientForm>(k: K, v: PatientForm[K]) => {
    setF((cur) => ({ ...cur, [k]: v }));
    setMsg(null);
  };
  const toggle = (id: string) =>
    set(
      "conditions",
      f.conditions.includes(id) ? f.conditions.filter((c) => c !== id) : [...f.conditions, id],
    );
  const b = bmi(f.height_cm, f.weight_kg);
  const condLabel = (id: string) => {
    const c = CONDITIONS.find((x) => x.id === id);
    return c ? t(c.label) : id;
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-3 rounded-2xl border-2 border-primary bg-card p-4"
      >
        <button
          type="button"
          onClick={listen}
          aria-pressed={listening}
          className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-xl text-lg font-bold ${listening ? "animate-pulse bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}
        >
          <Mic aria-hidden className="h-6 w-6" /> {t(listening ? u.listening : u.speak)}
        </button>
        <p className="text-sm text-muted-foreground">{t(u.speakHint)}</p>
        {heard && (
          <p className="text-sm">
            <span className="text-muted-foreground">{t(u.heard)}</span> “{heard}”
          </p>
        )}

        <label className="block font-semibold">
          {t(u.name)}
          <input
            value={f.name}
            onChange={(e) => set("name", e.target.value)}
            maxLength={120}
            className={input}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">
            {t(u.phone)}
            <input
              value={f.phone}
              onChange={(e) => set("phone", e.target.value)}
              inputMode="tel"
              maxLength={20}
              className={input}
            />
          </label>
          <label className="block min-w-0 font-semibold">
            {t(u.age)}
            <input
              value={f.age}
              onChange={(e) => set("age", e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              maxLength={3}
              className={input}
            />
          </label>
        </div>
        <fieldset className="space-y-2">
          <legend className="font-semibold">{t(u.sex)}</legend>
          <div className="flex flex-wrap gap-2">
            {(["female", "male", "other"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={f.sex === s}
                onClick={() => set("sex", f.sex === s ? "" : s)}
                className={chip(f.sex === s)}
              >
                {t(u[s])}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-semibold">{t(u.food)}</legend>
          <div className="flex flex-wrap gap-2">
            {(["veg", "egg", "nonveg"] as const).map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={f.food === x}
                onClick={() => set("food", f.food === x ? "" : x)}
                className={chip(f.food === x)}
              >
                {t(u[x])}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-semibold">{t(u.conditions)}</legend>
          <div className="flex flex-wrap gap-2">
            {CONDITIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={f.conditions.includes(c.id)}
                onClick={() => toggle(c.id)}
                className={chip(f.conditions.includes(c.id))}
              >
                {t(c.label)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">
            {t(u.height)}
            <input
              value={f.height_cm}
              onChange={(e) => set("height_cm", e.target.value.replace(/[^\d.]/g, ""))}
              inputMode="decimal"
              maxLength={5}
              className={input}
            />
          </label>
          <label className="block min-w-0 font-semibold">
            {t(u.weight)}
            <input
              value={f.weight_kg}
              onChange={(e) => set("weight_kg", e.target.value.replace(/[^\d.]/g, ""))}
              inputMode="decimal"
              maxLength={5}
              className={input}
            />
          </label>
        </div>
        {b !== null && (
          <p className="text-sm font-semibold">
            {t(u.bmi)}: {b}
          </p>
        )}
        <label className="block font-semibold">
          {t(u.note)}
          <textarea
            value={f.note}
            onChange={(e) => set("note", e.target.value)}
            maxLength={500}
            rows={2}
            className="mt-1 w-full min-w-0 rounded-lg border-2 border-input bg-background p-2"
          />
        </label>
        {!editing && (
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-6 w-6 shrink-0"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                setMsg(null);
              }}
            />
            <span className="font-semibold">{t(u.consent)}</span>
          </label>
        )}
        <button
          disabled={save.isPending}
          className="min-h-14 w-full rounded-xl bg-accent text-lg font-bold text-accent-foreground disabled:opacity-50"
        >
          {t(editing ? u.update : u.save)}
        </button>
        {editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setF(blankPatient());
            }}
            className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary"
          >
            {t(u.cancelEdit)}
          </button>
        )}
        {msg && (
          <p
            role={msg.ok ? "status" : "alert"}
            className={`font-semibold ${msg.ok ? "" : "text-destructive"}`}
          >
            {msg.text}
          </p>
        )}
        <p className="text-xs text-muted-foreground">{t(u.privacy)}</p>
      </form>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-primary">
          {t(u.list)} ({rows.data?.length ?? 0})
        </h2>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t(u.search)}
          aria-label={t(u.search)}
          className={input}
        />
        {rows.isLoading && <Loading />}
        {rows.error && <LoadFailed onRetry={() => rows.refetch()} />}
        {rows.data?.length === 0 && <p>{t(u.empty)}</p>}
        <ul className="space-y-2">
          {shown.map((r) => (
            <li key={r.id} className="space-y-2 rounded-xl border bg-card p-3">
              <p className="font-bold">
                {r.name || "—"}
                {r.age != null && <span className="font-normal"> · {r.age}</span>}
                {r.sex && <span className="font-normal"> · {t(u[r.sex])}</span>}
                {r.food && <span className="font-normal"> · {t(u[r.food])}</span>}
                {r.phone && <span className="font-normal text-muted-foreground"> · {r.phone}</span>}
              </p>
              {r.conditions.length > 0 && (
                <p className="text-sm">{r.conditions.map(condLabel).join(", ")}</p>
              )}
              {(r.height_cm || r.weight_kg) && (
                <p className="text-sm text-muted-foreground">
                  {r.height_cm ? `${r.height_cm} cm` : ""}
                  {r.height_cm && r.weight_kg ? " · " : ""}
                  {r.weight_kg ? `${r.weight_kg} kg` : ""}
                  {bmi(String(r.height_cm ?? ""), String(r.weight_kg ?? "")) !== null
                    ? ` · ${t(u.bmi)} ${bmi(String(r.height_cm), String(r.weight_kg))}`
                    : ""}
                </p>
              )}
              {r.note && <p className="text-sm italic">{r.note}</p>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void shareText(patientShareText(r, lang === "te" ? "te" : "en", bizName))
                  }
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg border-2 border-primary px-3 font-semibold text-primary"
                >
                  <Share2 aria-hidden className="h-4 w-4" /> {t(shareUi.share)}
                </button>
                <Link
                  to="/diet-plan"
                  search={{
                    c: r.conditions[0],
                    a: ageGroup(r.age),
                    f: r.food ?? undefined,
                    s: r.sex ?? undefined,
                    w: r.weight_kg != null ? String(r.weight_kg) : undefined,
                    h: r.height_cm != null ? String(r.height_cm) : undefined,
                    by: bizName || undefined,
                  }}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-primary px-3 font-semibold text-primary-foreground"
                >
                  <Utensils aria-hidden className="h-4 w-4" /> {t(u.diet)}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(r.id);
                    setMsg(null);
                    setF({
                      name: r.name ?? "",
                      phone: r.phone ?? "",
                      age: r.age != null ? String(r.age) : "",
                      sex: r.sex ?? "",
                      food: r.food ?? "",
                      conditions: r.conditions,
                      height_cm: r.height_cm != null ? String(r.height_cm) : "",
                      weight_kg: r.weight_kg != null ? String(r.weight_kg) : "",
                      note: r.note ?? "",
                    });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg border-2 border-primary px-3 font-semibold text-primary"
                >
                  <Pencil aria-hidden className="h-4 w-4" /> {t(u.edit)}
                </button>
                {canDelete && (
                  <button
                    type="button"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(t(u.removeAsk))) remove.mutate(r.id);
                    }}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border-2 border-destructive px-3 font-semibold text-destructive"
                  >
                    <Trash2 aria-hidden className="h-4 w-4" /> {t(u.remove)}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
