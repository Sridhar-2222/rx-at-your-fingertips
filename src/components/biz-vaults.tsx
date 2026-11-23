// Business side of customer vaults (owner, 23 Nov 2026). Page flip: the menu shows big buttons only; each opens its
// own page with ← Back. Three ways to activate: open by phone (claim code), switch on/off for joined customers, and
// invite with vault. Messages go from the business's own phone (SMS or WhatsApp) and name no item (rule 00).
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loading, LoadFailed } from "@/components/net-status";
import { UploadChoices } from "@/components/upload-choices";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import { businessCustomers, joinCode, type Business } from "@/lib/biz-app";
import { phoneIn } from "@/lib/voice-journeys";
import {
  bvUi as u, claimLink, cleanPhone, failText, showCode, smsHref, STATUS, titleFromName, vaultInviteText, vaultJoinLink, vaultReadyText, waHref,
  type T,
} from "@/lib/biz-vault-core";
import { addFile, addNote, listVaults, newCode, openByPhone, setVault, startVault, vaultItems, viewItem, type BizVault } from "@/lib/biz-vault";

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const big = "flex min-h-16 w-full items-center rounded-2xl border-2 border-primary/20 bg-card px-4 text-left text-lg font-bold";
const origin = () => (typeof window !== "undefined" ? window.location.origin : undefined);
type Page = { kind: "menu" } | { kind: "phone" } | { kind: "switches" } | { kind: "invite" } | { kind: "list" } | { kind: "vault"; id: string; fresh?: { code: string } | undefined };

export function BusinessVaults({ biz }: { biz: Business }) {
  const { t } = useLang();
  const manager = biz.role === "owner" || biz.role === "admin";
  const [page, setPage] = useState<Page>({ kind: "menu" });
  const back = () => setPage({ kind: "menu" });
  if (page.kind === "menu") {
    const items: { k: Page["kind"]; label: T }[] = [
      ...(manager ? [{ k: "phone" as const, label: u.byPhone }, { k: "switches" as const, label: u.switches }, { k: "invite" as const, label: u.invite }] : []),
      { k: "list", label: u.list },
    ];
    return (
      <div className="space-y-3">
        <h2 className="text-xl font-bold text-primary">{t(u.title)}</h2>
        {items.map((x) => <button key={x.k} type="button" onClick={() => setPage({ kind: x.k } as Page)} className={big}>{t(x.label)}</button>)}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <button type="button" onClick={page.kind === "vault" ? () => setPage({ kind: "list" }) : back} className="min-h-11 font-semibold">{t(u.back)}</button>
      {page.kind === "phone" && <OpenByPhone biz={biz} onOpened={(id, code) => setPage({ kind: "vault", id, fresh: { code } })} />}
      {page.kind === "switches" && <Switches biz={biz} />}
      {page.kind === "invite" && <Invite biz={biz} />}
      {page.kind === "list" && <VaultList biz={biz} onOpen={(id) => setPage({ kind: "vault", id })} />}
      {page.kind === "vault" && <VaultPage biz={biz} id={page.id} fresh={page.fresh} />}
    </div>
  );
}

function Fail({ error }: { error: unknown }) {
  const { t } = useLang();
  if (!error) return null;
  return <p role="alert" className="font-semibold text-destructive">{t(failText(error instanceof Error ? error.message : String(error)))}</p>;
}

/** SMS / WhatsApp / Copy for a fixed message. */
function SendBar({ text, phone }: { text: string; phone: string | null }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid grid-cols-3 gap-2">
      <a href={smsHref(phone, text)} className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-2 text-center font-bold text-primary-foreground">{t(u.sms)}</a>
      <a href={waHref(phone, text)} target="_blank" rel="noopener" className="flex min-h-12 items-center justify-center rounded-xl bg-[#25D366] px-2 text-center font-bold text-white">{t(u.wa)}</a>
      <button type="button" onClick={() => { void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false)); }}
        className="min-h-12 rounded-xl border-2 border-primary font-bold text-primary">{t(copied ? u.copied : u.copy)}</button>
    </div>
  );
}

function OpenByPhone({ biz, onOpened }: { biz: Business; onOpened: (id: string, code: string) => void }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const mic = useListen(lang === "te" ? "te" : "en", (said) => { const n = phoneIn(said); if (n) setPhone(n); });
  const ok = cleanPhone(phone);
  const open = useMutation({
    mutationFn: () => openByPhone(biz.id, ok!, name),
    onSuccess: (r) => { void qc.invalidateQueries({ queryKey: ["biz-vaults", biz.id] }); onOpened(r.vault_id, r.code); },
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ok) open.mutate(); }} className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(u.byPhone)}</h2>
      <label className="block font-semibold">{t(u.phone)}
        <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="off" maxLength={16} className={`${input} text-xl tracking-wider`} />
      </label>
      <button type="button" onClick={() => (mic.listening ? mic.stop() : mic.listen())} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary">{mic.listening ? "■" : t(u.say)}</button>
      <OnlineAsk v={mic} />
      <label className="block font-semibold">{t(u.name)}
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={input} />
      </label>
      <button disabled={!ok || open.isPending} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(u.open)}</button>
      <Fail error={open.error} />
    </form>
  );
}

