import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { useMyShops, type MyShop } from "@/hooks/use-my-shops";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import {
  ccProblem, ccUi, chemistCodes, clearPending, headerChemist, normCode, normWord, PLATFORM_TAG, readPending, shareWords, wordFrom,
  type OwnerRow,
} from "@/lib/chemist-code";

// My chemist (owner, 8 Dec 2026): a customer enters their chemist's code once and the shop's name shows in the header.
// A chemist sees only his own code; the platform owner gives and stops codes. Rules and texts: src/lib/chemist-code.ts.
export const Route = createFileRoute("/_authenticated/my-chemist")({
  head: () => ({ meta: [{ title: "My chemist — Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: MyChemistPage,
});

type Tx = { en: string; te: string };
const card = "rounded-xl border bg-card p-4 space-y-3";
const btn = "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const btn2 = "min-h-11 rounded-lg border-2 border-input px-3 font-bold disabled:opacity-60";
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 text-lg font-semibold uppercase";
const problemOf = (e: unknown): Tx => ccProblem(e instanceof Error ? e.message : undefined);

function MyChemistPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const owner = usePlatformOwner();
  const chemistShops = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(ccUi.title)}</h1>
        <Customer />
        {chemistShops.map((s) => <ShopCode key={s.business_id} shop={s} />)}
        {owner.isOwner && <OwnerPanel />}
      </div>
    </SiteShell>
  );
}

function Customer() {
  const { t } = useLang();
  const qc = useQueryClient();
  const mine = useQuery({ queryKey: ["cc-mine-page"], queryFn: () => chemistCodes.mine(), retry: false });
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<{ code: string; name: string } | null>(null);
  const [note, setNote] = useState<Tx | null>(null);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["cc-mine-page"] }); void qc.invalidateQueries({ queryKey: ["cc-mine"] }); };
  const check = useMutation({
    mutationFn: async (raw: string) => {
      const code = normCode(raw);
      if (!code) throw new Error("bad_shape");
      const shop = await chemistCodes.preview(code);
      if (!shop) throw new Error("bad_code");
      return { code, name: shop.business_name };
    },
    onSuccess: (r) => { setFound(r); setNote(null); },
    onError: (e) => { setFound(null); setNote(e instanceof Error && e.message === "bad_shape" ? ccUi.badShape : problemOf(e)); },
  });
  const add = useMutation({
    mutationFn: (code: string) => chemistCodes.activate(code),
    onSuccess: () => { clearPending(); setFound(null); setTyped(""); setNote(ccUi.added); refresh(); },
    onError: (e) => setNote(problemOf(e)),
  });
  const use = useMutation({ mutationFn: (b: string) => chemistCodes.use(b), onSuccess: refresh, onError: (e) => setNote(problemOf(e)) });
  const remove = useMutation({ mutationFn: (b: string) => chemistCodes.remove(b), onSuccess: refresh, onError: (e) => setNote(problemOf(e)) });
  // A code that came in through the chemist's link is checked at once; the person still taps to add it.
  useEffect(() => {
    const pending = readPending();
    if (pending) { setTyped(pending); check.mutate(pending); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (mine.isPending) return <Loading />;
  if (mine.error) {
    return problemOf(mine.error) === ccUi.notReady
      ? <p className="text-lg font-semibold">{t(ccUi.notReady)}</p>
      : <LoadFailed onRetry={() => mine.refetch()} />;
  }
  const rows = mine.data ?? [];
  const showing = headerChemist(rows);
  return (
    <>
      <section className={card}>
        <p className="text-lg">{t(ccUi.what)}</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); check.mutate(typed); }}>
          <input aria-label={t(ccUi.codeLabel)} placeholder="MEGA-4821" value={typed} onChange={(e) => { setTyped(e.target.value); setFound(null); }} autoCapitalize="characters" autoComplete="off" className={input} />
          <button type="submit" disabled={check.isPending || !typed.trim()} className={btn}>{t(ccUi.check)}</button>
        </form>
        {found && (
          <div className="space-y-2 rounded-lg border-2 border-primary p-3">
            <p className="text-base">{t(ccUi.thisIs)}</p>
            <p className="text-2xl font-bold">{found.name}</p>
            <button type="button" disabled={add.isPending} onClick={() => add.mutate(found.code)} className={`${btn} w-full`}>{t(ccUi.add)}</button>
          </div>
        )}
        {note && <p role="status" className="text-lg font-semibold">{t(note)}</p>}
        <p className="text-base font-semibold">{t(ccUi.optional)}</p>
        <p className="text-base font-semibold">{t(ccUi.pin)}</p>
      </section>
      <section className={card}>
        <h2 className="text-xl font-bold">{t(ccUi.mine)}</h2>
        {rows.length === 0 ? <p className="text-lg">{t(ccUi.none)}</p> : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.business_id} className="space-y-2 rounded-lg border p-3">
                <p className="text-lg font-bold">{r.business_name} <span className="font-bold">{PLATFORM_TAG}</span></p>
                {!r.showing ? <p className="text-base">{t(ccUi.stopped)}</p>
                  : showing?.business_id === r.business_id ? <p className="text-base font-semibold text-primary">✓ {t(ccUi.showingNow)}</p> : null}
                <div className="flex flex-wrap gap-2">
                  {r.showing && showing?.business_id !== r.business_id && <button type="button" disabled={use.isPending} onClick={() => use.mutate(r.business_id)} className={btn2}>{t(ccUi.show)}</button>}
                  <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(r.business_id)} className={btn2}>{t(ccUi.remove)}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function ShopCode({ shop }: { shop: MyShop }) {
  const { t, lang } = useLang();
  const name = shop.businesses?.legal_name ?? "";
  const q = useQuery({ queryKey: ["cc-my-code", shop.business_id], queryFn: () => chemistCodes.myCode(shop.business_id), retry: false });
  const [note, setNote] = useState<Tx | null>(null);
  if (q.isPending || q.error) return null; // the customer part above already says "not switched on" or offers Try again
  const code = q.data;
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">{t(ccUi.shopTitle)} — {name}</h2>
      {!code ? <p className="text-lg">{t(ccUi.shopNone)}</p> : code.status !== "active" ? <p className="text-lg">{t(ccUi.shopStopped)}</p> : (
        <>
          <p className="select-all text-3xl font-bold tracking-wider">{code.code}</p>
          <p className="text-base">{t(ccUi.shopWhat)}</p>
          <button type="button" className={`${btn} w-full`} onClick={async () => { const r = await shareText(shareWords(name, code.code, lang === "te" ? "te" : "en")); setNote(r === "copied" ? ccUi.copied : null); }}>{t(ccUi.send)}</button>
          {note && <p role="status" className="text-lg font-semibold">{t(note)}</p>}
        </>
      )}
    </section>
  );
}

