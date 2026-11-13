// 25-product shelf check: see src/lib/shelf-check.ts for the rules. Blind count (the record's quantity shows only
// after saving), optional shelf photo, saved into stock_checks. Records are never changed on this page.
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { useMyShops, ShopPicker } from "@/hooks/use-my-shops";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { compressImage, PHOTO } from "@/lib/image-compress";
import { isAlreadyUploaded } from "@/lib/chemist-capture";
import { fetchAllExact } from "@/lib/paginate";
import { weekStart } from "@/lib/shop-stock";
import { todayIst } from "@/lib/iso-date";
import {
  duplicateGroups, outcomeText, parseCount, photoNote, shelfOutcome, shelfPhotoPath, shelfSummary, shelfUi as u,
  weeklySample, type ShelfEntry, type ShelfOutcome,
} from "@/lib/shelf-check";

export const Route = createFileRoute("/_authenticated/shelf-check")({
  head: () => ({ meta: [{ title: "Shelf check — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: ShelfCheckPage,
});

function ShelfCheckPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id;
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => void shops.refetch()} /> : !biz ? (
          <NotMember message={u.noShop} />
        ) : (
          <>
            {list.length > 1 && <ShopPicker list={list} value={biz} onChange={setPicked} />}
            <Check key={biz} biz={biz} />
          </>
        )}
      </main>
    </SiteShell>
  );
}

type Done = { entry_id: string; counted_qty: number; expected_qty: number };

function Check({ biz }: { biz: string }) {
  const { t } = useLang();
  const today = todayIst();
  const week = weekStart(today);
  const entries = useQuery({
    queryKey: ["shelf-entries", biz],
    queryFn: () => fetchAllExact<ShelfEntry>("entries", (from, to) =>
      supabase.from("shop_stock_entries").select("id, product_name, batch, quantity, bin, expiry_date", { count: "exact" })
        .eq("business_id", biz).order("id").range(from, to) as never),
  });
  const checks = useQuery({
    queryKey: ["shelf-checks", biz, week],
    queryFn: async () => {
      const { data, error } = await supabase.from("stock_checks").select("entry_id, counted_qty, expected_qty").eq("business_id", biz).eq("week_start", week);
      if (error) throw error;
      return (data ?? []) as Done[];
    },
  });
  if (entries.isLoading || checks.isLoading) return <Loading />;
  if (entries.error || checks.error || !entries.data) return <LoadFailed onRetry={() => { void entries.refetch(); void checks.refetch(); }} />;
  const all = entries.data;
  if (!all.length) return <p className="text-lg font-semibold">{t(u.none)}</p>;
  const byId = new Map(all.map((e) => [e.id, e]));
  const sample = weeklySample(all.filter((e) => e.quantity > 0).map((e) => e.id), biz, week).map((id) => byId.get(id)!);
  const done = new Map(checks.data!.map((c) => [c.entry_id, c]));
  const outcomes = sample.map((e) => {
    const c = done.get(e.id);
    return c ? shelfOutcome(c.expected_qty, c.counted_qty, e.expiry_date, today).outcome : undefined;
  });
  const s = shelfSummary(outcomes);
  const twice = duplicateGroups(all).filter((g) => g.some((e) => sample.includes(e)));
  const box = "rounded-2xl p-3 text-center";
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-5 gap-2 text-sm" aria-live="polite">
        <li className={`${box} bg-green-100 text-green-900`}><p className="text-2xl font-bold">{s.matched}</p>{t(u.matched)}</li>
        <li className={`${box} bg-amber-100 text-amber-900`}><p className="text-2xl font-bold">{s.short}</p>{t(u.short)}</li>
        <li className={`${box} bg-red-100 text-red-900`}><p className="text-2xl font-bold">{s.missing}</p>{t(u.missingN)}</li>
        <li className={`${box} bg-blue-100 text-blue-900`}><p className="text-2xl font-bold">{s.extra}</p>{t(u.extra)}</li>
        <li className={`${box} bg-muted`}><p className="text-2xl font-bold">{s.open}</p>{t(u.open)}</li>
      </ul>
      {s.open === 0 && <p role="status" className="rounded-xl bg-green-100 p-3 font-bold text-green-900">✓ {t(u.allDone)}</p>}
      {twice.length > 0 && (
        <section role="status" className="space-y-1 rounded-xl bg-red-100 p-3 text-red-900">
          <h2 className="font-bold">{t(u.twice)}</h2>
          {twice.map((g) => <p key={g[0]!.id}>{g[0]!.product_name}{g[0]!.batch ? ` · ${g[0]!.batch}` : ""} × {g.length}</p>)}
        </section>
      )}
      <ul className="space-y-3">
        {sample.map((e, i) => <Row key={e.id} biz={biz} week={week} today={today} entry={e} done={done.get(e.id)} outcome={outcomes[i]} />)}
      </ul>
    </div>
  );
}

