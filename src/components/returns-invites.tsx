import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { WhatsAppShare } from "@/components/whatsapp-share";
import { distributorInviteMessage } from "@/lib/whatsapp-share";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { inr, rpcErrText } from "@/lib/orders";
import {
  creditOk,
  inviteCodeOk,
  reasonText,
  RETURN_REASONS,
  returnQtyOk,
  returnStatusText,
  rtUi,
  showCode,
  type ReturnReason,
} from "@/lib/returns";

type Tx = { en: string; te: string };
type Partner = { partner_id: string; partner_name: string };
const card = "rounded-xl border bg-card p-4 space-y-3";
const btn =
  "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const btn2 = "min-h-11 rounded-lg border-2 border-input px-3 font-bold disabled:opacity-60";
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const day = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
function errMsg(t: (x: Tx) => string, e: unknown) {
  const m = (e as { message?: string })?.message ?? "";
  const k = Object.keys(rpcErrText).find((key) => m.includes(key));
  return t((k && rpcErrText[k]) || rtUi.failed);
}

/** Distributor owner/admin: make single-use invite codes and see who used them. */
export function InvitePanel({ biz, isAdmin, bizName = "" }: { biz: string; isAdmin: boolean; bizName?: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);
  const list = useQuery({
    queryKey: ["trade-invites", biz],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_trade_invites", { p_distributor: biz });
      if (error) throw error;
      return data ?? [];
    },
  });
  const make = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_trade_invite", { p_distributor: biz });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trade-invites", biz] }),
    onError: (e) => setErr(errMsg(t, e)),
  });
  return (
    <section className={card} aria-labelledby="inv-h">
      <h2 id="inv-h" className="text-xl font-bold text-primary">
        {t(rtUi.inviteTitle)}
      </h2>
      {!isAdmin ? (
        <p>{t(rtUi.ownerOnly)}</p>
      ) : (
        <>
          <p className="text-sm">{t(rtUi.inviteHelp)}</p>
          <button
            type="button"
            className={btn}
            disabled={make.isPending}
            onClick={() => {
              setErr(null);
              make.mutate();
            }}
          >
            {t(rtUi.makeCode)}
          </button>
          {make.data && (
            <p
              className="rounded-lg bg-primary/10 p-3 text-center font-mono text-2xl font-bold tracking-widest text-primary"
              data-testid="new-invite"
            >
              {showCode(make.data)}
            </p>
          )}
          {err && (
            <p role="alert" className="font-semibold text-destructive">
              {err}
            </p>
          )}
          <ul className="space-y-1 text-sm">
            {(list.data ?? []).map((i) => (
              <li key={i.code} className="flex flex-wrap justify-between gap-2 border-b py-1">
                <span className="font-mono font-bold">{showCode(i.code)}</span>
                <span>
                  {i.used_at
                    ? `${t(rtUi.usedBy)} ${i.chemist_name ?? "—"}`
                    : new Date(i.expires_at) < new Date()
                      ? t(rtUi.expired)
                      : `${t(rtUi.validTill)} ${day(i.expires_at)}`}
                </span>
                {!i.used_at && new Date(i.expires_at) >= new Date() && (
                  <WhatsAppShare
                    text={distributorInviteMessage(bizName || "Rx Fingertip", showCode(i.code), window.location.origin)}
                    className="w-full"
                  />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Chemist owner/admin: link to a distributor by entering their invite code. */
export function AcceptInvite({ biz, isAdmin }: { biz: string; isAdmin: boolean }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("accept_trade_invite", { p_chemist: biz, p_code: code });
      if (error) throw error;
    },
    onSuccess: () => {
      setCode("");
      setMsg({ ok: true, text: t(rtUi.linked) });
      qc.invalidateQueries({ queryKey: ["trade-links", biz] });
    },
    onError: (e) => setMsg({ ok: false, text: errMsg(t, e) }),
  });
  if (!isAdmin) return null;
  return (
    <form
      className="space-y-2 rounded-lg border-2 border-accent p-3"
      aria-label={t(rtUi.haveCode)}
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        if (!inviteCodeOk(code)) {
          setMsg({ ok: false, text: t(rtUi.badCode) });
          return;
        }
        m.mutate();
      }}
    >
      <p className="font-bold text-primary">{t(rtUi.haveCode)}</p>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(rtUi.enterCode)}</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={12}
          className={`${input} font-mono uppercase tracking-widest`}
        />
      </label>
      <button className={btn} disabled={m.isPending}>
        {t(rtUi.useCode)}
      </button>
      {msg && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`font-semibold ${msg.ok ? "text-primary" : "text-destructive"}`}
        >
          {msg.text}
        </p>
      )}
    </form>
  );
}

