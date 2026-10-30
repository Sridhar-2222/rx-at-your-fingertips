import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { LoadError } from "@/components/load-error";
import { ListingCard } from "@/components/care-listings";
import { useCareListings } from "@/hooks/use-care-listings";
import { supabase } from "@/integrations/supabase/client";
import { ProfileReview } from "@/components/care-verify";
import { useLang } from "@/lib/i18n";
import { psUi } from "@/lib/patient-shops";
import {
  clUi,
  emptyForm,
  kindLabel,
  LISTING_KINDS,
  listingErrorText,
  validateListing,
  type Listing,
  type ListingForm,
  type ListingKind,
} from "@/lib/care-listings";

export const Route = createFileRoute("/_authenticated/directory-admin")({
  head: () => ({
    meta: [
      { title: "Directory editor — Rx Fingertip" },
      { name: "description", content: "Add and verify lab and emergency listings." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DirectoryAdmin,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

function DirectoryAdmin() {
  const { t } = useLang();
  const editor = useQuery({
    queryKey: ["am-directory-editor"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("am_directory_editor");
      if (error) throw error;
      return data === true;
    },
  });
  const [edit, setEdit] = useState<Listing | null>(null);
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(clUi.adminTitle)}</h1>
        {editor.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
        {editor.error && <LoadError onRetry={() => editor.refetch()} />}
        {editor.data === false && <p className="rounded-xl bg-muted p-4">{t(clUi.notEditor)}</p>}
        {editor.data && (
          <>
            <p className="text-muted-foreground">{t(clUi.adminIntro)}</p>
            <ListingEditor key={edit?.id ?? "new"} listing={edit} onDone={() => setEdit(null)} />
            <AllListings
              onEdit={(l) => {
                setEdit(l);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
            <ProfileReview />
          </>
        )}
      </div>
    </SiteShell>
  );
}

const toForm = (l: Listing): ListingForm => ({
  kind: (LISTING_KINDS as readonly string[]).includes(l.kind) ? (l.kind as ListingKind) : "lab",
  name: l.name,
  district: l.district,
  town: l.town,
  address: l.address ?? "",
  phone: l.phone ?? "",
  open_24x7: l.open_24x7,
  home_collection: l.home_collection,
  services: l.services ?? "",
  timings: l.timings ?? "",
});

function ListingEditor({ listing, onDone }: { listing: Listing | null; onDone: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState<ListingForm>(listing ? toForm(listing) : emptyForm());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const save = useMutation({
    mutationFn: async () => {
      const problem = validateListing(f);
      if (problem) throw new Error(problem);
      const { error } = await supabase.rpc("save_care_listing", {
        // null = new listing; generated types mark every RPC argument as non-null.
        p_id: (listing?.id ?? null) as string,
        p_kind: f.kind,
        p_name: f.name,
        p_district: f.district,
        p_town: f.town,
        p_address: f.address,
        p_phone: f.phone,
        p_open_24x7: f.open_24x7,
        p_home_collection: f.home_collection,
        p_services: f.services,
        p_timings: f.timings,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["care-listings"] });
      setMsg({ ok: true, text: t(clUi.saved) });
      if (listing) onDone();
      else setF(emptyForm(f.kind));
    },
    onError: (e) => setMsg({ ok: false, text: t(listingErrorText((e as Error).message)) }),
  });
  const set = (p: Partial<ListingForm>) => setF({ ...f, ...p });
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-2 rounded-2xl border-2 bg-card p-4"
    >
      <h2 className="text-xl font-bold text-primary">{t(listing ? clUi.editing : clUi.addNew)}</h2>
      <label className="block font-semibold">
        {t(clUi.type)}
        <select
          value={f.kind}
          onChange={(e) => set({ kind: e.target.value as ListingKind })}
          className={input}
        >
          {LISTING_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(kindLabel[k])}
            </option>
          ))}
        </select>
      </label>
      <label className="block font-semibold">
        {t(clUi.name)}
        <input
          value={f.name}
          onChange={(e) => set({ name: e.target.value })}
          maxLength={120}
          required
          className={input}
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0 font-semibold">
          {t(clUi.town)}
          <input
            value={f.town}
            onChange={(e) => set({ town: e.target.value })}
            maxLength={80}
            required
            className={input}
          />
        </label>
        <label className="block min-w-0 font-semibold">
          {t(clUi.district)}
          <input
            value={f.district}
            onChange={(e) => set({ district: e.target.value })}
            maxLength={80}
            required
            className={input}
          />
        </label>
      </div>
      <label className="block font-semibold">
        {t(clUi.address)}
        <input
          value={f.address}
          onChange={(e) => set({ address: e.target.value })}
          maxLength={300}
          className={input}
        />
      </label>
      <label className="block font-semibold">
        {t(clUi.phone)}
        <input
          value={f.phone}
          onChange={(e) => set({ phone: e.target.value })}
          inputMode="tel"
          maxLength={20}
          className={input}
        />
      </label>
      <label className="block font-semibold">
        {t(clUi.services)}
        <textarea
          value={f.services}
          onChange={(e) => set({ services: e.target.value })}
          maxLength={500}
          rows={2}
          className={`${input} py-2`}
        />
      </label>
      <label className="block font-semibold">
        {t(clUi.timings)}
        <input
          value={f.timings}
          onChange={(e) => set({ timings: e.target.value })}
          maxLength={200}
          className={input}
        />
      </label>
      <label className="flex min-h-11 items-center gap-2 font-semibold">
        <input
          type="checkbox"
          checked={f.open_24x7}
          onChange={(e) => set({ open_24x7: e.target.checked })}
          className="h-5 w-5"
        />
        {t(clUi.open24)}
      </label>
      <label className="flex min-h-11 items-center gap-2 font-semibold">
        <input
          type="checkbox"
          checked={f.home_collection}
          onChange={(e) => set({ home_collection: e.target.checked })}
          className="h-5 w-5"
        />
        {t(clUi.homeCollection)}
      </label>
      {listing && <p className="text-sm text-muted-foreground">{t(clUi.phoneChangeNote)}</p>}
      {msg && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={msg.ok ? "font-semibold text-primary" : "text-destructive"}
        >
          {msg.text}
        </p>
      )}
      <div className="flex gap-2">
        <button
          disabled={save.isPending}
          className="min-h-12 flex-1 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50"
        >
          {t(clUi.save)}
        </button>
        {listing && (
          <button
            type="button"
            onClick={onDone}
            className="min-h-12 flex-1 rounded-xl border-2 font-bold"
          >
            {t(clUi.cancelEdit)}
          </button>
        )}
      </div>
    </form>
  );
}

function AllListings({ onEdit }: { onEdit: (l: Listing) => void }) {
  const { t } = useLang();
  const data = useCareListings();
  return (
    <section className="space-y-2" aria-busy={data.isPending}>
      {data.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
      {data.error && <LoadError onRetry={() => data.refetch()} />}
      {data.data?.length === 0 && <p>{t(psUi.empty)}</p>}
      <ul className="space-y-3">
        {data.data?.map((l) => (
          <ListingCard key={l.id} l={l}>
            <EditorActions l={l} onEdit={() => onEdit(l)} />
          </ListingCard>
        ))}
      </ul>
    </section>
  );
}

function EditorActions({ l, onEdit }: { l: Listing; onEdit: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const done = () => qc.invalidateQueries({ queryKey: ["care-listings"] });
  const verify = useMutation({
    mutationFn: async (v: boolean) => {
      const { error } = await supabase.rpc("set_care_listing_verified", {
        p_id: l.id,
        p_verified: v,
        p_note: note,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setNote("");
      done();
    },
  });
  const active = useMutation({
    mutationFn: async (v: boolean) => {
      const { error } = await supabase.rpc("set_care_listing_active", { p_id: l.id, p_active: v });
      if (error) throw new Error(error.message);
    },
    onSuccess: done,
  });
  const btn = "min-h-11 flex-1 rounded-lg border-2 px-3 text-sm font-semibold";
  return (
    <div className="mt-3 space-y-2 border-t pt-3">
      {!l.active && (
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold">
          {t(clUi.hidden)}
        </span>
      )}
      {l.verification_status !== "verified" ? (
        <>
          <label className="block text-sm font-semibold">
            {t(clUi.verifyNote)}
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              className={input}
            />
          </label>
          <button
            type="button"
            disabled={verify.isPending}
            onClick={() => verify.mutate(true)}
            className={`${btn} w-full border-primary bg-primary text-primary-foreground`}
          >
            {t(clUi.markVerified)}
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={verify.isPending}
          onClick={() => verify.mutate(false)}
          className={`${btn} w-full`}
        >
          {t(clUi.markUnverified)}
        </button>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={onEdit} className={btn}>
          {t(clUi.edit)}
        </button>
        <button
          type="button"
          disabled={active.isPending}
          onClick={() => active.mutate(!l.active)}
          className={btn}
        >
          {t(l.active ? clUi.hide : clUi.show)}
        </button>
      </div>
      {(verify.error || active.error) && (
        <p role="alert" className="text-destructive">
          {t(listingErrorText((verify.error ?? active.error)!.message))}
        </p>
      )}
    </div>
  );
}