function Switches({ biz }: { biz: Business }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const customers = useQuery({ queryKey: ["biz-app", "customers", biz.id], queryFn: () => businessCustomers(biz.id) });
  const vaults = useQuery({ queryKey: ["biz-vaults", biz.id], queryFn: () => listVaults(biz.id) });
  const flip = useMutation({
    mutationFn: async ({ customer, vault }: { customer: string; vault: BizVault | undefined }) =>
      vault?.status === "active" ? setVault(vault.id, false) : startVault(biz.id, customer),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["biz-vaults", biz.id] }),
  });
  if (customers.isLoading || vaults.isLoading) return <Loading />;
  if (customers.error || vaults.error) return <LoadFailed onRetry={() => { void customers.refetch(); void vaults.refetch(); }} />;
  const byCustomer = new Map((vaults.data ?? []).filter((v) => v.customer_id).map((v) => [v.customer_id!, v]));
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(u.switches)}</h2>
      {!customers.data?.length ? <p>{t(u.noCustomers)}</p> : (
        <ul className="divide-y rounded-xl border">
          {customers.data.map((c) => {
            const v = byCustomer.get(c.customer_id);
            const on = v?.status === "active";
            return (
              <li key={c.customer_id} className="flex items-center justify-between gap-3 px-3 py-3">
                <span className="min-w-0 truncate font-semibold">{c.display_name || c.phone || "—"}</span>
                <button type="button" role="switch" aria-checked={on} disabled={flip.isPending} onClick={() => flip.mutate({ customer: c.customer_id, vault: v })}
                  className={`min-h-11 min-w-20 shrink-0 rounded-full px-4 font-bold ${on ? "bg-primary text-primary-foreground" : "border-2 border-input"}`}>{t(on ? u.on : u.off)}</button>
              </li>
            );
          })}
        </ul>
      )}
      <Fail error={flip.error} />
    </div>
  );
}

function Invite({ biz }: { biz: Business }) {
  const { t, lang } = useLang();
  const code = useQuery({ queryKey: ["biz-app", "code", biz.id], queryFn: () => biz.join_code ? Promise.resolve(biz.join_code) : joinCode(biz.id) });
  const [phone, setPhone] = useState("");
  if (code.isLoading) return <Loading />;
  if (code.error || !code.data) return <LoadFailed onRetry={() => void code.refetch()} />;
  const text = vaultInviteText(biz.name, vaultJoinLink(code.data, origin()), lang === "te" ? "te" : "en");
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(u.invite)}</h2>
      <p className="break-words rounded-xl bg-secondary p-3" role="status">{text}</p>
      <label className="block font-semibold">{t(u.inviteSend)}
        <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={16} className={input} />
      </label>
      <SendBar text={text} phone={cleanPhone(phone)} />
    </div>
  );
}

