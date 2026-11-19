// My profile (owner, 19 Nov 2026, Patient Fingertip step 6). Rules: lib/patient-profile.ts.
// One section open at a time; Check → spoken read-back → Save (upsert of that section's columns only).
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { CONDITION_CHOICES, fromRow, pfUi as u, problem, readBack, SECTIONS, started, toRow, YES_NO, type Section, type Values } from "@/lib/patient-profile";

export const Route = createFileRoute("/_authenticated/my-profile")({
  head: () => ({ meta: [{ title: "My profile" }, { name: "robots", content: "noindex" }] }),
  component: ProfilePage,
});

const db = () => supabase as unknown as SupabaseClient;
const input = "mt-1 min-h-12 w-full rounded-lg border-2 border-input bg-background px-3";
const chip = (on: boolean) => `min-h-11 rounded-lg border-2 px-3 font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`;

function ProfilePage() {
  const { t, lang } = useLang();
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const q = useQuery({
    queryKey: ["patient-profile", uid], enabled: !!uid,
    queryFn: async () => { const { data, error } = await db().from("patient_profile").select("*").eq("user_id", uid).maybeSingle(); if (error) throw error; return (data ?? null) as Record<string, unknown> | null; },
  });
  const [open, setOpen] = useState<string | null>("about");
  const l = lang === "te" ? "te" : "en";
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <p>{t(u.intro)}</p>
        {!uid || q.isLoading ? <Loading /> : q.error ? <LoadFailed onRetry={() => void q.refetch()} /> : (
          <ul className="space-y-3">
            {SECTIONS.map((s) => (
              <li key={s.id} className="rounded-2xl border-2 bg-card">
                <button type="button" aria-expanded={open === s.id} onClick={() => { const next = open === s.id ? null : s.id; setOpen(next); if (next) speakNow(t(s.ask), l); }}
                  className="flex min-h-16 w-full items-center justify-between gap-2 px-4 text-left">
                  <span className="text-lg font-bold"><span aria-hidden>{s.icon}</span> {t(s.title)}</span>
                  <span className={`shrink-0 text-xs ${started(s, q.data!) ? "text-emerald-700" : "text-muted-foreground"}`}>{started(s, q.data!) ? `✓ ${t(u.filled)}` : t(u.empty)}</span>
                </button>
                {open === s.id && <SectionForm key={s.id} s={s} row={q.data!} uid={uid} />}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">{t(u.privacy)}</p>
      </main>
    </SiteShell>
  );
}

function SectionForm({ s, row, uid }: { s: Section; row: Record<string, unknown> | null; uid: string }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const qc = useQueryClient();
  const [v, setV] = useState<Values>(() => fromRow(s, row));
  const [review, setReview] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: string, x: Values[string]) => { setV({ ...v, [k]: x }); setReview(false); setMsg(null); };
  const save = useMutation({
    mutationFn: async () => { const { error } = await db().from("patient_profile").upsert({ user_id: uid, ...toRow(s, v) }, { onConflict: "user_id" }); if (error) throw error; },
    onSuccess: () => { setReview(false); setMsg(t(u.saved)); speakNow(t(u.saved), l); void qc.invalidateQueries({ queryKey: ["patient-profile", uid] }); },
    onError: () => setMsg(t(u.failed)),
  });
  function check() {
    const pr = problem(s, v);
    if (pr) { setMsg(t(u[pr])); speakNow(t(u[pr]), l); return; }
    setReview(true); speakNow(readBack(s, v, l), l);
  }
  return (
    <div className="space-y-3 border-t px-4 pb-4 pt-3">
      <p className="font-semibold">{t(s.ask)}</p>
      {s.fields.map((f) => {
        const x = v[f.key];
        if (f.kind === "text") return <label key={f.key} className="block font-semibold">{t(f.label)}<input value={typeof x === "string" ? x : ""} maxLength={f.max} inputMode={f.inputMode ?? "text"} onChange={(e) => set(f.key, e.target.value)} className={input} /></label>;
        if (f.kind === "time") return <label key={f.key} className="flex items-center justify-between gap-2 font-semibold">{t(f.label)}<input type="time" value={typeof x === "string" ? x : ""} onChange={(e) => set(f.key, e.target.value)} className="min-h-12 rounded-lg border-2 border-input bg-background px-2" /></label>;
        if (f.kind === "yesno") return (
          <div key={f.key} className="space-y-1"><p className="font-semibold">{t(f.label)}</p>
            <div className="grid grid-cols-2 gap-2">{([true, false] as const).map((b) => <button key={String(b)} type="button" aria-pressed={x === b} onClick={() => set(f.key, x === b && f.key === "pregnant" ? null : b)} className={chip(x === b)}>{t(b ? YES_NO.yes : YES_NO.no)}</button>)}</div>
          </div>);
        if (f.kind === "choice") return (
          <div key={f.key} className="space-y-1"><p className="font-semibold">{t(f.label)}</p>
            <div className="flex flex-wrap gap-2">{f.options.map((o) => <button key={o.id} type="button" aria-pressed={x === o.id} onClick={() => set(f.key, x === o.id ? "" : o.id)} className={chip(x === o.id)}>{t(o.label)}</button>)}</div>
          </div>);
        const list = Array.isArray(x) ? x : [];
        return (
          <div key={f.key} className="space-y-1"><p className="font-semibold">{t(f.label)}</p>
            <div className="flex flex-wrap gap-2">{CONDITION_CHOICES.map((c) => <button key={c.id} type="button" aria-pressed={list.includes(c.id)} onClick={() => set(f.key, list.includes(c.id) ? list.filter((y) => y !== c.id) : [...list, c.id])} className={chip(list.includes(c.id))}>{t(c.label)}</button>)}</div>
          </div>);
      })}
      {!review ? (
        <button type="button" onClick={check} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground">{t(u.check)}</button>
      ) : (
        <div className="space-y-2 rounded-lg bg-secondary p-3">
          <p className="text-lg font-semibold">{readBack(s, v, l)}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className="min-h-14 rounded-xl bg-primary text-lg font-bold text-primary-foreground">{t(u.save)}</button>
            <button type="button" onClick={() => setReview(false)} className="min-h-14 rounded-xl border-2 text-lg font-bold">{t(u.change)}</button>
          </div>
        </div>
      )}
      {msg && <p role="status" className="font-semibold">{msg}</p>}
    </div>
  );
}
