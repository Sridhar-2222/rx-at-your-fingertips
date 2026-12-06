// Fingertip Business (owner, 9 Nov 2026): ONE app for every seller, roadside vendor to multi-million builder,
// told apart by tags. Name + logo on everything. Customers join only by agreeing (Customer app). Files stay on the
// phone; invitations go from the business's own WhatsApp. Shared Vault database (lib/biz-app.ts).
import { createFileRoute, Link } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, FolderOpen, LayoutGrid, Lock, QrCode, Receipt, Settings, ShoppingBag, Store, Truck, Users } from "lucide-react";
import qrcode from "qrcode-generator";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { PhonePapers } from "@/components/phone-papers";
import { BusinessOrders } from "@/components/biz-orders";
import { BusinessVaults } from "@/components/biz-vaults";
import { businessOrders } from "@/lib/biz-orders";
import { KhataSpace } from "@/components/khata-space";
import { BusinessCatalog } from "@/components/biz-catalog";
import { catUi } from "@/lib/biz-catalog";
import { AddToHome, useAppManifest } from "@/components/app-install";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { shelfFor } from "@/lib/phone-papers";
import { addTag, bizUi as u, businessCustomers, createBusiness, inviteText, joinCode, joinLink, logoFromFile, myBusinesses, removeTag, saveProfile, TAG_CHOICES, waNumber, type Business, type Profile } from "@/lib/biz-app";