function Row({ biz, week, today, entry, done, outcome }: { biz: string; week: string; today: string; entry: ShelfEntry; done: Done | undefined; outcome: ShelfOutcome | undefined }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const camera = useRef<HTMLInputElement>(null);
  const [count, setCount] = useState("");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);
  // One id per row until saved, so a retry after a lost answer never saves the count twice.
  const checkId = useRef(crypto.randomUUID());
  const save = useMutation({
    mutationFn: async (n: number) => {
      let path: string | null = null;
      if (photo) {
        path = shelfPhotoPath(biz, week, checkId.current);
        const up = await supabase.storage.from("shop-photos").upload(path, photo, { upsert: false, contentType: "image/jpeg" });
        // Same path on retry: "already exists" means the earlier upload worked (photos are never overwritten).
        if (up.error && !isAlreadyUploaded(up.error as { message?: string; statusCode?: string })) throw new Error("photo");
      }
      const { result } = shelfOutcome(entry.quantity, n, entry.expiry_date, today);
      const { error } = await supabase.from("stock_checks").insert({
        id: checkId.current, business_id: biz, entry_id: entry.id, week_start: week, expected_qty: entry.quantity, counted_qty: n, result, note: photoNote(path),
      });
      if (error && error.code !== "23505") throw error; // 23505 = this same check was already saved
    },
    onSuccess: () => { setMsg(null); void qc.invalidateQueries({ queryKey: ["shelf-checks", biz, week] }); },
    onError: (e) => setMsg(t(e instanceof Error && e.message === "photo" ? u.photoFailed : u.failed)),
  });
  const submit = (n: number | null) => { if (n === null) { setMsg(t(u.badCount)); return; } save.mutate(n); };
  const tone = outcome === "missing" ? "border-red-400" : outcome === "short" ? "border-amber-400" : outcome === "extra" ? "border-blue-400" : outcome ? "border-green-400" : "border-input";
  return (
    <li className={`space-y-2 rounded-2xl border-2 bg-card p-3 ${tone}`}>
      <p className="text-lg font-bold">{entry.product_name}{entry.batch && <span className="font-normal"> · {entry.batch}</span>}</p>
      <p className="text-sm">{t(u.bin)}: <strong>{entry.bin || "—"}</strong></p>
      {done ? (
        <p className="font-semibold">✓ {t(u.saved)}: {done.counted_qty} · {t(u.record)} {done.expected_qty} · {outcome && t(outcomeText[outcome])}</p>
      ) : skipped ? (
        <button type="button" className="min-h-12 w-full rounded-xl border-2 border-dashed font-semibold" onClick={() => setSkipped(false)}>{t(u.unsure)} — {t(u.retake)}</button>
      ) : (
        <>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={async (ev) => {
            const f = ev.target.files?.[0]; ev.target.value = "";
            if (f) { setPhoto(await compressImage(f, PHOTO)); checkId.current = crypto.randomUUID(); }
          }} />
          <button type="button" onClick={() => camera.current?.click()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary font-semibold text-primary">
            <Camera aria-hidden className="h-5 w-5" />{photo ? `✓ ${t(u.retake)}` : t(u.photo)}
          </button>
          <form className="flex gap-2" onSubmit={(ev) => { ev.preventDefault(); submit(parseCount(count)); }}>
            <input aria-label={`${t(u.count)} ${entry.product_name}`} placeholder={t(u.count)} inputMode="numeric" value={count} onChange={(ev) => setCount(ev.target.value)} className="min-h-12 w-32 rounded-xl border-2 border-input bg-background px-3 text-lg" />
            <button disabled={save.isPending} className="min-h-12 flex-1 rounded-xl bg-primary px-3 font-bold text-primary-foreground disabled:opacity-60">{t(u.save)}</button>
          </form>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={save.isPending} onClick={() => submit(0)} className="min-h-12 rounded-xl bg-red-100 font-bold text-red-900">{t(u.missing)}</button>
            <button type="button" onClick={() => setSkipped(true)} className="min-h-12 rounded-xl bg-muted font-semibold">{t(u.unsure)}</button>
          </div>
        </>
      )}
      {msg && <p role="alert" className="font-semibold text-destructive">{msg}</p>}
    </li>
  );
}
