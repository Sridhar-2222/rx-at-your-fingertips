import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { SayList } from "@/components/say-list";
import { JobNext, JobTabs, jobFrom } from "@/components/job-tabs";
import { SiteShell } from "@/components/site-shell";
import { AddToHome, useAppManifest } from "@/components/app-install";
import { MEDICINE_MANIFEST } from "@/lib/patient-shops";
import { ShopStatusStrip } from "@/components/shop-hours";
import { LoadError } from "@/components/load-error";
import { PickupAlerts } from "@/components/pickup-alerts";
import { PatientLocationShare } from "@/components/patient-location-share";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { UploadChoices } from "@/components/upload-choices";
import { savePrescriptionAndShare } from "@/lib/rx-share";
import { mUi, vaultFileOk } from "@/lib/modules";
import {
  preorderItems,
  buildShopJoin,
  parseItems,
  patientCanCancel,
  clearPendingCode,
  readPendingCode,
  psErrorText,
  psUi,
  statusText,
  type PreorderLine, collectText, paiseText } from "@/lib/patient-shops";

const SHOP_JOBS = ["order", "orders", "shops"] as const;
type ShopJob = (typeof SHOP_JOBS)[number];
export const Route = createFileRoute("/_authenticated/my-shops")({
  head: () => ({
    meta: [
      { title: "My chemist shops — Rx Fingertip" },
      {
        name: "description",
        content:
          "Browse patient services without a shop code; optionally join a pharmacy with consent or share your captured location.",
      },
      { property: "og:title", content: "My chemist shops — Rx Fingertip" },
      {
        property: "og:description",
        content:
          "Patient browsing, optional pharmacy joining and confirmed capture-only location sharing on Rx Fingertip.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: jobFrom(SHOP_JOBS),
  component: MyShopsPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
type Shop = { business_id: string; shop_name: string; status: string };

function MyShopsPage() {
  const { t } = useLang();
  useAppManifest(MEDICINE_MANIFEST); // installs as "భరోసే మెడిసిన్ · Bharose Medicine" (also the Play app's start page)
  const [joinOpen, setJoinOpen] = useState(() => !!readPendingCode());
  const shops = useQuery({
    queryKey: ["patient-shops"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_shops");
      if (error) throw error;
      return (data ?? []) as Shop[];
    },
  });
  const active = (shops.data ?? []).filter((s) => s.status === "active");
  const search = Route.useSearch();
  // One screen, one job: Order (default once a shop is joined), My orders, My shops.
  const job: ShopJob | undefined = search.job;
  const JOBS = [ { id: "order", label: { en: "Order medicines", te: "మందులు ఆర్డర్" } }, { id: "orders", label: { en: "My orders", te: "నా ఆర్డర్లు" } }, { id: "shops", label: { en: "My shops", te: "నా షాపులు" } }, ];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <AddToHome />
        <JobTabs to="/my-shops" current={job} jobs={JOBS} title={psUi.myShops} />
        <ShopStatusStrip shops={active} />
        {job === "order" && (active.length > 0 ? <PreorderForm shops={active} /> : shops.isSuccess && (
          <p className="rounded-xl bg-muted p-3 font-semibold">{t({ en: "Join a shop first: tap My shops.", te: "ముందు ఒక షాప్‌లో చేరండి: నా షాపులు నొక్కండి." })}</p>
        ))}
        {job === "orders" && <><PickupAlerts showViewLink={false} /><MyPreorders /></>}
        {job === "shops" && <>
        <nav className="flex flex-col gap-3">
          <Button asChild className="min-h-14 h-auto whitespace-normal py-3 text-base">
            <Link to="/my-health">← {t(psUi.patientHome)}</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="min-h-12 h-auto whitespace-normal py-3 text-base"
          >
            <Link to="/directory">{t(psUi.browse)} →</Link>
          </Button>
        </nav>
        <PatientLocationShare shops={active} />
        <section className="space-y-3 border-t pt-3">
          <Button
            type="button"
            variant="ghost"
            aria-expanded={joinOpen}
            aria-controls="optional-pharmacy-join"
            onClick={() => setJoinOpen((open) => !open)}
            className="min-h-12 h-auto w-full justify-start whitespace-normal text-left text-base"
          >
            {t(psUi.joinOptional)} {joinOpen ? "−" : "+"}
          </Button>
          <div id="optional-pharmacy-join">{joinOpen && <JoinForm />}</div>
        </section>
        <section className="space-y-2" aria-busy={shops.isPending}>
          {shops.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
          {shops.error && <LoadError onRetry={() => shops.refetch()} />}
          {shops.data?.length === 0 && <p>{t(psUi.noShops)}</p>}
          <ul className="space-y-2">
            {shops.data?.map((s) => (
              <ShopRow key={s.business_id} s={s} />
            ))}
          </ul>
        </section>
        </>}
        <JobNext to="/my-shops" current={job} jobs={JOBS} />
      </div>
    </SiteShell>
  );
}

function JoinForm() {
  const { t } = useLang();
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    const pending = readPendingCode();
    if (pending) setCode(pending);
  }, []);
  const join = useMutation({
    mutationFn: async () => {
      const request = buildShopJoin(code, consent);
      if ("error" in request) throw new Error(request.error);
      const { error } = await supabase.rpc("join_shop", request);
      if (error) throw new Error(error.message);
      const { data } = await supabase.rpc("preview_join_code", { p_code: request.p_code });
      return data?.[0]?.shop_name ?? "";
    },
    onSuccess: (name) => {
      clearPendingCode();
      setCode("");
      setConsent(false);
      setMsg({ ok: true, text: t(psUi.joinedOk).replace("{shop}", name) });
      qc.invalidateQueries({ queryKey: ["patient-shops"] });
    },
    onError: (e) => setMsg({ ok: false, text: t(psErrorText((e as Error).message)) }),
  });
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        join.mutate();
      }}
      className="space-y-2 rounded-2xl border-2 bg-card p-4"
    >
      <h2 className="text-xl font-bold text-primary">{t(psUi.joinTitle)}</h2>
      <label className="block font-semibold">
        {t(psUi.joinCode)}
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={12}
          autoCapitalize="characters"
          autoComplete="off"
          aria-describedby="code-hint"
          className={`${input} font-mono uppercase tracking-widest`}
        />
      </label>
      <p id="code-hint" className="text-sm text-muted-foreground">
        {t(psUi.joinCodeHint)}
      </p>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0"
        />
        {t(psUi.joinConsent)}
      </label>
      {msg && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={msg.ok ? "font-semibold text-primary" : "text-destructive"}
        >
          {msg.text}
        </p>
      )}
      <Button
        type="submit"
        disabled={join.isPending || !consent || !code.trim()}
        className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50"
      >
        {t(psUi.join)}
      </Button>
    </form>
  );
}

