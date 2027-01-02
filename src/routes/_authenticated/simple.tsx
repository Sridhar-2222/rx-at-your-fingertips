// Simple chemist screen (owner, 12 Nov 2026): buttons only. Shortage list = one photo -> read by Gemini Flash
// (/api/shortage-read) -> order to the linked distributor. Feedback is only a flash message. Lines that could not
// go into the order are listed as "Not uploaded". Stock photos use the existing quick-photo flow (/photo-pilot).
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ClipboardList, Loader2 } from "lucide-react";
import { LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { OrderAlertButton } from "@/components/order-alert-button";
import { SiteShell } from "@/components/site-shell";
import { HandoverCheck, HandoverShow, useHandoverDone } from "@/components/handover-code";
import { useMyShops } from "@/hooks/use-my-shops";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { tellTrade } from "@/lib/tell-trade";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, PHOTO } from "@/lib/image-compress";
import { clearPending, keepPending, loadPending, type PendingShortage } from "@/lib/simple-store";
import {
  answerItems, inviteText, missingFromNote, notUploaded, typedItems, orderBadge, orderItems, orderNote, simpleUi as u, type SimpleLine,
  alreadyStored, orderPhotoPath, pickDistributor,
} from "@/lib/simple";
import { tradeOrderReady } from "@/lib/handover";

export const Route = createFileRoute("/_authenticated/simple")({ component: SimplePage });

type Flash = { tone: "ok" | "bad"; text: string; retry?: boolean; list?: string[] };
const big =
  "flex min-h-28 w-full items-center justify-center gap-3 rounded-2xl bg-primary px-4 text-2xl font-bold text-primary-foreground shadow active:scale-[0.98] disabled:opacity-60";

function SimplePage() {
  const shops = useMyShops();
  const { session, ready } = useSession();
  const list = shops.data ?? [];
  const shop = list.find((s) => s.businesses?.kind === "chemist")?.business_id;
  const dist = list.find((s) => s.businesses?.kind === "distributor")?.business_id;
  const user = session?.user.id;
  const [role, setRoleState] = useState<"chemist" | "distributor">(() => {
    try { return localStorage.getItem("rxf-simple-role") === "distributor" ? "distributor" : "chemist"; } catch { return "chemist"; }
  });
  const setRole = (r: "chemist" | "distributor") => { setRoleState(r); try { localStorage.setItem("rxf-simple-role", r); } catch { /* ignore */ } };
  return (
    <SiteShell>
      <main data-voice-state={!ready || shops.isLoading ? "loading" : shops.error ? "error" : !user ? "signed-out" : !shop && !dist ? "no-shop" : undefined} className="mx-auto max-w-md space-y-5 px-4 py-6">
        <BackHome />
        {!ready || shops.isLoading ? (
          <Loader2 className="mx-auto size-10 animate-spin text-primary" aria-label="…" />
        ) : shops.error ? (
          <LoadFailed onRetry={() => void shops.refetch()} />
        ) : (shop || dist) && user ? (
          <>
            {shop && dist && <RoleSwitch role={role} onChange={setRole} />}
            {shop && (role === "chemist" || !dist)
              ? <Simple key={`${user}:${shop}`} shop={shop} user={user} />
              : <DistributorSimple key={`${user}:${dist}`} shop={dist!} />}
          </>
        ) : (
          <NotMember setupTo="/welcome" message={{ en: "No pharmacy or distributor is linked to this sign-in. Set up your shop, or use the account button to switch to your existing shop account.", te: "ఈ లాగిన్‌కు ఫార్మసీ లేదా డిస్ట్రిబ్యూటర్ లింక్ కాలేదు. షాప్ సెటప్ చేయండి లేదా ఖాతా బటన్‌తో మీ షాప్ ఖాతాకు మారండి." }} />
        )}
      </main>
    </SiteShell>
  );
}