type Ret = {
  id: string;
  chemist_id: string;
  distributor_id: string;
  product_name: string;
  batch: string | null;
  qty: number;
  reason: ReturnReason;
  note: string | null;
  status: string;
  credit_amount: number | null;
  decision_note: string | null;
  created_at: string;
};

/** Returns for both sides: the chemist sends and takes back; the distributor accepts with a credit or rejects. */
export function ReturnsSection({
  biz,
  side,
  partners,
}: {
  biz: string;
  side: "chemist" | "distributor";
  partners: Partner[];
}) {
  const { t } = useLang();
  const names = Object.fromEntries(partners.map((p) => [p.partner_id, p.partner_name]));
  const list = useQuery({
    queryKey: ["returns", biz],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stock_returns")
        .select(
          "id, chemist_id, distributor_id, product_name, batch, qty, reason, note, status, credit_amount, decision_note, created_at",
        )
        .eq(side === "chemist" ? "chemist_id" : "distributor_id", biz)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as Ret[];
    },
  });
  return (
    <section className={card} aria-labelledby="ret-h">
      <h2 id="ret-h" className="text-xl font-bold text-primary">
        {t(rtUi.returnsTitle)}
      </h2>
      {side === "chemist" && <SendReturn biz={biz} partners={partners} />}
      {list.error && (
        <p role="alert" className="text-destructive">
          {t(rtUi.failed)}
        </p>
      )}
      {list.data?.length === 0 && <p>{t(rtUi.none)}</p>}
      <ul className="space-y-2">
        {(list.data ?? []).map((r) => (
          <ReturnRow
            key={r.id}
            r={r}
            side={side}
            biz={biz}
            party={names[side === "chemist" ? r.distributor_id : r.chemist_id] ?? "—"}
          />
        ))}
      </ul>
    </section>
  );
}

