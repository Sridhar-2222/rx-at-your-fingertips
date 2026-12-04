// Fingertip Customer (owner, 9 Nov 2026): one app for anyone who buys from many businesses. Join by QR or code
// (always with consent), see each business with its logo, leave any time. Papers stay on the phone.
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderOpen, Lock, Store } from "lucide-react";
import { JobNext, JobTabs, jobFrom } from "@/components/job-tabs";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { PhonePapers } from "@/components/phone-papers";
import { CustomerOrders, OrderForm } from "@/components/biz-orders";
import { CustomerKhata } from "@/components/khata-space";
import { ku } from "@/lib/vault/khata-content";
import { CustomerCatalog } from "@/components/biz-catalog";
import { catUi } from "@/lib/biz-catalog";
import { VaultButton } from "@/components/vault-button";
import { orderUi } from "@/lib/biz-orders";
import { AddToHome, useAppManifest } from "@/components/app-install";
import { useSession } from "@/hooks/use-session";
import { BizBadge } from "@/components/biz-badge";
import { useLang } from "@/lib/i18n";
import { shelfFor } from "@/lib/phone-papers";
import { bizUi as u, cleanCode, leaveBusiness, myCard, myJoinedBusinesses, setMyCard, waNumber, type Joined } from "@/lib/biz-app";