function Simple({ shop, user }: { shop: string; user: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [busy, setBusy] = useState(false);
  const [choose, setChoose] = useState<PendingShortage | null>(null);
  const [lastDist, setLastDist] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  // One request id per typed list: a retry after a lost answer returns the same order, never a second one.
  const typedReq = useRef<string>(crypto.randomUUID());

  async function sendTyped() {
    const items = typedItems(typed);
    const list = links.data ?? [];
    const distributor = pickDistributor(lastDist, list.map((l) => l.partner_id));
    if (!items.length || !distributor) return;
    setBusy(true);
    const { error } = await supabase.rpc("submit_order", { p_chemist: shop, p_distributor: distributor, p_request: typedReq.current, p_note: "", p_items: items });
    setBusy(false);
    if (error) { setFlash({ tone: "bad", text: t(u.failed) }); return; }
    typedReq.current = crypto.randomUUID();
    setTyping(false); setTyped("");
    setFlash({ tone: "ok", text: t(u.sent).replace("{n}", String(items.length)) });
    void qc.invalidateQueries({ queryKey: ["simple-orders", shop] });
  }

  const links = useQuery({
    queryKey: ["simple-links", shop],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_trade_links", { p_business: shop });
      if (error) throw error;
      return (data ?? []).filter((l) => l.status === "active" && l.i_am === "chemist");
    },
  });

  // Reminder: a photo that was not sent last time is still on the phone.
  useEffect(() => {
    void loadPending(user, shop).then((p) => { if (p) setFlash({ tone: "bad", text: t(u.pending), retry: true }); }).catch(() => {});
  }, [user, shop]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(p: PendingShortage) {
    setBusy(true);
    setFlash(null);
    try {
      // Order already placed earlier; only the photo is missing.
      if (p.order) {
        if (!(await attachPhoto(shop, p.order, p.id, p.file))) { setFlash({ tone: "bad", text: t(u.photoMissing), retry: true }); return; }
        await clearPending(user, shop);
        setFlash({ tone: "ok", text: t(u.sent).replace("{n}", String(p.sent ?? 0)) });
        void qc.invalidateQueries({ queryKey: ["simple-orders", shop] });
        return;
      }
      const list = (await links.refetch()).data ?? links.data ?? [];
      if (!list.length) { setFlash({ tone: "bad", text: t(u.noDistributor) }); return; }
      const distributor = pickDistributor(p.distributor, list.map((l) => l.partner_id));
      if (!distributor) { const { distributor: _gone, ...rest } = p; void _gone; setChoose(rest); return; }
      const job = { ...p, distributor };
      await keepPending(user, job);
      const { data: s } = await supabase.auth.getSession();
      const form = new FormData();
      form.set("shop", shop);
      form.set("photo", job.file, "shortage.jpg");
      let res: Response;
      try {
        res = await fetch("/api/shortage-read", { method: "POST", body: form, headers: { authorization: `Bearer ${s.session?.access_token ?? ""}` } });
      } catch { setFlash({ tone: "bad", text: t(u.failed), retry: true }); return; }
      const body = (await res.json().catch(() => null)) as { ok?: boolean; lines?: SimpleLine[]; error?: string } | null;
      if (!res.ok || !body?.ok || !body.lines) {
        setFlash({ tone: "bad", text: t(body?.error === "not_configured" ? u.notSetUp : u.failed), retry: body?.error !== "not_configured" });
        return;
      }
      setLastDist(distributor);
      const items = orderItems(body.lines);
      const missing = notUploaded(body.lines);
      if (!items.length) {
        await clearPending(user, shop);
        setFlash({ tone: "bad", text: t(u.noneRead), list: missing });
        return;
      }
      const { data: orderId, error } = await supabase.rpc("submit_order", {
        p_chemist: shop, p_distributor: distributor, p_request: job.id, p_note: orderNote(missing), p_items: items,
      });
      if (error) { setFlash({ tone: "bad", text: t(u.failed), retry: true }); return; }
      // The order stands either way; a missing photo is shown and retried, never hidden.
      if (orderId && !(await attachPhoto(shop, orderId, job.id, job.file))) {
        await keepPending(user, { ...job, order: orderId, sent: items.length }).catch(() => {});
        setFlash({ tone: "bad", text: t(u.photoMissing), retry: true, list: missing });
        void qc.invalidateQueries({ queryKey: ["simple-orders", shop] });
        return;
      }
      await clearPending(user, shop);
      setFlash({ tone: "ok", text: t(u.sent).replace("{n}", String(items.length)), list: missing });
      void qc.invalidateQueries({ queryKey: ["simple-orders", shop] });
    } catch {
      setFlash({ tone: "bad", text: t(u.failed), retry: true });
    } finally {
      setBusy(false);
    }
  }

  async function picked(files: FileList | null) {
    const raw = files?.[0];
    if (!raw) return;
    setBusy(true);
    try {
      const file = await compressImage(raw, PHOTO);
      const p: PendingShortage = { id: crypto.randomUUID(), shop, file };
      try { await keepPending(user, p); } catch { /* phone storage full: still try to send */ }
      await send(p);
    } finally {
      setBusy(false);
    }
  }

  async function retry() {
    const p = await loadPending(user, shop).catch(() => undefined);
    if (p) await send(p);
    else camera.current?.click();
  }

  return (
    <>
      {flash && (
        <div role="status" className={`space-y-2 rounded-2xl p-4 text-lg font-semibold ${flash.tone === "ok" ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>
          <p>{flash.text}</p>
          {!!flash.list?.length && (
            <div className="rounded-xl bg-white/70 p-3 text-base font-normal text-red-900">
              <p className="font-bold">{t(u.notUploaded)}</p>
              <ul className="list-disc pl-5">{flash.list.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          )}
          {!!flash.list?.length && !typing && (
            <button type="button" onClick={() => { setTyped(flash.list!.join("\n")); setTyping(true); }}
              className="min-h-14 w-full rounded-xl border-2 border-current bg-white text-xl font-bold">{t(u.typeIt)}</button>
          )}
          {typing && (
            <div className="space-y-2">
              <textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={5}
                className="w-full rounded-xl border p-3 text-lg font-normal text-foreground" />
              <button type="button" onClick={() => void sendTyped()} disabled={busy || !typedItems(typed).length}
                className="min-h-14 w-full rounded-xl bg-primary text-xl font-bold text-primary-foreground">{t(u.send)}</button>
            </div>
          )}
          {flash.retry && (
            <button type="button" onClick={() => void retry()} disabled={busy} className="min-h-14 w-full rounded-xl bg-red-700 text-xl font-bold text-white">
              {t(u.retry)}
            </button>
          )}
        </div>
      )}

      {choose ? (
        <div className="space-y-3">
          <p className="text-xl font-bold">{t(u.distributor)}</p>
          {(links.data ?? []).map((l) => (
            <button key={l.partner_id} type="button" className={big} onClick={() => { const p = { ...choose, distributor: l.partner_id }; setChoose(null); void send(p); }}>
              {l.partner_name}
            </button>
          ))}
        </div>
      ) : (
        <>
          <button type="button" className={big} disabled={busy} onClick={() => camera.current?.click()}>
            {busy ? <Loader2 className="size-8 animate-spin" /> : <ClipboardList className="size-8" />}
            {t(u.shortage)}
          </button>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden
            onChange={(e) => { const f = e.target.files; void picked(f).finally(() => { e.target.value = ""; }); }} />
          <button type="button" className="min-h-14 w-full rounded-xl border-2 border-primary px-4 text-lg font-bold text-primary" disabled={busy} onClick={() => gallery.current?.click()}>
            {t({ en: "Upload shortage photo from gallery", te: "గ్యాలరీ నుండి కొరత ఫోటో అప్‌లోడ్ చేయండి" })}
          </button>
          <input ref={gallery} type="file" accept="image/*" hidden
            onChange={(e) => { const f = e.target.files; void picked(f).finally(() => { e.target.value = ""; }); }} />
          <Link to="/purchase-invoice" className="flex min-h-14 items-center justify-center rounded-xl border-2 border-primary px-4 text-lg font-bold text-primary">
            {t({ en: "Upload purchase bill", te: "కొనుగోలు బిల్లు అప్‌లోడ్ చేయండి" })}
          </Link>
          <Link to="/shop-stock" className={big}>
            <Camera className="size-8" />
            {t(u.stock)}
          </Link>
        </>
      )}

      {links.data && <LinkDistributor shop={shop} first={!links.data.length} onLinked={() => void links.refetch()} />}
      <OrderAlertButton />
      <MyOrders shop={shop} />
      <Link to="/pharmacy" className="block py-4 text-center text-base text-muted-foreground underline">{t(u.more)}</Link>
    </>
  );
}

function MyOrders({ shop }: { shop: string }) {
  const { t } = useLang();
  const orders = useQuery({
    queryKey: ["simple-orders", shop],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("id, status, note, created_at")
        .eq("chemist_id", shop).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      const rows = data ?? [];
      if (!rows.length) return [];
      const { data: items, error: e2 } = await supabase.rpc("list_order_items_for_party", { p_business: shop, p_order_ids: rows.map((r) => r.id) });
      if (e2) throw e2;
      return rows.map((r) => ({
        ...r,
        items: (items ?? []).filter((i) => i.order_id === r.id),
      }));
    },
    refetchInterval: 30_000,
  });
  if (!orders.data?.length) return null;
  const badge = { waiting: "bg-amber-100 text-amber-900", confirmed: "bg-green-100 text-green-900", partial: "bg-blue-100 text-blue-900", notSupplied: "bg-red-100 text-red-900" };
  return (
    <section className="space-y-3 pt-2">
      <h2 className="text-xl font-bold text-primary">{t(u.orders)}</h2>
      {orders.data.map((o) => {
        const b = orderBadge(o.status);
        const missing = missingFromNote(o.note);
        const notSupplied = b === "waiting" ? [] : o.items.filter((i) => Number(i.confirmed_qty ?? 0) === 0).map((i) => i.product_name);
        return (
          <div key={o.id} className="space-y-1 rounded-2xl border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base">{new Date(o.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {o.items.length}</span>
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${badge[b]}`}>{t(u[b === "notSupplied" ? "notSupplied" : b])}</span>
            </div>
            {!!missing.length && <p className="text-sm text-red-800"><b>{t(u.notUploaded)}:</b> {missing.join(", ")}</p>}
            {!!notSupplied.length && b !== "notSupplied" && <p className="text-sm text-red-800"><b>{t(u.unavailable)}:</b> {notSupplied.join(", ")}</p>}
            {tradeOrderReady(o.status) && <HandoverShow kind="trade_order" refId={o.id} />}
          </div>
        );
      })}
    </section>
  );
}