function SendReturn({ biz, partners }: { biz: string; partners: Partner[] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const stock = useQuery({
    queryKey: ["stock-for-return", biz],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_stock_entries")
        .select("id, product_name, batch, quantity, expiry_date")
        .eq("business_id", biz)
        .gt("quantity", 0)
        .order("product_name")
        .limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });
  const [f, setF] = useState({
    dist: "",
    entry: "",
    qty: "",
    reason: "expired" as ReturnReason,
    note: "",
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dist = f.dist || partners[0]?.partner_id || "";
  const cur = (stock.data ?? []).find((e) => e.id === f.entry);
  const qtyOk = !!cur && returnQtyOk(f.qty, Number(cur.quantity));
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("send_return", {
        p_chemist: biz,
        p_distributor: dist,
        p_entry: f.entry,
        p_qty: Number(f.qty),
        p_reason: f.reason,
        p_note: (f.note.trim() || null) as string,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setF({ ...f, entry: "", qty: "", note: "" });
      setMsg({ ok: true, text: t(rtUi.sent) });
      qc.invalidateQueries({ queryKey: ["returns", biz] });
      qc.invalidateQueries({ queryKey: ["stock-for-return", biz] });
    },
    onError: (e) => setMsg({ ok: false, text: errMsg(t, e) }),
  });
  if (partners.length === 0) return null;
  return (
    <form
      className="space-y-2 rounded-lg border-2 border-accent p-3"
      aria-label={t(rtUi.sendReturn)}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        if (!qtyOk) {
          setMsg({ ok: false, text: t(rtUi.badQty) });
          return;
        }
        m.mutate();
      }}
    >
      <p className="font-bold text-primary">{t(rtUi.sendReturn)}</p>
      <p className="text-sm">{t(rtUi.returnHelp)}</p>
      {partners.length > 1 && (
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t(rtUi.distributor)}</span>
          <select
            value={dist}
            onChange={(e) => setF({ ...f, dist: e.target.value })}
            className={input}
          >
            {partners.map((p) => (
              <option key={p.partner_id} value={p.partner_id}>
                {p.partner_name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(rtUi.item)}</span>
        <select
          value={f.entry}
          onChange={(e) => setF({ ...f, entry: e.target.value })}
          className={input}
        >
          <option value="">{t(rtUi.pickItem)}</option>
          {(stock.data ?? []).map((e) => (
            <option key={e.id} value={e.id}>
              {e.product_name}
              {e.batch ? ` · ${e.batch}` : ""} ({Number(e.quantity)})
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t(rtUi.qty)}</span>
          <input
            inputMode="decimal"
            value={f.qty}
            onChange={(e) => setF({ ...f, qty: e.target.value })}
            className={input}
            aria-invalid={!!f.qty && !qtyOk}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t(rtUi.reason)}</span>
          <select
            value={f.reason}
            onChange={(e) => setF({ ...f, reason: e.target.value as ReturnReason })}
            className={input}
          >
            {RETURN_REASONS.map((r) => (
              <option key={r} value={r}>
                {t(reasonText[r])}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(rtUi.note)}</span>
        <input
          value={f.note}
          maxLength={300}
          onChange={(e) => setF({ ...f, note: e.target.value })}
          className={input}
        />
      </label>
      <button className={btn} disabled={!f.entry || m.isPending}>
        {t(rtUi.send)}
      </button>
      {msg && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`font-semibold ${msg.ok ? "text-primary" : "text-destructive"}`}
        >
          {msg.text}
        </p>
      )}
    </form>
  );
}

function ReturnRow({
  r,
  side,
  biz,
  party,
}: {
  r: Ret;
  side: "chemist" | "distributor";
  biz: string;
  party: string;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [credit, setCredit] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const done = () => {
    qc.invalidateQueries({ queryKey: ["returns", biz] });
    qc.invalidateQueries({ queryKey: ["ledger", biz] });
    qc.invalidateQueries({ queryKey: ["stock-for-return", biz] });
  };
  const decide = useMutation({
    mutationFn: async (accept: boolean) => {
      const { error } = await supabase.rpc("decide_return", {
        p_id: r.id,
        p_accept: accept,
        p_credit: (accept ? Number(credit) : null) as number,
        p_note: (note.trim() || null) as string,
      });
      if (error) throw error;
    },
    onSuccess: done,
    onError: (e) => setErr(errMsg(t, e)),
  });
  const back = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("take_back_return", { p_id: r.id });
      if (error) throw error;
    },
    onSuccess: done,
    onError: (e) => setErr(errMsg(t, e)),
  });
  return (
    <li className="space-y-2 rounded-lg border p-3" data-testid="return-row">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 break-words">
          <b>{r.product_name}</b>
          {r.batch && ` · ${r.batch}`} × {Number(r.qty)}
          <br />
          <span className="text-sm text-muted-foreground">
            {party} · {t(reasonText[r.reason])} · {day(r.created_at)}
          </span>
        </p>
        <span className="shrink-0 rounded-full bg-accent px-2 text-xs font-bold text-accent-foreground">
          {t(returnStatusText[r.status] ?? { en: r.status, te: r.status })}
        </span>
      </div>
      {r.note && <p className="text-sm italic">{r.note}</p>}
      {r.status === "accepted" && (
        <p className="text-sm font-semibold text-primary">
          {t(rtUi.credited)} {inr(Number(r.credit_amount))}
          {r.decision_note ? ` · ${r.decision_note}` : ""}
        </p>
      )}
      {r.status === "rejected" && r.decision_note && <p className="text-sm">{r.decision_note}</p>}
      {side === "distributor" && r.status === "sent" && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-sm font-semibold">{t(rtUi.credit)}</span>
              <input
                inputMode="decimal"
                value={credit}
                onChange={(e) => setCredit(e.target.value)}
                className={input}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-semibold">{t(rtUi.note)}</span>
              <input
                value={note}
                maxLength={300}
                onChange={(e) => setNote(e.target.value)}
                className={input}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btn}
              disabled={!creditOk(credit) || decide.isPending}
              onClick={() => {
                setErr(null);
                decide.mutate(true);
              }}
            >
              {t(rtUi.accept)}
            </button>
            <button
              type="button"
              className={btn2}
              disabled={decide.isPending}
              onClick={() => {
                setErr(null);
                decide.mutate(false);
              }}
            >
              {t(rtUi.reject)}
            </button>
          </div>
        </div>
      )}
      {side === "chemist" && r.status === "rejected" && (
        <button
          type="button"
          className={btn2}
          disabled={back.isPending}
          onClick={() => {
            setErr(null);
            back.mutate();
          }}
        >
          {t(rtUi.takeBack)}
        </button>
      )}
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {err}
        </p>
      )}
    </li>
  );
}