function OwnerPanel() {
  const { t } = useLang();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["cc-list"], queryFn: () => chemistCodes.list(), retry: false });
  const [note, setNote] = useState<Tx | null>(null);
  const done = () => { setNote(null); void qc.invalidateQueries({ queryKey: ["cc-list"] }); void qc.invalidateQueries({ queryKey: ["cc-my-code"] }); };
  const issue = useMutation({ mutationFn: (v: { b: string; w: string }) => chemistCodes.issue(v.b, v.w), onSuccess: done, onError: (e) => setNote(problemOf(e)) });
  const cancel = useMutation({ mutationFn: (b: string) => chemistCodes.cancel(b), onSuccess: done, onError: (e) => setNote(problemOf(e)) });
  if (list.isPending || list.error) return null;
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">{t(ccUi.ownerTitle)}</h2>
      {note && <p role="status" className="text-lg font-semibold">{t(note)}</p>}
      <ul className="space-y-3">
        {(list.data ?? []).map((r) => <OwnerRowCard key={r.business_id} row={r} busy={issue.isPending || cancel.isPending}
          onIssue={(w) => { if (!normWord(w)) return setNote(ccUi.badWord); if (r.status === "active" && !window.confirm(t(ccUi.reissueAsk))) return; issue.mutate({ b: r.business_id, w: normWord(w) }); }}
          onCancel={() => cancel.mutate(r.business_id)} />)}
      </ul>
    </section>
  );
}

function OwnerRowCard({ row, busy, onIssue, onCancel }: { row: OwnerRow; busy: boolean; onIssue: (word: string) => void; onCancel: () => void }) {
  const { t } = useLang();
  const [word, setWord] = useState(() => (row.code?.split("-")[0] ?? wordFrom(row.business_name)));
  return (
    <li className="space-y-2 rounded-lg border p-3">
      <p className="text-lg font-bold">{row.business_name}</p>
      <p className="text-base">
        {row.code ? <span className="font-bold tracking-wider">{row.code}</span> : t(ccUi.noCode)}
        {row.status === "cancelled" && <> · {t(ccUi.cancelled)}</>}
        {row.code && <> · {row.customers} {t(ccUi.used)}</>}
      </p>
      <div className="flex flex-wrap gap-2">
        <input aria-label={`${t(ccUi.word)} — ${row.business_name}`} placeholder={t(ccUi.word)} value={word} onChange={(e) => setWord(e.target.value)} maxLength={10} autoCapitalize="characters" className="min-h-11 w-36 min-w-0 rounded-lg border-2 border-input bg-background px-3 font-semibold uppercase" />
        <button type="button" disabled={busy} onClick={() => onIssue(word)} className={btn2}>{t(row.code ? ccUi.reissue : ccUi.issue)}</button>
        {row.status === "active" && <button type="button" disabled={busy} onClick={onCancel} className={btn2}>{t(ccUi.cancel)}</button>}
      </div>
    </li>
  );
}