/** Keep the shortage photo with the order (bucket order-files, path chemist/order/<photo id>.jpg).
 *  The photo id is the pending job id, so retries reuse one file and one attachment row. True when attached. */
async function attachPhoto(shop: string, order: string, photoId: string, file: Blob): Promise<boolean> {
  try {
    const path = orderPhotoPath(shop, order, photoId);
    const up = await supabase.storage.from("order-files").upload(path, file, { contentType: "image/jpeg", upsert: false });
    if (up.error && !alreadyStored(up.error as { message?: string; statusCode?: string })) return false;
    const { error } = await supabase.rpc("attach_order_file", { p_id: photoId, p_order: order, p_path: path, p_name: "shortage-list.jpg", p_mime: "image/jpeg" });
    return !error;
  } catch { return false; }
}

/** Signed links (10 min) to the shortage photos of these orders, for the distributor. */
async function orderPhotos(orderIds: string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (!orderIds.length) return out;
  const { data } = await supabase.from("order_attachments").select("order_id, file_path, mime_type").in("order_id", orderIds);
  for (const a of data ?? []) {
    if (!a.mime_type.startsWith("image/")) continue;
    const { data: s } = await supabase.storage.from("order-files").createSignedUrl(a.file_path, 600);
    if (s?.signedUrl) out.set(a.order_id, [...(out.get(a.order_id) ?? []), s.signedUrl]);
  }
  return out;
}

