import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { ShopPicker, useMyShops, type MyShop } from "@/hooks/use-my-shops";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";
import {
  circleProblem, circles, circleUi, isCircleKind, licenceProblem, nameProblem, openCircles, partnerAction,
  type Circle, type CircleKind, type MyCircle,
} from "@/lib/trade-circles";

// Trade circle (owner, 8 Dec 2026): chemists and distributors of one circle order from each other; each order is
// the ordinary one-to-one order between two shops. Rules and texts: src/lib/trade-circles.ts.
export const Route = createFileRoute("/_authenticated/trade-circle")({
  head: () => ({ meta: [{ title: "Trade circle — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: TradeCirclePage,
});

type Tx = { en: string; te: string };
const card = "rounded-xl border bg-card p-4 space-y-3";
const btn = "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const btn2 = "min-h-11 rounded-lg border-2 border-input px-3 font-bold disabled:opacity-60";
const input = "min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const problemOf = (e: unknown): Tx => circleProblem(e instanceof Error ? e.message : undefined);

function TradeCirclePage() {
  const { t } = useLang();
  const shops = useMyShops();
  const owner = usePlatformOwner();
  const mine = (shops.data ?? []).filter((s) => isCircleKind(s.businesses?.kind));
  const [picked, setPicked] = useState("");
  const shop = mine.find((s) => s.business_id === picked) ?? mine[0];
  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(circleUi.title)}</h1>
        <p className="text-lg">{t(circleUi.what)}</p>
        {shops.isPending ? <Loading /> : shops.error ? <LoadFailed onRetry={() => shops.refetch()} /> : (
          <>
            {shop ? (
              <>
                <ShopPicker list={mine} value={shop.business_id} onChange={setPicked} />
                <ShopCircles key={shop.business_id} shop={shop} />
              </>
            ) : !owner.isOwner && <NotMember message={circleUi.notShop} />}
            {owner.isOwner && <AdminPanel />}
          </>
        )}
      </div>
    </SiteShell>
  );
}

function ShopCircles({ shop }: { shop: MyShop }) {
  const { t } = useLang();
  const biz = shop.business_id;
  const kind = shop.businesses!.kind as CircleKind;
  const isAdmin = shop.role === "owner" || shop.role === "admin";
  const my = useQuery({ queryKey: ["tc-my", biz], queryFn: () => circles.my(biz) });
  const all = useQuery({ queryKey: ["tc-list"], queryFn: () => circles.list() });
  const [open, setOpen] = useState<MyCircle | null>(null);
  if (my.isPending || all.isPending) return <Loading />;
  if (my.error || all.error) {
    const e = my.error ?? all.error;
    return circleProblem(e instanceof Error ? e.message : undefined) === circleUi.notReady
      ? <p className="text-lg font-semibold">{t(circleUi.notReady)}</p>
      : <LoadFailed onRetry={() => { void my.refetch(); void all.refetch(); }} />;
  }
  if (open) return <CircleView circle={open} biz={biz} kind={kind} isAdmin={isAdmin} onBack={() => setOpen(null)} />;
  return (
    <>
      <section className={card} aria-labelledby="tc-mine">
        <h2 id="tc-mine" className="text-xl font-bold">{t(circleUi.mine)}</h2>
        {my.data.length === 0 ? <p>{t(circleUi.none)}</p> : (
          <ul className="space-y-2">
            {my.data.map((c) => (
              <li key={c.circle_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <span className="min-w-0 break-words text-lg font-semibold">{c.name}{c.area ? ` · ${c.area}` : ""}</span>
                {c.status === "pending" ? <span className="font-semibold">{t(circleUi.waiting)}</span>
                  : c.circle_status !== "active" ? <span className="font-semibold">{t(circleUi.paused)}</span>
                  : <button type="button" className={btn} onClick={() => setOpen(c)}>{t(circleUi.open)}</button>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <JoinList biz={biz} isAdmin={isAdmin} list={openCircles(all.data, my.data)} />
    </>
  );
}

function JoinList({ biz, isAdmin, list }: { biz: string; isAdmin: boolean; list: Circle[] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [licence, setLicence] = useState("");
  const [msg, setMsg] = useState<{ m: Tx; bad: boolean } | null>(null);
  const ask = useMutation({
    mutationFn: (circle: string) => circles.requestJoin(circle, biz, licence),
    onSuccess: () => { setMsg({ m: circleUi.asked, bad: false }); void qc.invalidateQueries({ queryKey: ["tc-my", biz] }); },
    onError: (e) => setMsg({ m: problemOf(e), bad: true }),
  });
  return (
    <section className={card} aria-labelledby="tc-join">
      <h2 id="tc-join" className="text-xl font-bold">{t(circleUi.join)}</h2>
      {msg && <p role={msg.bad ? "alert" : "status"} className={msg.bad ? "text-destructive" : "font-semibold"}>{t(msg.m)}</p>}
      {list.length === 0 ? <p>{t(circleUi.noOpen)}</p> : !isAdmin ? <p>{t(circleUi.adminOnly)}</p> : (
        <>
          <label className="block space-y-1">
            <span className="font-semibold">{t(circleUi.licence)}</span>
            <input className={input} value={licence} maxLength={60} onChange={(e) => setLicence(e.target.value)} />
          </label>
          <ul className="space-y-2">
            {list.map((c) => (
              <li key={c.circle_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <span className="min-w-0 break-words">
                  <span className="block text-lg font-semibold">{c.name}{c.area ? ` · ${c.area}` : ""}</span>
                  <span className="text-sm">{c.chemists} · {c.distributors} {t(circleUi.count)}</span>
                </span>
                <button type="button" className={btn2} disabled={ask.isPending}
                  onClick={() => { const bad = licenceProblem(licence); if (bad) setMsg({ m: bad, bad: true }); else { setMsg(null); ask.mutate(c.circle_id); } }}>
                  {t(circleUi.ask)}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function CircleView({ circle, biz, kind, isAdmin, onBack }: { circle: MyCircle; biz: string; kind: CircleKind; isAdmin: boolean; onBack: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const id = circle.circle_id;
  const partners = useQuery({ queryKey: ["tc-partners", id, biz], queryFn: () => circles.partners(id, biz) });
  const [find, setFind] = useState("");
  const [err, setErr] = useState<Tx | null>(null);
  const connect = useMutation({
    mutationFn: (partner: string) => circles.connect(id, biz, partner),
    onSuccess: () => { setErr(null); void qc.invalidateQueries({ queryKey: ["tc-partners", id, biz] }); },
    onError: (e) => setErr(problemOf(e)),
  });
  const leave = useMutation({
    mutationFn: () => circles.remove(id, biz),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["tc-my", biz] }); onBack(); },
    onError: (e) => setErr(problemOf(e)),
  });
  const words = find.trim().toLowerCase();
  const shown = (partners.data ?? []).filter((x) => !words || x.partner_name.toLowerCase().includes(words));
  return (
    <section className={card} aria-labelledby="tc-one">
      <button type="button" className={btn2} onClick={onBack}>← {t(circleUi.back)}</button>
      <h2 id="tc-one" className="break-words text-xl font-bold text-primary">{circle.name}</h2>
      <h3 className="font-bold">{t(kind === "chemist" ? circleUi.distributors : circleUi.chemists)}</h3>
      {err && <p role="alert" className="text-destructive">{t(err)}</p>}
      {partners.isPending ? <Loading /> : partners.error ? <LoadFailed onRetry={() => partners.refetch()} /> : partners.data.length === 0 ? <p>{t(circleUi.nobody)}</p> : (
        <>
          {partners.data.length > 8 && (
            <input className={input} aria-label={t(circleUi.search)} placeholder={t(circleUi.search)} value={find} onChange={(e) => setFind(e.target.value)} />
          )}
          <ul className="space-y-2">
            {shown.map((x) => {
              const act = partnerAction(kind, x.link_status);
              return (
                <li key={x.partner_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                  <span className="min-w-0 break-words text-lg font-semibold">{x.partner_name}</span>
                  {act === "order" ? <Link to="/orders" search={{ task: "new" }} className={`${btn} inline-flex items-center`}>{t(circleUi.order)}</Link>
                    : act === "linked" ? <span className="font-semibold">{t(circleUi.linked)}</span>
                    : act === "blocked" ? <span className="font-semibold">{t(circleUi.blocked)}</span>
                    : <button type="button" className={btn2} disabled={connect.isPending} onClick={() => connect.mutate(x.partner_id)}>{t(circleUi.connect)}</button>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {isAdmin && (
        <button type="button" className={btn2} disabled={leave.isPending}
          onClick={() => { if (window.confirm(t(circleUi.leaveAsk))) leave.mutate(); }}>
          {t(circleUi.leave)}
        </button>
      )}
    </section>
  );
}

/** Circle admin (platform owner to start). Every action is checked again in the database. */
function AdminPanel() {
  const { t } = useLang();
  const qc = useQueryClient();
  const all = useQuery({ queryKey: ["tc-list"], queryFn: () => circles.list() });
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [open, setOpen] = useState("");
  const [msg, setMsg] = useState<Tx | null>(null);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["tc-list"] }); void qc.invalidateQueries({ queryKey: ["tc-members"] }); };
  const create = useMutation({
    mutationFn: () => circles.create(name, area),
    onSuccess: () => { setName(""); setArea(""); setMsg(null); refresh(); },
    onError: (e) => setMsg(problemOf(e)),
  });
  const status = useMutation({
    mutationFn: (v: { circle: string; to: "active" | "paused" }) => circles.setStatus(v.circle, v.to),
    onSuccess: refresh, onError: (e) => setMsg(problemOf(e)),
  });
  return (
    <section className={card} aria-labelledby="tc-admin">
      <h2 id="tc-admin" className="text-xl font-bold">{t(circleUi.admin)}</h2>
      {msg && <p role="alert" className="text-destructive">{t(msg)}</p>}
      <div className="space-y-2">
        <input className={input} aria-label={t(circleUi.newName)} placeholder={t(circleUi.newName)} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        <input className={input} aria-label={t(circleUi.area)} placeholder={t(circleUi.area)} value={area} maxLength={80} onChange={(e) => setArea(e.target.value)} />
        <button type="button" className={btn} disabled={create.isPending}
          onClick={() => { const bad = nameProblem(name); if (bad) setMsg(bad); else create.mutate(); }}>
          {t(circleUi.create)}
        </button>
      </div>
      {all.isPending ? <Loading /> : all.error ? <p>{t(problemOf(all.error))}</p> : (
        <ul className="space-y-2">
          {all.data.map((c) => (
            <li key={c.circle_id} className="space-y-2 rounded-lg border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words text-lg font-semibold">{c.name} ({c.chemists} · {c.distributors})</span>
                <span className="flex flex-wrap gap-2">
                  <button type="button" className={btn2} onClick={() => setOpen(open === c.circle_id ? "" : c.circle_id)}>{t(circleUi.members)}</button>
                  <button type="button" className={btn2} disabled={status.isPending}
                    onClick={() => status.mutate({ circle: c.circle_id, to: c.status === "active" ? "paused" : "active" })}>
                    {t(c.status === "active" ? circleUi.pause : circleUi.resume)}
                  </button>
                </span>
              </div>
              {open === c.circle_id && <AdminMembers circle={c.circle_id} onChange={refresh} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AdminMembers({ circle, onChange }: { circle: string; onChange: () => void }) {
  const { t } = useLang();
  const list = useQuery({ queryKey: ["tc-members", circle], queryFn: () => circles.members(circle) });
  const [err, setErr] = useState<Tx | null>(null);
  const act = useMutation({
    mutationFn: (v: { biz: string; how: "accept" | "decline" | "remove" }) =>
      v.how === "remove" ? circles.remove(circle, v.biz) : circles.decide(circle, v.biz, v.how === "accept"),
    onSuccess: () => { setErr(null); onChange(); },
    onError: (e) => setErr(problemOf(e)),
  });
  if (list.isPending) return <Loading />;
  if (list.error) return <LoadFailed onRetry={() => list.refetch()} />;
  const waiting = list.data.filter((m) => m.status === "pending");
  const active = list.data.filter((m) => m.status === "active");
  return (
    <div className="space-y-2">
      {err && <p role="alert" className="text-destructive">{t(err)}</p>}
      <h3 className="font-bold">{t(circleUi.requests)}</h3>
      {waiting.length === 0 ? <p>{t(circleUi.noRequests)}</p> : (
        <>
          <p className="text-sm font-semibold">{t(circleUi.checkLicence)}</p>
          <ul className="space-y-2">
            {waiting.map((m) => (
              <li key={m.business_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 p-2">
                <span className="min-w-0 break-words"><b>{m.business_name}</b> · {m.kind} · {m.licence_no}</span>
                <span className="flex gap-2">
                  <button type="button" className={btn2} disabled={act.isPending} onClick={() => act.mutate({ biz: m.business_id, how: "accept" })}>{t(circleUi.approve)}</button>
                  <button type="button" className={btn2} disabled={act.isPending} onClick={() => act.mutate({ biz: m.business_id, how: "decline" })}>{t(circleUi.decline)}</button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className="font-bold">{t(circleUi.members)} ({active.length})</h3>
      <ul className="space-y-2">
        {active.map((m) => (
          <li key={m.business_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 p-2">
            <span className="min-w-0 break-words"><b>{m.business_name}</b> · {m.kind} · {m.licence_no}</span>
            <button type="button" className={btn2} disabled={act.isPending} onClick={() => act.mutate({ biz: m.business_id, how: "remove" })}>{t(circleUi.remove)}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