function ShopRow({ s }: { s: Shop }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const leave = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("leave_shop", { p_business: s.business_id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patient-shops"] });
      qc.invalidateQueries({ queryKey: ["patient-preorders"] });
    },
  });
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3">
      <span className="min-w-0 break-words font-bold">{s.shop_name}</span>
      <span className="flex items-center gap-2">
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-bold ${s.status === "active" ? "bg-secondary" : "bg-muted text-muted-foreground"}`}
        >
          {t(s.status === "active" ? psUi.joined : psUi.left)}
        </span>
        {s.status === "active" && (
          <button
            type="button"
            disabled={leave.isPending}
            onClick={() => {
              if (confirm(t(psUi.confirmLeave))) leave.mutate();
            }}
            className="min-h-11 rounded-lg border-2 px-3 text-sm"
          >
            {t(psUi.leave)}
          </button>
        )}
      </span>
      {leave.error && (
        <p role="alert" className="w-full text-destructive">
          {t(psErrorText(leave.error.message))}
        </p>
      )}
    </li>
  );
}

const blank = (): PreorderLine => ({ name: "", qty: "1" });

async function alertShop(preorder: string) {
  try {
    const { data } = await supabase.auth.getSession();
    await fetch("/api/push-preorder-new", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ preorder }) });
  } catch { /* no alert; the shop still sees it on Rx Desk */ }
}

function PreorderForm({ shops }: { shops: Shop[] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [biz, setBiz] = useState(shops[0]!.business_id);
  const [lines, setLines] = useState<PreorderLine[]>([blank()]);
  const [note, setNote] = useState("");
  const [rx, setRx] = useState<File | null>(null);
  const [request, setRequest] = useState(() => crypto.randomUUID());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const shopId = shops.some((s) => s.business_id === biz) ? biz : shops[0]!.business_id;
  const send = useMutation({
    mutationFn: async (said?: PreorderLine[]) => {
      const r = preorderItems(said ?? lines, note, !!rx, t(psUi.asPerRx));
      if ("error" in r) throw new Error(r.error);
      // Prescription first: saved privately and shared with this shop for 3 days (patient's own consent).
      if (rx) await savePrescriptionAndShare(rx, shopId, 3, t(mUi.prescription));
      const { data: id, error } = await supabase.rpc("submit_preorder", {
        p_business: shopId,
        p_request: request,
        p_note: note.trim(),
        p_items: r.items,
      });
      if (error) throw new Error(error.message);
      // One loop (#682): ring the shop's phones (no medicine names). Best effort; the request is already saved.
      if (typeof id === "string") void alertShop(id);
    },
    onSuccess: () => {
      setLines([blank()]);
      setNote("");
      setRx(null);
      setRequest(crypto.randomUUID());
      setMsg({ ok: true, text: t(psUi.sent) });
      qc.invalidateQueries({ queryKey: ["patient-preorders"] });
    },
    onError: (e) => setMsg({ ok: false, text: t(psErrorText((e as Error).message)) }),
  });
  const set = (i: number, p: Partial<PreorderLine>) =>
    setLines(lines.map((l, j) => (j === i ? { ...l, ...p } : l)));
  return (
    <>
    {/* Owner, 21 Nov 2026: say the whole list → check → one tap sends it to the shop. */}
    <SayList
      title={{ en: "🎤 Say your medicines", te: "🎤 మీ మందులు చెప్పండి" }}
      action={{ en: "📤 Send to my shop", te: "📤 నా షాప్‌కు పంపు" }}
      busy={send.isPending}
      onAction={async (said) => {
        setMsg(null);
        try { await send.mutateAsync(said.map((x) => ({ name: x.name, qty: String(x.qty) }))); return true; } catch { return false; }
      }}
    />
    {msg && (
      <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "rounded-xl bg-primary/10 p-3 font-bold text-primary" : "font-semibold text-destructive"}>
        {msg.text}
      </p>
    )}
    {/* Owner, 22 Nov 2026: one box is enough; typing line by line, a prescription photo and a note are folded. */}
    <details className="rounded-2xl border-2 bg-card">
    <summary className="min-h-12 cursor-pointer px-4 py-3 font-semibold text-primary">{t({ en: "✏️ Type one by one / add prescription photo", te: "✏️ ఒక్కొక్కటి టైప్ / ప్రిస్క్రిప్షన్ ఫోటో" })}</summary>
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        send.mutate(undefined);
      }}
      className="space-y-3 p-4 pt-0"
    >
      {shops.length > 1 && (
        <label className="block font-semibold">
          {t(psUi.shop)}
          <select value={shopId} onChange={(e) => setBiz(e.target.value)} className={input}>
            {shops.map((s) => (
              <option key={s.business_id} value={s.business_id}>
                {s.shop_name}
              </option>
            ))}
          </select>
        </label>
      )}
      {lines.map((l, i) => (
        <div key={i} className="grid grid-cols-[1fr_5rem] gap-2">
          <label className="block min-w-0 font-semibold">
            {t(psUi.medicine)} {i + 1}
            <input
              value={l.name}
              onChange={(e) => set(i, { name: e.target.value })}
              maxLength={120}
              className={input}
            />
          </label>
          <label className="block min-w-0 font-semibold">
            {t(psUi.qty)}
            <input
              value={l.qty}
              onChange={(e) => set(i, { qty: e.target.value })}
              inputMode="numeric"
              maxLength={4}
              className={input}
            />
          </label>
          {lines.length > 1 && (
            <button
              type="button"
              onClick={() => setLines(lines.filter((_, j) => j !== i))}
              className="col-span-2 min-h-11 justify-self-start rounded-lg px-2 text-sm underline"
            >
              {t(psUi.removeLine)}
            </button>
          )}
        </div>
      ))}
      {lines.length < 20 && (
        <button
          type="button"
          onClick={() => setLines([...lines, blank()])}
          className="min-h-11 w-full rounded-lg border-2 border-dashed font-semibold"
        >
          {t(psUi.addLine)}
        </button>
      )}
      <div className="space-y-2 rounded-lg border-2 border-dashed border-primary p-3">
        <p className="font-semibold">{t(psUi.rxAttach)}</p>
        <UploadChoices
          disabled={send.isPending}
          onFiles={(files) => {
            const f = files[0];
            if (f && vaultFileOk(f)) {
              setRx(f);
              setMsg(null);
            } else setMsg({ ok: false, text: t(psUi.rxBad) });
          }}
        />
        {rx && (
          <p className="text-sm">
            ✓ {rx.name}{" "}
            <button type="button" className="underline" onClick={() => setRx(null)}>
              ×
            </button>
          </p>
        )}
      </div>
      <label className="block font-semibold">
        {t(psUi.note)}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          rows={2}
          className={`${input} py-2`}
        />
      </label>
      <button
        disabled={send.isPending}
        className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50"
      >
        {t(psUi.send)}
      </button>
    </form>
    </details>
    </>
  );
}

function MyPreorders() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["patient-preorders"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_preorders");
      if (error) throw error;
      return data ?? [];
    },
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("cancel_preorder", { p_id: id });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["patient-preorders"] }),
  });
  return (
    <section className="space-y-2" aria-busy={list.isPending}>
      <h2 className="text-xl font-bold text-primary">{t(psUi.myPreorders)}</h2>
      {list.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
      {list.error && <LoadError onRetry={() => list.refetch()} />}
      {list.data?.length === 0 && <p>{t(psUi.empty)}</p>}
      {cancel.error && (
        <p role="alert" className="text-destructive">
          {t(psErrorText(cancel.error.message))}
        </p>
      )}
      <ul className="space-y-2">
        {list.data?.map((o) => (
          <li key={o.id} className="rounded-xl border bg-card p-3">
            <div className="flex flex-wrap justify-between gap-2">
              <b className="min-w-0 break-words">{o.shop_name}</b>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${o.status === "ready" || o.status === "arranging" ? "bg-accent text-accent-foreground" : "bg-secondary"}`}
              >
                {t(statusText[o.status] ?? statusText["requested"]!)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(o.created_at).toLocaleString()}
            </p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {parseItems(o.items).map((it, i) => (
                <li key={i} className="break-words">
                  {it.name} × {it.qty}
                </li>
              ))}
            </ul>
            {o.note && <p className="mt-1 break-words text-sm">{o.note}</p>}
            {o.shop_reply && (
              <p className="mt-1 break-words text-sm font-semibold">
                {t(psUi.shopSays)} {o.shop_reply}
              </p>
            )}
            {(o.price_paise != null || o.collect_by) && (
              <p className="mt-1 text-sm font-semibold">
                {o.price_paise != null && <>{t(psUi.priceIs)}: {paiseText(o.price_paise)} </>}
                {o.collect_by && <>· {t(psUi.collectAt)}: {collectText(o.collect_by, lang === "te")}</>}
              </p>
            )}
            {patientCanCancel(o.status) && (
              <button
                type="button"
                disabled={cancel.isPending}
                onClick={() => {
                  if (confirm(t(psUi.confirmCancel))) cancel.mutate(o.id);
                }}
                className="mt-2 min-h-11 rounded-lg border-2 px-3 text-sm"
              >
                {t(psUi.cancel)}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
