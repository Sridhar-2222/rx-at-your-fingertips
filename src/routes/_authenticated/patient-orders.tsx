import { createFileRoute, Link } from "@tanstack/react-router";
import { WhatsAppShare } from "@/components/whatsapp-share";
import { patientJoinMessage } from "@/lib/whatsapp-share";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { ShopHoursCard } from "@/components/shop-hours";
import { LoadError } from "@/components/load-error";
import { posterUi } from "@/lib/shop-poster";
import { SharedWithShop } from "@/components/vault-share";
import { supabase } from "@/integrations/supabase/client";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { QR_JOIN_ENABLED } from "@/lib/launch-flags";
import {
  joinUrl,
  parseItems,
  prettyCode,
  psErrorText,
  psUi,
  qrSvg,
  shopActions,
  statusText, collectChoices, collectText, paiseText, rupeesToPaise, type ShopAction } from "@/lib/patient-shops";

export const Route = createFileRoute("/_authenticated/patient-orders")({
  head: () => ({
    meta: [
      { title: "Patient pre-orders — Rx Fingertip" },
      { name: "description", content: "Your shop code and medicine pre-orders from patients." },
      { property: "og:title", content: "Patient pre-orders — Rx Fingertip" },
      { property: "og:description", content: "Chemist view of patient pre-orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PatientOrdersPage,
});

function PatientOrdersPage() {
  const { t } = useLang();
  const mine = useMyShops();
  const chemists = (mine.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const [pick, setPick] = useState("");
  const biz = chemists.find((s) => s.business_id === pick) ?? chemists[0];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(psUi.shopTitle)}</h1>
        {mine.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
        {mine.error && <LoadError onRetry={() => mine.refetch()} />}
        {mine.data && !biz && <p>{t(psUi.noChemist)}</p>}
        {biz && (
          <>
            <ShopPicker list={chemists} value={biz.business_id} onChange={setPick} />
            {biz.role === "owner" || biz.role === "admin" ? (
              <QrCard business={biz.business_id} name={biz.businesses?.legal_name ?? ""} />
            ) : (
              <p role="note" className="rounded-lg bg-secondary p-3 text-sm">
                {t(psUi.adminOnlyQr)}
              </p>
            )}
            <ShopHoursCard business={biz.business_id} isAdmin={biz.role === "owner" || biz.role === "admin"} />
            <Incoming business={biz.business_id} />
            <SharedWithShop business={biz.business_id} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function QrCard({ business, name }: { business: string; name: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const code = useQuery({
    queryKey: ["join-code", business],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("shop_join_code", { p_business: business });
      if (error) throw error;
      return data;
    },
  });
  const rotate = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("rotate_shop_join_code", { p_business: business });
      if (error) throw error;
      return data;
    },
    onSuccess: (c) => qc.setQueryData(["join-code", business], c),
  });
  const url = code.data ? joinUrl(window.location.origin, code.data) : "";
  return (
    <section
      className="space-y-3 rounded-2xl border-2 bg-card p-4 text-center print:border-0"
      aria-busy={code.isPending}
    >
      <h2 className="text-xl font-bold text-primary">{t(psUi.qrTitle)}</h2>
      {code.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
      {code.error && <LoadError onRetry={() => code.refetch()} />}
      {code.data && (
        <>
          <p className="break-words text-lg font-bold">{name}</p>
          {QR_JOIN_ENABLED && (
            <div
              role="img"
              aria-label={t(psUi.qrAlt).replace("{shop}", name)}
              className="mx-auto w-56 max-w-full bg-white p-1"
              dangerouslySetInnerHTML={{ __html: qrSvg(url) }}
            />
          )}
          <p className="font-mono text-2xl font-bold tracking-widest">{prettyCode(code.data)}</p>
          <p className="break-all text-xs text-muted-foreground">{url}</p>
          <p className="text-sm print:hidden">{t(psUi.qrHint)}</p>
          <WhatsAppShare text={patientJoinMessage(name, url)} className="w-full print:hidden" />
          <div className="flex gap-2 print:hidden">
            {QR_JOIN_ENABLED && (
              <Link
                to="/shop-poster"
                search={{ shop: business }}
                className="flex min-h-11 flex-1 items-center justify-center rounded-lg border-2 border-primary font-semibold text-primary"
              >
                {t(posterUi.print)}
              </Link>
            )}
            <button
              type="button"
              disabled={rotate.isPending}
              onClick={() => {
                if (confirm(t(psUi.confirmRotate))) rotate.mutate();
              }}
              className="min-h-11 flex-1 rounded-lg border-2 font-semibold"
            >
              {t(psUi.rotate)}
            </button>
          </div>
          {rotate.error && (
            <p role="alert" className="text-destructive">
              {t(psErrorText(rotate.error.message))}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Incoming({ business }: { business: string }) {
  const { t } = useLang();
  const list = useQuery({
    queryKey: ["shop-preorders", business],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_shop_preorders", { p_business: business });
      if (error) throw error;
      return data ?? [];
    },
  });
  return (
    <section className="space-y-2 print:hidden" aria-busy={list.isPending}>
      <h2 className="text-xl font-bold text-primary">{t(psUi.incoming)}</h2>
      {list.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
      {list.error && <LoadError onRetry={() => list.refetch()} />}
      {list.data?.length === 0 && <p>{t(psUi.empty)}</p>}
      <ul className="space-y-2">
        {list.data?.map((o) => (
          <OrderRow key={o.id} o={o} business={business} />
        ))}
      </ul>
    </section>
  );
}

type ShopOrder = {
  id: string;
  status: string;
  note: string | null;
  shop_reply: string | null;
  created_at: string;
  patient_name: string | null;
  patient_phone: string | null;
  items: unknown;
  price_paise?: number | null;
  collect_by?: string | null;
};

function OrderRow({ o, business }: { o: ShopOrder; business: string }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [reply, setReply] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  // Patient Connect answers (issue #682 Stage 1.1): optional final price and collect-by time with the answer.
  const [price, setPrice] = useState("");
  const [when, setWhen] = useState<string | null>(null);
  const choices = collectChoices();
  // Owner, 21 Nov 2026: WhatsApp may not carry medicine orders (Commerce Policy), so after the shop answers, the
  // patient gets our own phone notification instead — no medicine names, nothing sent through WhatsApp.
  const notifyPatient = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      await fetch("/api/push-order-update", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ preorder: o.id }) });
    } catch { /* the patient still sees the answer in the app */ }
  };
  const act = useMutation({
    mutationFn: async (status: ShopAction) => {
      const paise = status === "ready" || status === "arranging" ? rupeesToPaise(price) : null;
      if (paise === "bad") throw new Error("bad_price");
      const { error } = await supabase.rpc("respond_preorder", {
        p_id: o.id,
        p_status: status,
        p_reply: reply.trim(),
        ...(paise !== null ? { p_price_paise: paise } : {}),
        ...((status === "ready" || status === "arranging") && when ? { p_collect_by: when } : {}),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_d, status) => { if (status === "ready" || status === "arranging" || status === "unavailable") void notifyPatient(); setReply(""); setNoteOpen(false); setPrice(""); setWhen(null); },
    onSettled: () => qc.invalidateQueries({ queryKey: ["shop-preorders", business] }),
  });
  const actions = shopActions(o.status);
  const label = {
    ready: psUi.markReady,
    arranging: psUi.markArranging,
    unavailable: psUi.markUnavailable,
    collected: psUi.markCollected,
  } as const;
  const answering = actions.includes("ready") && o.status !== "ready";
  return (
    <li className="rounded-xl border bg-card p-3">
      <div className="flex flex-wrap justify-between gap-2">
        <b className="min-w-0 break-words">
          {o.patient_name === null ? (
            <span className="text-muted-foreground">{t(psUi.patientLeft)}</span>
          ) : (
            o.patient_name || t(psUi.patient)
          )}
        </b>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-bold ${o.status === "requested" || o.status === "arranging" ? "bg-accent text-accent-foreground" : "bg-secondary"}`}
        >
          {t(statusText[o.status] ?? statusText["requested"]!)}
        </span>
      </div>
      {o.patient_phone && (
        <a
          href={`tel:${o.patient_phone}`}
          className="inline-flex min-h-11 items-center text-sm underline"
        >
          {o.patient_phone}
        </a>
      )}
      <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
      <ul className="mt-1 list-disc pl-5">
        {parseItems(o.items).map((it, i) => (
          <li key={i} className="break-words">
            {it.name} × {it.qty}
          </li>
        ))}
      </ul>
      {o.note && <p className="mt-1 break-words text-sm">{o.note}</p>}
      {o.shop_reply && <p className="mt-1 break-words text-sm font-semibold">{o.shop_reply}</p>}
      {(o.price_paise != null || o.collect_by) && (
        <p className="mt-1 text-sm font-semibold">
          {o.price_paise != null && <>{t(psUi.priceIs)}: {paiseText(o.price_paise)} </>}
          {o.collect_by && <>· {t(psUi.collectAt)}: {collectText(o.collect_by, lang === "te")}</>}
        </p>
      )}
      {actions.length > 0 && (
        <div className="mt-2 space-y-2">
          {noteOpen ? (
            <label className="block text-sm font-semibold">
              {t(psUi.reply)}
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                maxLength={300}
                className="min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3"
              />
            </label>
          ) : (
            <button type="button" onClick={() => setNoteOpen(true)} className="min-h-11 text-sm underline">✏️ {t(psUi.reply)}</button>
          )}
          {answering && (
            <div className="space-y-2">
              <label className="block text-sm font-semibold">
                {t(psUi.price)}
                <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="185"
                  className="min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3" />
              </label>
              <div role="group" aria-label={t(psUi.collectBy)} className="space-y-1">
                <p className="text-sm font-semibold">{t(psUi.collectBy)}</p>
                <div className="flex flex-wrap gap-2">
                  {choices.map((c) => (
                    <button key={c.key} type="button" aria-pressed={when === c.at} onClick={() => setWhen(when === c.at ? null : c.at)}
                      className={`min-h-11 rounded-lg border-2 px-3 text-sm ${when === c.at ? "border-primary bg-primary text-primary-foreground" : ""}`}>
                      {t(psUi[c.key])}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <button
                key={a}
                type="button"
                disabled={act.isPending}
                onClick={() => act.mutate(a)}
                className={`min-h-11 flex-1 rounded-lg border-2 px-3 text-sm font-semibold ${a === "unavailable" ? "" : a === "arranging" ? "border-primary text-primary" : "border-primary bg-primary text-primary-foreground"}`}
              >
                {t(label[a])}
              </button>
            ))}
          </div>
          {act.error && (
            <p role="alert" className="text-destructive">
              {t(psErrorText(act.error.message))}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