export const Route = createFileRoute("/_authenticated/business-app")({
  head: () => ({ meta: [{ title: "Fingertip Business" }, { name: "robots", content: "noindex" }] }),
  component: BusinessAppPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
type View = "home" | "Bharose Stores" | "customers" | "catalog" | "orders" | "bills" | "khata" | "suppliers" | "qr" | "papers" | "settings";

function BusinessAppPage() {
  const { t } = useLang();
  useAppManifest("/apps/business.webmanifest");
  const list = useQuery({ queryKey: ["biz-app", "mine"], queryFn: myBusinesses });
  const [picked, setPicked] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const biz = (list.data ?? []).find((b) => b.id === picked) ?? list.data?.[0];
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {list.isLoading ? <Loading /> : list.error ? <LoadFailed onRetry={() => void list.refetch()} /> : !biz || adding ? (
          <>
            <h1 className="text-3xl font-bold text-primary">{t(u.start)}</h1>
            <ProfileForm onDone={(id) => { setAdding(false); setPicked(id); }} />
            {adding && <button type="button" onClick={() => setAdding(false)} className="min-h-11 underline">← {t(u.businessApp)}</button>}
          </>
        ) : (
          <>
            {(list.data?.length ?? 0) > 1 && (
              <select aria-label={t(u.switchBiz)} value={biz.id} onChange={(e) => setPicked(e.target.value)} className={`${input} font-semibold`}>
                {list.data!.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            )}
            <BusinessHome key={biz.id} biz={biz} onAdd={() => setAdding(true)} />
          </>
        )}
      </main>
    </SiteShell>
  );
}

/** The word of the BharoSearch shop this person owns (first one), or null. */
async function myCatalogue(): Promise<string | null> {
  const { data: u1 } = await supabase.auth.getUser();
  if (!u1.user) return null;
  const r = await (supabase as unknown as SupabaseClient).from("bs_shops").select("word").eq("owner_id", u1.user.id).order("name").limit(1);
  if (r.error) throw r.error;
  return (r.data?.[0] as { word?: string } | undefined)?.word ?? null;
}

function Logo({ biz, size = 56 }: { biz: Pick<Business, "logo" | "name">; size?: number }) {
  return biz.logo
    ? <img src={biz.logo} alt="" width={size} height={size} className="shrink-0 rounded-xl border bg-white object-cover" style={{ width: size, height: size }} />
    : <span aria-hidden className="grid shrink-0 place-items-center rounded-xl bg-primary font-bold text-primary-foreground" style={{ width: size, height: size, fontSize: size / 2.4 }}>{biz.name.slice(0, 1).toUpperCase()}</span>;
}

function BusinessHome({ biz, onAdd }: { biz: Business; onAdd: () => void }) {
  const { t } = useLang();
  const [view, setView] = useState<View>("home");
  const manager = biz.role === "owner" || biz.role === "admin";
  // Orders waiting for this business (new, or accepted and not yet ready): shown on the tile and as one line on top.
  const orders = useQuery({ queryKey: ["biz-orders", biz.id], queryFn: () => businessOrders(biz.id) });
  const waiting = (orders.data ?? []).filter((o) => o.status === "requested" || o.status === "accepted").length;
  // Five apps, step 3 (owner, 25 Nov 2026): the shop catalogue (BharoSearch /shop) is the first tile. It opens this
  // person's own catalogue at Edit (Requests and Customers are tabs there); without one, the list of shops.
  const myShop = useQuery({ queryKey: ["bs-my-shop"], queryFn: myCatalogue });
  const tiles: { v: View | null; to?: string; icon: typeof Users; label: { en: string; te: string } }[] = [
    { v: null, to: "catalogue", icon: Store, label: { en: "Catalogue", te: "క్యాటలాగ్" } },
    { v: "customers", icon: Users, label: u.customers },
    { v: "Bharose Stores", icon: Lock, label: { en: "Give a Bharose Store", te: "భరోసే స్టోర్ ఇవ్వండి" } },
    { v: "khata", icon: BookOpen, label: u.khata },
    { v: "catalog", icon: LayoutGrid, label: catUi.title },
    { v: "orders", icon: ShoppingBag, label: u.orders },
    { v: "bills", icon: Receipt, label: u.bills },
    { v: "suppliers", icon: Truck, label: u.suppliers },
    { v: "papers", icon: FolderOpen, label: u.papers },
    { v: "qr", icon: QrCode, label: u.qr },
    ...(manager ? [{ v: "settings" as View, icon: Settings, label: u.settings }] : []),
  ];
  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <Logo biz={biz} />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold text-primary">{biz.name}</h1>
          {biz.tags.length > 0 && <p className="truncate text-sm text-muted-foreground">{biz.tags.join(" · ")}</p>}
        </div>
      </header>
      {view === "home" ? (
        <>
          {waiting > 0 && (
            <button type="button" onClick={() => setView("orders")} className="min-h-14 w-full rounded-2xl bg-primary p-3 text-left text-lg font-bold text-primary-foreground">
              🔔 {t({ en: `${waiting} order${waiting > 1 ? "s" : ""} waiting — tap to answer`, te: `${waiting} ఆర్డర్లు వేచి ఉన్నాయి — జవాబు ఇవ్వడానికి నొక్కండి` })}
            </button>
          )}
          <ul className="grid grid-cols-2 gap-3">
            {tiles.map((x) => (
              <li key={x.label.en}>
                {x.to ? (
                  <Link {...(myShop.data ? { to: "/shop/$word" as const, params: { word: myShop.data }, search: { tab: "edit" as const } } : { to: "/shop" as const })} className="flex min-h-28 w-full flex-col items-start justify-center gap-2 rounded-2xl border-2 border-primary bg-primary/5 p-4 text-left">
                    <x.icon aria-hidden className="h-7 w-7 text-primary" />
                    <span className="font-bold">{t(x.label)}</span>
                  </Link>
                ) : (
                <button type="button" disabled={!x.v} onClick={() => x.v && setView(x.v)}
                  className="flex min-h-28 w-full flex-col items-start justify-center gap-2 rounded-2xl border-2 border-primary/20 bg-card p-4 text-left disabled:opacity-55">
                  <x.icon aria-hidden className="h-7 w-7 text-primary" />
                  <span className="font-bold">{t(x.label)}{x.v === "orders" && waiting > 0 ? ` (${waiting})` : ""}</span>
                  {!x.v && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">{t(u.soon)}</span>}
                </button>
                )}
              </li>
            ))}
          </ul>
          <AddToHome />
          {manager && <button type="button" onClick={onAdd} className="min-h-11 text-sm font-semibold underline">{t(u.newBiz)}</button>}
        </>
      ) : (
        <section className="space-y-4">
          <button type="button" onClick={() => setView("home")} className="flex min-h-11 items-center gap-2 font-semibold"><ArrowLeft aria-hidden className="h-5 w-5" />{biz.name}</button>
          {view === "customers" && <Customers biz={biz} />}
          {view === "orders" && <BusinessOrders biz={biz} />}
          {(view === "bills" || view === "khata" || view === "suppliers") && <KhataSpace key={view} biz={biz} section={view} />}
          {view === "catalog" && <CatalogView biz={biz} />}
          {view === "qr" && <QrCard biz={biz} />}
          {view === "papers" && <BizPapers biz={biz} />}
          {view === "Bharose Stores" && <BusinessVaults biz={biz} />}
          {view === "settings" && <ProfileForm biz={biz} onDone={() => setView("home")} />}
        </section>
      )}
    </div>
  );
}

function CatalogView({ biz }: { biz: Business }) {
  const code = useCode(biz);
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  return <BusinessCatalog biz={biz} joinUrl={code.data ? joinLink(code.data, origin) : null} />;
}

function BizPapers({ biz }: { biz: Business }) {
  const { t } = useLang();
  const { session } = useSession();
  if (!session) return null;
  return (<><h2 className="text-xl font-bold text-primary">{t(u.papers)}</h2><PhonePapers shelf={shelfFor(session.user.id, `biz:${biz.id}`)} /></>);
}

function useCode(biz: Business) {
  return useQuery({ queryKey: ["biz-app", "code", biz.id], queryFn: () => biz.join_code ? Promise.resolve(biz.join_code) : joinCode(biz.id), enabled: !!biz.join_code || biz.role === "owner" || biz.role === "admin" });
}

function QrCard({ biz }: { biz: Business }) {
  const { t } = useLang();
  const code = useCode(biz);
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  const svg = useMemo(() => {
    if (!code.data) return "";
    const q = qrcode(0, "M"); q.addData(joinLink(code.data, origin)); q.make();
    return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  }, [code.data, origin]);
  if (code.isLoading) return <Loading />;
  if (!code.data) return <p>{t(u.failed)}</p>;
  return (
    <div className="space-y-3 text-center">
      <div className="mx-auto flex max-w-xs flex-col items-center gap-3 rounded-2xl border-2 bg-white p-4 text-black">
        <div className="flex items-center gap-2"><Logo biz={biz} size={36} /><b className="text-lg">{biz.name}</b></div>
        <div className="w-full" aria-label="QR" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="text-sm">{t(u.joinCode)}</p>
        <p className="font-mono text-3xl font-bold tracking-widest">{code.data}</p>
      </div>
    </div>
  );
}

function Customers({ biz }: { biz: Business }) {
  const { t, lang } = useLang();
  const code = useCode(biz);
  const list = useQuery({ queryKey: ["biz-app", "customers", biz.id], queryFn: () => businessCustomers(biz.id) });
  const [num, setNum] = useState("");
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  const invite = () => {
    if (!code.data) return;
    const text = inviteText(biz, code.data, lang === "te" ? "te" : "en", origin);
    const to = waNumber(num);
    window.open(`https://wa.me/${to}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-primary">{t(u.customers)} {list.data ? `(${list.data.length})` : ""}</h2>
      <div className="space-y-2 rounded-xl bg-secondary p-3">
        <label className="block font-semibold">{t(u.inviteNumber)}
          <input value={num} onChange={(e) => setNum(e.target.value)} inputMode="tel" maxLength={16} className={input} />
        </label>
        <button type="button" onClick={invite} disabled={!code.data} className="min-h-12 w-full rounded-xl bg-[#25D366] font-bold text-white disabled:opacity-50">{t(u.invite)}</button>
      </div>
      {list.isLoading ? <Loading /> : list.error ? <LoadFailed onRetry={() => void list.refetch()} /> : !list.data?.length ? (
        <p className="text-muted-foreground">{t(u.noCustomers)}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {list.data.map((c) => (
            <li key={c.customer_id} className="flex items-center justify-between gap-2 px-3 py-3">
              <span className="min-w-0">
                <span className="block font-semibold">{c.display_name || t(u.noName)}</span>
                {c.joined_at && <span className="block text-xs text-muted-foreground">{new Date(c.joined_at).toLocaleDateString("en-IN")}</span>}
              </span>
              {c.phone && <a href={`https://wa.me/${waNumber(c.phone)}`} target="_blank" rel="noopener" className="rounded-lg border-2 border-[#25D366] px-3 py-1 text-sm font-semibold">{c.phone}</a>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProfileForm({ biz, onDone }: { biz?: Business; onDone: (id: string) => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [name, setName] = useState(biz?.name ?? "");
  const [tags, setTags] = useState<string[]>(biz?.tags ?? []);
  const [own, setOwn] = useState("");
  const [logo, setLogo] = useState<string | null>(biz?.logo ?? null);
  const [phone, setPhone] = useState(biz?.phone ?? "");
  const [area, setArea] = useState(biz?.area ?? "");
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  useEffect(() => setMsg(null), [name, tags, logo, phone, area]);
  const save = useMutation({
    mutationFn: async () => {
      const p: Profile = { name, tags, logo, phone, area };
      if (biz) { await saveProfile(biz.id, p); return biz.id; }
      return createBusiness(p);
    },
    onSuccess: (id) => { setMsg(u.saved); void qc.invalidateQueries({ queryKey: ["biz-app"] }); onDone(id); },
    onError: () => setMsg(u.failed),
  });
  async function pickLogo(f: File | undefined) {
    if (!f) return;
    try { setLogo(await logoFromFile(f)); } catch { setMsg(u.logoBig); }
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4 rounded-2xl border-2 bg-card p-4">
      <label className="block font-semibold">{t(u.name)}
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} className={input} />
      </label>
      {!biz && (
        <label className="block font-semibold">{t(u.phone)}<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={16} className={input} /></label>
      )}
      <details open={!!biz} className="space-y-4">
      <summary className="min-h-11 cursor-pointer font-semibold">{t({ en: "More (logo, type of business, area)", te: "మరిన్ని (లోగో, వ్యాపార రకం, ప్రాంతం)" })}</summary>
      <div className="space-y-4 pt-2">
      <div className="space-y-2">
        <p className="font-semibold">{t(u.logo)}</p>
        <div className="flex items-center gap-3">
          <Logo biz={{ name: name || "?", logo }} />
          <label className="flex min-h-12 cursor-pointer items-center rounded-lg border-2 border-primary px-3 font-semibold text-primary">
            {t(u.pickLogo)}<input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void pickLogo(f); }} />
          </label>
        </div>
      </div>
      <div className="space-y-2">
        <p className="font-semibold">{t(u.tags)}</p>
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {tags.map((x) => <li key={x}><button type="button" onClick={() => setTags(removeTag(tags, x))} className="min-h-10 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground">{x} ✕</button></li>)}
          </ul>
        )}
        <ul className="flex flex-wrap gap-2">
          {TAG_CHOICES.filter((c) => !tags.some((x) => x.toLowerCase() === c.toLowerCase())).map((c) => (
            <li key={c}><button type="button" onClick={() => setTags(addTag(tags, c))} className="min-h-10 rounded-full border-2 border-primary/30 px-3 text-sm">{c}</button></li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input value={own} onChange={(e) => setOwn(e.target.value)} maxLength={30} placeholder={t(u.ownTag)} className={input} />
          <button type="button" onClick={() => { setTags(addTag(tags, own)); setOwn(""); }} className="min-h-12 shrink-0 rounded-lg border-2 border-primary px-4 font-semibold text-primary">{t(u.addTag)}</button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {biz && <label className="block font-semibold">{t(u.phone)}<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={16} className={input} /></label>}
        <label className="block font-semibold">{t(u.area)}<input value={area} onChange={(e) => setArea(e.target.value)} maxLength={80} className={input} /></label>
      </div>
      </div>
      </details>
      <button disabled={save.isPending || name.trim().length < 2} className="min-h-12 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(biz ? u.save : u.create)}</button>
      {msg && <p role="status" className="font-semibold">{t(msg)}</p>}
    </form>
  );
}
