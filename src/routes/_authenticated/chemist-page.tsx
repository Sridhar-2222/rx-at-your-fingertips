import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Plus, Trash2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import {
  blankChemistPage, CONTACT_LABELS, SERVICE_IDEAS, chemistFromRow, chemistProblem, chemistToRow, type ChemistPage,
} from "@/lib/chemist-page";

export const Route = createFileRoute("/_authenticated/chemist-page")({
  head: () => ({ meta: [{ title: "Shop page — Rx Fingertip" }] }),
  component: ChemistPageEditor,
});

// The table is new (20261128080000) and not in the generated types yet.
const db = () => supabase as unknown as SupabaseClient;
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const addBtn = "inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-primary px-4 font-bold text-primary";

function ChemistPageEditor() {
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist" && ["owner", "admin"].includes(s.role ?? ""));
  const shop = list.find((s) => s.business_id === picked) ?? list[0];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => shops.refetch()} /> : !shop ? (
          <NotMember message={{ en: "Only a chemist shop owner or admin can edit this page.", te: "ఈ పేజీని మెడికల్ షాప్ యజమాని లేదా అడ్మిన్ మాత్రమే మార్చగలరు." }} setupTo="/pharmacy" />
        ) : (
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
    queryKey: ["chemist-page", businessId],
    queryFn: async () => {
      const { data, error } = await db().from("chemist_page").select("*").eq("business_id", businessId).maybeSingle();
      if (error) throw error;
      return data as Record<string, unknown> | null;
    },
  });
  const [page, setPage] = useState<ChemistPage>(blankChemistPage());
  useEffect(() => { if (q.data !== undefined) setPage(chemistFromRow(q.data)); }, [q.data]);
  const problem = chemistProblem(page);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await db().from("chemist_page").upsert(chemistToRow(businessId, page));
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["chemist-page", businessId] }),
  });
  if (q.isLoading) return <Loading />;
  if (q.error) return <LoadFailed onRetry={() => q.refetch()} />;
  const set = (patch: Partial<ChemistPage>) => setPage((p) => ({ ...p, ...patch }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Shop page</h1>
      <label className="block space-y-1"><span className="font-semibold">Shop name</span>
        <input className={input} value={page.title} onChange={(e) => set({ title: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Welcome (English)</span>
        <input className={input} value={page.welcome_en} onChange={(e) => set({ welcome_en: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">స్వాగతం (తెలుగు)</span>
        <input className={input} value={page.welcome_te} onChange={(e) => set({ welcome_te: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Shop phone</span>
        <input className={input} inputMode="tel" value={page.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Address</span>
        <input className={input} value={page.address} onChange={(e) => set({ address: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Opening hours</span>
        <input className={input} value={page.hours} onChange={(e) => set({ hours: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Services (one per line)</span>
        <textarea className={input} rows={4} placeholder={SERVICE_IDEAS.join(", ")} value={page.services.join("\n")}
          onChange={(e) => set({ services: e.target.value.split("\n") })} /></label>
      <div className="space-y-2">
        <p className="font-semibold">Numbers (owner, pharmacist, WhatsApp)</p>
        {page.contacts.map((c, i) => (
          <div key={i} className="flex items-center gap-2">
            <input className={input} list="chem-labels" placeholder="Label" value={c.label}
              onChange={(e) => set({ contacts: page.contacts.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
            <input className={input} inputMode="tel" placeholder="Number" value={c.phone}
              onChange={(e) => set({ contacts: page.contacts.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)) })} />
            <button type="button" aria-label="Remove" className="min-h-11 min-w-11" onClick={() => set({ contacts: page.contacts.filter((_, j) => j !== i) })}><Trash2 /></button>
          </div>
        ))}
        <datalist id="chem-labels">{CONTACT_LABELS.map((l) => <option key={l} value={l} />)}</datalist>
        <button type="button" className={addBtn} onClick={() => set({ contacts: [...page.contacts, { label: "", phone: "" }] })}><Plus /> Add number</button>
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
        <button type="button" className={addBtn} onClick={() => set({ videos: [...page.videos, { title: "", url: "" }] })}><Plus /> Add video</button>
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