const CUSTOMER_JOBS = ["shops", "orders", "join", "more"] as const;
export const Route = createFileRoute("/_authenticated/customer-app")({
  head: () => ({ meta: [{ title: "Fingertip Customer" }, { name: "robots", content: "noindex" }] }),
  validateSearch: jobFrom(CUSTOMER_JOBS),
  component: CustomerAppPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

function CustomerAppPage() {
  const { t } = useLang();
  useAppManifest("/apps/customer.webmanifest");
  const { session } = useSession();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [papers, setPapers] = useState(false);
  const job = Route.useSearch().job;
  const JOBS = [ { id: "shops", label: { en: "My shops", te: "నా షాపులు" } }, { id: "orders", label: { en: "My orders", te: "నా ఆర్డర్లు" } }, { id: "join", label: { en: "Join a shop", te: "షాప్‌లో చేరండి" } }, { id: "more", label: { en: "More", te: "మరిన్ని" } }, ];
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6">

        {/* One screen, one job: Shops (order from them) · My orders · Join · More */}
        <JobTabs to="/customer-app" current={job} jobs={JOBS} title={u.customerApp} />
        {job === "shops" && <MyBusinesses />}
        {job === "orders" && <CustomerOrders />}
        {job === "join" && <form onSubmit={(e) => { e.preventDefault(); const c = cleanCode(code); if (c) void navigate({ to: "/customer-app/join/$code", params: { code: c } }); }}
          className="space-y-2 rounded-2xl border-2 bg-card p-4">
          <h2 className="text-xl font-bold">{t(u.joinTitle)}</h2>
          <div className="flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} placeholder={t(u.enterCode)} aria-label={t(u.enterCode)} className={`${input} font-mono uppercase tracking-widest`} />
            <button disabled={!cleanCode(code)} className="min-h-12 shrink-0 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50">{t(u.find)}</button>
          </div>
        </form>}
        {job === "more" && <>
        <VaultButton />
        <MyCard />
        <Link to="/vault/saved" className="flex min-h-14 items-center gap-2 rounded-xl border-2 border-primary/30 px-4 font-bold text-primary">
          <Lock aria-hidden className="h-5 w-5" />{t({ en: "Saved links & notes → Bharose AI Store", te: "సేవ్ చేసిన లింకులు & నోట్స్ → Bharose AI Store" })}
        </Link>
        <section className="space-y-3">
          <button type="button" onClick={() => setPapers(!papers)} className="flex min-h-12 w-full items-center gap-2 rounded-xl border-2 border-primary/30 px-4 font-bold">
            <FolderOpen aria-hidden className="h-5 w-5 text-primary" />{t(u.papers)}
          </button>
          {papers && session && <PhonePapers shelf={shelfFor(session.user.id, "customer")} />}
        </section>
        <AddToHome />
        </>}
        <JobNext to="/customer-app" current={job} jobs={JOBS} />
      </main>
    </SiteShell>
  );
}

function MyCard() {
  const { t } = useLang();
  const qc = useQueryClient();
  const card = useQuery({ queryKey: ["biz-app", "card"], queryFn: myCard });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  useEffect(() => { if (card.data) { setName(card.data.display_name); setPhone(card.data.phone ?? ""); } }, [card.data]);
  const save = useMutation({
    mutationFn: () => setMyCard(name, phone),
    onSuccess: () => { setMsg(u.saved); void qc.invalidateQueries({ queryKey: ["biz-app", "card"] }); },
    onError: () => setMsg(u.failed),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-2 rounded-2xl border-2 bg-card p-4">
      <h2 className="text-xl font-bold">{t(u.myCard)}</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block font-semibold">{t(u.yourName)}<input value={name} onChange={(e) => { setName(e.target.value); setMsg(null); }} maxLength={80} className={input} /></label>
        <label className="block font-semibold">{t(u.phone)}<input value={phone} onChange={(e) => { setPhone(e.target.value); setMsg(null); }} inputMode="tel" maxLength={16} className={input} /></label>
      </div>
      <button disabled={save.isPending || !name.trim()} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary disabled:opacity-50">{t(u.save)}</button>
      {msg && <p role="status" className="font-semibold">{t(msg)}</p>}
    </form>
  );
}

function MyBusinesses() {
  const { t } = useLang();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["biz-app", "joined"], queryFn: myJoinedBusinesses });
  const [ask, setAsk] = useState<string | null>(null);
  const [ordering, setOrdering] = useState<string | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [browsing, setBrowsing] = useState<string | null>(null);
  const leave = useMutation({ mutationFn: leaveBusiness, onSuccess: () => { setAsk(null); void qc.invalidateQueries({ queryKey: ["biz-app", "joined"] }); } });
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-xl font-bold"><Store aria-hidden className="h-5 w-5 text-primary" />{t(u.myBusinesses)}</h2>
      {list.isLoading ? <Loading /> : list.error ? <LoadFailed onRetry={() => void list.refetch()} /> : !list.data?.length ? (
        <p className="text-muted-foreground">{t(u.noBusinesses)}</p>
      ) : (
        <ul className="space-y-2">
          {list.data.map((b) => (
            <li key={b.id} className="space-y-2 rounded-2xl border-2 bg-card p-3">
              <div className="flex items-center gap-3">
                <BizBadge b={b} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{b.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{[b.tags.join(" · "), b.area].filter(Boolean).join(" — ")}</p>
                </div>
                {b.phone && <a href={`https://wa.me/${waNumber(b.phone)}`} target="_blank" rel="noopener" className="shrink-0 rounded-lg border-2 border-[#25D366] px-3 py-2 text-sm font-semibold">WhatsApp</a>}
              </div>
              {ordering === b.id ? <OrderForm biz={b} onDone={() => setOrdering(null)} /> : browsing === b.id ? <CustomerCatalog biz={b} onDone={() => setBrowsing(null)} /> : (
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setBrowsing(b.id)} className="min-h-12 rounded-xl border-2 border-primary font-bold text-primary">{t(catUi.title)}</button>
                  <button type="button" onClick={() => setOrdering(b.id)} className="min-h-12 rounded-xl bg-primary font-bold text-primary-foreground">{t(orderUi.order)}</button>
                </div>
              )}
              <button type="button" aria-expanded={account === b.id} onClick={() => setAccount(account === b.id ? null : b.id)} className="min-h-12 w-full rounded-xl border-2 border-primary/30 font-bold">{t(ku.myAccount)}</button>
              {account === b.id && <CustomerKhata business={b.id} />}
              {ask === b.id ? (
                <div className="space-y-2 rounded-lg bg-secondary p-2">
                  <p className="text-sm">{t(u.leaveAsk)}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => leave.mutate(b.id)} className="min-h-11 rounded-lg bg-destructive font-bold text-white">{t(u.leave)}</button>
                    <button type="button" onClick={() => setAsk(null)} className="min-h-11 rounded-lg border font-bold">✕</button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setAsk(b.id)} className="text-sm underline">{t(u.leave)}</button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Link to="/business-app" className="block text-sm underline">{t(u.businessApp)} →</Link>
    </section>
  );
}