function VaultList({ biz, onOpen }: { biz: Business; onOpen: (id: string) => void }) {
  const { t } = useLang();
  const list = useQuery({ queryKey: ["biz-vaults", biz.id], queryFn: () => listVaults(biz.id) });
  if (list.isLoading) return <Loading />;
  if (list.error) return <LoadFailed onRetry={() => void list.refetch()} />;
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(u.list)}</h2>
      {!list.data?.length ? <p>{t(u.noVaults)}</p> : (
        <ul className="space-y-2">
          {list.data.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => onOpen(v.id)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border-2 bg-card px-3 text-left">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{v.customer_name || v.label || v.phone || "—"}</span>
                  {v.items != null && <span className="block text-xs">{v.items} {t(u.items)}</span>}
                </span>
                <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${v.status === "active" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{t(STATUS[v.status])}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function VaultPage({ biz, id, fresh }: { biz: Business; id: string; fresh?: { code: string } | undefined }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const manager = biz.role === "owner" || biz.role === "admin";
  const list = useQuery({ queryKey: ["biz-vaults", biz.id], queryFn: () => listVaults(biz.id) });
  const v = list.data?.find((x) => x.id === id);
  const open = v ? v.status === "pending" || v.status === "active" : false;
  const items = useQuery({ queryKey: ["biz-vault-items", id], queryFn: () => vaultItems(id), enabled: open });
  const [code, setCode] = useState<string | null>(fresh?.code ?? null);
  const [msg, setMsg] = useState<T | null>(null);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["biz-vaults", biz.id] }); void qc.invalidateQueries({ queryKey: ["biz-vault-items", id] }); };
  const again = useMutation({ mutationFn: () => newCode(id), onSuccess: (c) => setCode(c) });
  const flip = useMutation({ mutationFn: (on: boolean) => setVault(id, on), onSettled: refresh });
  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const f of files) {
        const r = await addFile(id, f, titleFromName(f.name, t({ en: "Photo", te: "ఫోటో" })));
        if (r === "type") return u.fileType;
        if (r === "big") return u.fileBig;
      }
      return u.saved;
    },
    onSuccess: (m) => { setMsg(m); refresh(); },
  });
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const saveNote = useMutation({ mutationFn: () => addNote(id, title, note), onSuccess: () => { setTitle(""); setNote(""); setMsg(u.saved); refresh(); } });
  if (list.isLoading) return <Loading />;
  if (list.error) return <LoadFailed onRetry={() => void list.refetch()} />;
  if (!v) return <p>{t(u.noVaults)}</p>;
  const l = lang === "te" ? "te" : "en";
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-xl font-bold text-primary">{v.customer_name || v.label || v.phone || "—"}</h2>
        <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-sm font-bold">{t(STATUS[v.status])}</span>
      </header>
      {v.status === "pending" && (code ? (
        <div className="space-y-3 rounded-2xl border-2 border-primary p-3">
          <p className="font-semibold">{t(u.opened)}</p>
          <p className="text-center font-mono text-3xl font-bold tracking-widest">{showCode(code)}</p>
          <SendBar text={vaultReadyText(biz.name, claimLink(code, origin()), l)} phone={v.phone} />
        </div>
      ) : manager && (
        <button type="button" disabled={again.isPending} onClick={() => again.mutate()} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary">{t(u.sendAgain)}</button>
      ))}
      {manager && (v.status === "active" || v.status === "off") && (
        <button type="button" role="switch" aria-checked={v.status === "active"} disabled={flip.isPending} onClick={() => flip.mutate(v.status !== "active")}
          className={`min-h-12 w-full rounded-xl font-bold ${v.status === "active" ? "bg-primary text-primary-foreground" : "border-2 border-input"}`}>
          {t(v.status === "active" ? u.on : u.off)}
        </button>
      )}
      <Fail error={again.error ?? flip.error ?? upload.error ?? saveNote.error} />
      {!open ? <p role="status">{t(u.offNote)}</p> : (
        <>
          <UploadChoices multiple showHint={false} disabled={upload.isPending} onFiles={(f) => { setMsg(null); upload.mutate(f); }} />
          {upload.isPending && <p role="status">{t(u.uploading)}</p>}
          <details className="rounded-xl border-2 p-3">
            <summary className="min-h-11 cursor-pointer font-semibold">{t(u.addNote)}</summary>
            <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) saveNote.mutate(); }} className="space-y-2 pt-2">
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={t(u.noteTitle)} className={input} />
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={3} aria-label={t(u.note)} className={`${input} py-2`} />
              <button disabled={!note.trim() || saveNote.isPending} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">{t(u.save)}</button>
            </form>
          </details>
          {msg && <p role="status" className="font-semibold">{t(msg)}</p>}
          <ItemList items={items.data} loading={items.isLoading} failed={!!items.error} onRetry={() => void items.refetch()} />
        </>
      )}
    </div>
  );
}

export function ItemList({ items, loading, failed, onRetry }: { items: Awaited<ReturnType<typeof vaultItems>> | undefined; loading: boolean; failed: boolean; onRetry: () => void }) {
  const { t } = useLang();
  const [err, setErr] = useState(false);
  if (loading) return <Loading />;
  if (failed) return <LoadFailed onRetry={onRetry} />;
  if (!items?.length) return <p>{t(u.nothing)}</p>;
  return (
    <ul className="divide-y rounded-xl border">
      {items.map((i) => (
        <li key={i.id} className="flex items-start justify-between gap-3 px-3 py-3">
          <span className="min-w-0">
            <span className="block font-semibold">{i.kind === "file" ? (i.mime === "application/pdf" ? "📄 " : "🖼️ ") : "📝 "}{i.title}</span>
            {i.note && <span className="block whitespace-pre-wrap break-words text-sm">{i.note}</span>}
            <span className="block text-xs">{new Date(i.created_at).toLocaleDateString("en-IN")}</span>
          </span>
          {i.kind === "file" && (
            <button type="button" onClick={() => { setErr(false); void viewItem(i).catch(() => setErr(true)); }} className="min-h-11 shrink-0 rounded-lg border-2 border-primary px-3 font-semibold text-primary">{t(u.view)}</button>
          )}
        </li>
      ))}
      {err && <li className="px-3 py-2"><Fail error={new Error("view")} /></li>}
    </ul>
  );
}