type PartyItem = { id: string; order_id: string; product_name: string; requested_qty: number; confirmed_qty: number | null };

/** Distributor: new chemist orders, one tap per line (Supply / Not available), then Confirm. */
function DistributorSimple({ shop }: { shop: string }) {
  const { t } = useLang();
  const [flash, setFlash] = useState<Flash | null>(null);
  const orders = useQuery({
    queryKey: ["simple-dist-orders", shop],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("id, chemist_id, status, note, created_at")
        .eq("distributor_id", shop).order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      const rows = data ?? [];
      const { data: links } = await supabase.rpc("list_trade_links", { p_business: shop });
      const names = new Map((links ?? []).map((l) => [l.partner_id, l.partner_name]));
      if (!rows.length) return [];
      const { data: items, error: e2 } = await supabase.rpc("list_order_items_for_party", { p_business: shop, p_order_ids: rows.map((r) => r.id) });
      if (e2) throw e2;
      const photos = await orderPhotos(rows.filter((r) => r.status === "submitted").map((r) => r.id));
      return rows.map((r) => ({ ...r, from: names.get(r.chemist_id) ?? "", photos: photos.get(r.id) ?? [], items: ((items ?? []) as PartyItem[]).filter((i) => i.order_id === r.id) }));
    },
    refetchInterval: 30_000,
  });
  const open = (orders.data ?? []).filter((o) => o.status === "submitted");
  const done = (orders.data ?? []).filter((o) => o.status !== "submitted").slice(0, 10);
  const delivered = useHandoverDone("trade_order", done.filter((o) => tradeOrderReady(o.status)).map((o) => o.id));
  return (
    <>
      {flash && (
        <div role="status" className={`rounded-2xl p-4 text-lg font-semibold ${flash.tone === "ok" ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{flash.text}</div>
      )}
      <MyCode shop={shop} />
      <h1 className="text-2xl font-bold text-primary">{t(u.incoming)}</h1>
      {orders.isLoading ? <Loader2 className="mx-auto size-10 animate-spin text-primary" /> : !open.length && <p className="text-lg">{t(u.noNew)}</p>}
      {open.map((o) => <IncomingOrder key={o.id} order={o} shop={shop} onDone={setFlash} />)}
      {!!done.length && (
        <section className="space-y-2 pt-2">
          <h2 className="text-xl font-bold text-primary">{t(u.answered)}</h2>
          {done.map((o) => {
            const b = orderBadge(o.status);
            return (
              <div key={o.id} className="space-y-2 rounded-2xl border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span>{o.from} · {o.items.length}</span>
                  <span className="rounded-full bg-muted px-3 py-1 text-sm font-bold">{t(u[b])}</span>
                </div>
                {tradeOrderReady(o.status) && delivered.data && <HandoverCheck kind="trade_order" refId={o.id} done={delivered.data.has(o.id)} />}
              </div>
            );
          })}
        </section>
      )}
      <Link to="/pharmacy" className="block py-4 text-center text-base text-muted-foreground underline">{t(u.more)}</Link>
    </>
  );
}

function IncomingOrder({ order, shop, onDone }: {
  order: { id: string; from: string; note: string | null; created_at: string; items: PartyItem[]; photos: string[] };
  shop: string; onDone: (f: Flash) => void;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [off, setOff] = useState<Set<string>>(new Set());
  const [qty, setQty] = useState<Record<string, number>>({});
  const missing = missingFromNote(order.note);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("respond_order", { p_order: order.id, p_reject: false, p_items: answerItems(order.items, off, qty) });
      if (error) throw error;
    },
    onSuccess: () => { onDone({ tone: "ok", text: t(u.orderConfirmed) }); void qc.invalidateQueries({ queryKey: ["simple-dist-orders", shop] }); void tellTrade({ order: order.id }); },
    onError: () => onDone({ tone: "bad", text: t(u.confirmFailed) }),
  });
  const toggle = (id: string, unavailable: boolean) => setOff((s) => { const n = new Set(s); if (unavailable) n.add(id); else n.delete(id); return n; });
  return (
    <div className="space-y-3 rounded-2xl border-2 border-primary/30 p-3">
      <p className="text-lg font-bold">{order.from}</p>
      {order.photos.map((src) => (
        <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="" className="max-h-72 w-full rounded-xl border object-contain" /></a>
      ))}
      <ul className="space-y-2">
        {order.items.map((i) => (
          <li key={i.id} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-lg">{i.product_name}</p>
              <input type="number" inputMode="numeric" min={0} max={Number(i.requested_qty)} disabled={off.has(i.id)}
                value={off.has(i.id) ? 0 : (qty[i.id] ?? Number(i.requested_qty))}
                onChange={(e) => setQty((q) => ({ ...q, [i.id]: Number(e.target.value) }))}
                className="h-12 w-20 rounded-xl border text-center text-lg" aria-label={i.product_name} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => toggle(i.id, false)}
                className={`min-h-12 rounded-xl text-lg font-bold ${off.has(i.id) ? "border" : "bg-green-600 text-white"}`}>{t(u.supply)}</button>
              <button type="button" onClick={() => toggle(i.id, true)}
                className={`min-h-12 rounded-xl text-lg font-bold ${off.has(i.id) ? "bg-red-600 text-white" : "border"}`}>{t(u.unavailable)}</button>
            </div>
          </li>
        ))}
      </ul>
      {!!missing.length && <p className="text-sm text-red-800"><b>{t(u.notUploaded)}:</b> {missing.join(", ")}</p>}
      <button type="button" className={big} disabled={save.isPending} onClick={() => save.mutate()}>
        {save.isPending ? <Loader2 className="size-8 animate-spin" /> : t(u.confirm)}
      </button>
    </div>
  );
}

function RoleSwitch({ role, onChange }: { role: "chemist" | "distributor"; onChange: (r: "chemist" | "distributor") => void }) {
  const { t } = useLang();
  const b = (on: boolean) => `min-h-12 rounded-xl text-lg font-bold ${on ? "bg-primary text-primary-foreground" : "border"}`;
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className={b(role === "chemist")} onClick={() => onChange("chemist")}>{t(u.asChemist)}</button>
      <button type="button" className={b(role === "distributor")} onClick={() => onChange("distributor")}>{t(u.asDistributor)}</button>
    </div>
  );
}

/** Chemist enters the distributor's code (accept_trade_invite). Big when no distributor is linked yet, small otherwise. */
function LinkDistributor({ shop, first, onLinked }: { shop: string; first: boolean; onLinked: () => void }) {
  const { t } = useLang();
  const [open, setOpen] = useState(first);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<Flash | null>(null);
  const [busy, setBusy] = useState(false);
  async function link() {
    setBusy(true);
    const { error } = await supabase.rpc("accept_trade_invite", { p_chemist: shop, p_code: code });
    setBusy(false);
    if (error) { setMsg({ tone: "bad", text: t(error.message.includes("already_linked") ? u.linked : u.badCode) }); return; }
    setMsg({ tone: "ok", text: t(u.linked) }); setCode(""); setOpen(false); onLinked();
  }
  return (
    <div className="space-y-2">
      {msg && <p className={`rounded-xl p-3 text-lg font-semibold ${msg.tone === "ok" ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.text}</p>}
      {open ? (
        <div className="flex gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t(u.code)} autoCapitalize="characters"
            className="h-14 min-w-0 flex-1 rounded-xl border px-3 text-xl tracking-widest" />
          <button type="button" onClick={() => void link()} disabled={busy || code.trim().length < 4}
            className="h-14 rounded-xl bg-primary px-5 text-xl font-bold text-primary-foreground">{t(u.link)}</button>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="w-full py-2 text-center text-base text-muted-foreground underline">{t(u.linkDistributor)}</button>
      )}
    </div>
  );
}

/** Distributor makes a 14-day code (create_trade_invite) and sends it to a chemist. */
function MyCode({ shop }: { shop: string }) {
  const { t, lang } = useLang();
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  async function make() {
    setFailed(false);
    const { data, error } = await supabase.rpc("create_trade_invite", { p_distributor: shop });
    if (error || !data) { setFailed(true); return; }
    setCode(data);
  }
  if (!code) return (
    <div className="space-y-1">
      {failed && <p className="rounded-xl bg-red-100 p-3 text-lg font-semibold text-red-900">{t(u.confirmFailed)}</p>}
      <button type="button" onClick={() => void make()} className="w-full py-2 text-center text-base text-muted-foreground underline">{t(u.myCode)}</button>
    </div>
  );
  return (
    <div className="space-y-2 rounded-2xl border-2 border-primary/30 p-3 text-center">
      <p className="text-4xl font-bold tracking-[0.3em]">{code}</p>
      <button type="button" onClick={() => void shareText(inviteText(code, lang))}
        className="min-h-14 w-full rounded-xl bg-primary text-xl font-bold text-primary-foreground">{t(u.shareCode)}</button>
    </div>
  );
}
