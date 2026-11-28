import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { blankPage, CONTACT_LABELS, fromRow, moveWord, pageProblem, toRow, type PatientPage } from "@/lib/patient-page";

export const Route = createFileRoute("/_authenticated/patient-page")({
  head: () => ({ meta: [{ title: "Patient page — Rx Fingertip" }] }),
  component: PatientPageEditor,
});

// The table is new (20261128070000) and not in the generated types yet.
const db = () => supabase as unknown as SupabaseClient;
const KINDS = ["hospital", "clinic"];
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

function PatientPageEditor() {
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => KINDS.includes(s.businesses?.kind ?? "") && ["owner", "admin"].includes(s.role ?? ""));
  const shop = list.find((s) => s.business_id === picked) ?? list[0];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => shops.refetch()} /> : !shop ? <NotMember message={{ en: "Only a hospital or clinic owner or admin can edit this page.", te: "ఈ పేజీని ఆసుపత్రి/క్లినిక్ యజమాని లేదా అడ్మిన్ మాత్రమే మార్చగలరు." }} setupTo="/welcome" /> : (
          <>
            <ShopPicker list={list} value={shop.business_id} onChange={setPicked} />
            <Editor key={shop.business_id} businessId={shop.business_id} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Editor({ businessId }: { businessId: string }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["patient-page", businessId],
    queryFn: async () => {
      const { data, error } = await db().from("hospital_patient_page").select("*").eq("business_id", businessId).maybeSingle();
      if (error) throw error;
      return data as Record<string, unknown> | null;
    },
  });
  const [page, setPage] = useState<PatientPage>(blankPage());
  useEffect(() => { if (q.data !== undefined) setPage(fromRow(q.data)); }, [q.data]);
  const problem = pageProblem(page);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await db().from("hospital_patient_page").upsert(toRow(businessId, page));
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient-page", businessId] }),
  });
  if (q.isLoading) return <Loading />;
  if (q.error) return <LoadFailed onRetry={() => q.refetch()} />;
  const set = (patch: Partial<PatientPage>) => setPage((p) => ({ ...p, ...patch }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Patient page</h1>
      <label className="block space-y-1"><span className="font-semibold">Hospital name</span>
        <input className={input} value={page.title} onChange={(e) => set({ title: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Welcome (English)</span>
        <input className={input} value={page.welcome_en} onChange={(e) => set({ welcome_en: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">స్వాగతం (తెలుగు)</span>
        <input className={input} value={page.welcome_te} onChange={(e) => set({ welcome_te: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Emergency number</span>
        <input className={input} inputMode="tel" value={page.emergency_phone} onChange={(e) => set({ emergency_phone: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Emergency services information</span>
        <textarea className={input} rows={3} value={page.emergency_info} onChange={(e) => set({ emergency_info: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Departments (one per line)</span>
        <textarea className={input} rows={4} value={page.departments.join("\n")} onChange={(e) => set({ departments: e.target.value.split("\n") })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Specialities (one per line)</span>
        <textarea className={input} rows={4} value={page.specialities.join("\n")} onChange={(e) => set({ specialities: e.target.value.split("\n") })} /></label>
      <div className="space-y-2">
        <p className="font-semibold">Numbers (front office, OP, pharmacy, lab, ambulance)</p>
        {page.contacts.map((c, i) => (
          <div key={i} className="flex items-center gap-2">
            <input className={input} list="contact-labels" placeholder="Label" value={c.label}
              onChange={(e) => set({ contacts: page.contacts.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
            <input className={input} inputMode="tel" placeholder="Number" value={c.phone}
              onChange={(e) => set({ contacts: page.contacts.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)) })} />
            <button type="button" aria-label="Remove" className="min-h-11 min-w-11" onClick={() => set({ contacts: page.contacts.filter((_, j) => j !== i) })}><Trash2 /></button>
          </div>
        ))}
        <datalist id="contact-labels">{CONTACT_LABELS.map((l) => <option key={l} value={l} />)}</datalist>
        <button type="button" className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-primary px-4 font-bold text-primary"
          onClick={() => set({ contacts: [...page.contacts, { label: "", phone: "" }] })}><Plus /> Add number</button>
      </div>
      <div className="space-y-2">
        <p className="font-semibold">Promo videos (links)</p>
        {page.videos.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <input className={input} placeholder="Title" value={v.title}
              onChange={(e) => set({ videos: page.videos.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
            <input className={input} inputMode="url" placeholder="https://" value={v.url}
              onChange={(e) => set({ videos: page.videos.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
            <button type="button" aria-label="Remove" className="min-h-11 min-w-11" onClick={() => set({ videos: page.videos.filter((_, j) => j !== i) })}><Trash2 /></button>
          </div>
        ))}
        <button type="button" className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-primary px-4 font-bold text-primary"
          onClick={() => set({ videos: [...page.videos, { title: "", url: "" }] })}><Plus /> Add video</button>
      </div>
      <div className="space-y-2">
        <p className="font-semibold">Buttons patients see</p>
        {page.words.map((w, i) => (
          <div key={w.key} className="flex items-center gap-2 rounded-lg border-2 border-input p-2">
            <input type="checkbox" className="h-6 w-6" checked={w.on} aria-label={w.key}
              onChange={(e) => set({ words: page.words.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)) })} />
            <div className="grid min-w-0 flex-1 gap-1">
              <input className={input} value={w.label_en} onChange={(e) => set({ words: page.words.map((x, j) => (j === i ? { ...x, label_en: e.target.value } : x)) })} />
              <input className={input} value={w.label_te} onChange={(e) => set({ words: page.words.map((x, j) => (j === i ? { ...x, label_te: e.target.value } : x)) })} />
            </div>
            <div className="flex flex-col">
              <button type="button" aria-label="Up" className="min-h-11 min-w-11" onClick={() => set({ words: moveWord(page.words, i, -1) })}><ArrowUp /></button>
              <button type="button" aria-label="Down" className="min-h-11 min-w-11" onClick={() => set({ words: moveWord(page.words, i, 1) })}><ArrowDown /></button>
            </div>
          </div>
        ))}
      </div>
      {problem && <p className="font-semibold text-destructive">{problem}</p>}
      {save.isError && <p className="font-semibold text-destructive">Could not save. Try again.</p>}
      {save.isSuccess && <p className="font-semibold text-primary">Saved</p>}
      <button type="button" disabled={!!problem || save.isPending}
        className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50"
        onClick={() => save.mutate()}>Save</button>
    </div>
  );
}
