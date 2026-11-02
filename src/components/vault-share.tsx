import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LoadError } from "@/components/load-error";
import { useLang } from "@/lib/i18n";
import { psErrorText, psUi } from "@/lib/patient-shops";
import {
  daysLabel,
  SHARE_DAYS,
  consentKey,
  shareRequest,
  SHARED_URL_SECONDS,
  timeLeftText,
  vsUi,
  type ShareDays,
} from "@/lib/vault-share";

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

function useMyShares() {
  return useQuery({
    queryKey: ["my-record-shares"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_record_shares");
      if (error) throw error;
      return data ?? [];
    },
  });
}

function useJoinedShops() {
  return useQuery({
    queryKey: ["patient-shops"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_shops");
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Patient side: live shares of one vault record + a panel to share it with a joined shop. */
export function RecordShares({ recordId }: { recordId: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const shares = useMyShares();
  const live = (shares.data ?? []).filter((s) => s.record_id === recordId && s.live);
  const stop = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("revoke_record_share", { p_share: id });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["my-record-shares"] }),
  });
  const now = Date.now();
  return (
    <div className="mt-2 space-y-2">
      {live.map((s) => (
        <div key={s.id} className="rounded-lg border-2 border-accent bg-accent/10 p-2 text-sm">
          <p className="break-words font-semibold">
            {t(vsUi.sharedWith).replace("{shop}", s.shop_name)}
          </p>
          <p>
            {timeLeftText(s.expires_at, now, t)} ·{" "}
            {s.view_count > 0
              ? t(vsUi.viewed).replace("{n}", String(s.view_count))
              : t(vsUi.notViewed)}
          </p>
          <button
            type="button"
            disabled={stop.isPending}
            onClick={() => {
              if (confirm(t(vsUi.confirmStop))) stop.mutate(s.id);
            }}
            className="mt-1 min-h-11 rounded-lg border-2 border-destructive px-3 font-semibold text-destructive"
          >
            {t(vsUi.stop)}
          </button>
        </div>
      ))}
      {stop.error && (
        <p role="alert" className="text-destructive">
          {t(psErrorText(stop.error.message))}
        </p>
      )}
      {open ? (
        <SharePanel recordId={recordId} onDone={() => setOpen(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-11 w-full rounded-lg border-2 border-primary text-sm font-semibold text-primary"
        >
          {t(vsUi.share)}
        </button>
      )}
    </div>
  );
}

function SharePanel({ recordId, onDone }: { recordId: string; onDone: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const shops = useJoinedShops();
  const active = (shops.data ?? []).filter((s) => s.status === "active");
  const [biz, setBiz] = useState("");
  const [days, setDays] = useState<ShareDays>(1);
  // Consent belongs to one recipient + duration; changing either un-ticks it.
  const [consentFor, setConsentFor] = useState<string | null>(null);
  const consent = consentFor === consentKey(biz, days);
  const [notEligible, setNotEligible] = useState(false);
  const ready = shareRequest({ recipient: biz, shops: active, days, consentFor });
  const share = useMutation({
    mutationFn: async () => {
      // Re-check at save time: the shop may have left or been removed since this panel opened.
      const fresh = await shops.refetch();
      if (fresh.error) throw fresh.error;
      const req = shareRequest({ recipient: biz, shops: fresh.data ?? [], days, consentFor });
      if (!req) {
        setNotEligible(true);
        setBiz("");
        setConsentFor(null);
        throw new Error("not_eligible");
      }
      const { error } = await supabase.rpc("share_record", {
        p_record: recordId,
        p_business: req.business,
        p_days: req.days,
        p_consent: true,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-record-shares"] });
      onDone();
    },
  });
  return (
    <div className="space-y-2 rounded-lg border-2 p-3" aria-busy={shops.isPending}>
      <p className="font-bold">{t(vsUi.shareTitle)}</p>
      {shops.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
      {shops.error && <LoadError onRetry={() => shops.refetch()} />}
      {shops.data && active.length === 0 && <p>{t(vsUi.noShops)}</p>}
      {active.length > 0 && (
        <>
          <label className="block font-semibold">
            {t(vsUi.shop)}
            <select
              disabled={share.isPending}
              value={biz}
              onChange={(e) => {
                setBiz(e.target.value);
                setConsentFor(null);
                setNotEligible(false);
              }}
              className={input}
            >
              <option value="" disabled>
                {t(vsUi.chooseShop)}
              </option>
              {active.map((s) => (
                <option key={s.business_id} value={s.business_id}>
                  {s.shop_name}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="font-semibold">{t(vsUi.howLong)}</legend>
            <div className="grid grid-cols-3 gap-2">
              {SHARE_DAYS.map((d) => (
                <label
                  key={d}
                  className={`flex min-h-11 items-center justify-center rounded-lg border-2 text-sm font-semibold ${days === d ? "border-primary bg-primary text-primary-foreground" : ""}`}
                >
                  <input
                    type="radio"
                    name={`days-${recordId}`}
                    checked={days === d}
                    disabled={share.isPending}
                    onChange={() => {
                      setDays(d);
                      setConsentFor(null);
                    }}
                    className="sr-only"
                  />
                  {t(daysLabel[d])}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={consent}
              disabled={!biz || share.isPending}
              onChange={(e) => setConsentFor(e.target.checked ? consentKey(biz, days) : null)}
              className="mt-1 h-5 w-5 shrink-0"
            />
            {t(vsUi.consent)}
          </label>
          {!ready && !notEligible && <p className="text-sm">{t(vsUi.pickFirst)}</p>}
          {notEligible ? (
            <p role="alert" className="font-semibold text-destructive">
              {t(vsUi.notEligible)}
            </p>
          ) : (
            share.error && (
              <p role="alert" className="text-destructive">
                {t(psErrorText(share.error.message))}
              </p>
            )
          )}
        </>
      )}
      <div className="flex gap-2">
        {active.length > 0 && (
          <button
            type="button"
            disabled={!ready || share.isPending}
            onClick={() => share.mutate()}
            className="min-h-11 flex-1 rounded-lg bg-primary font-bold text-primary-foreground disabled:opacity-50"
          >
            {t(vsUi.confirm)}
          </button>
        )}
        <button
          type="button"
          onClick={onDone}
          className="min-h-11 flex-1 rounded-lg border-2 font-semibold"
        >
          {t(vsUi.close)}
        </button>
      </div>
    </div>
  );
}

/** Shop side: records patients are sharing with this shop right now. */
export function SharedWithShop({ business }: { business: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);
  const list = useQuery({
    queryKey: ["shop-shared-records", business],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_shop_shared_records", {
        p_business: business,
      });
      if (error) throw error;
      return data ?? [];
    },
  });
  async function openShare(id: string) {
    setErr(null);
    // Open the tab now (inside the click) so pop-up blockers allow it; fill it once the URL is ready.
    const w = window.open("", "_blank");
    if (w) w.opener = null;
    const { data: path, error } = await supabase.rpc("open_shared_record", { p_share: id });
    const signed =
      !error && path
        ? await supabase.storage.from("patient-vault").createSignedUrl(path, SHARED_URL_SECONDS)
        : null;
    if (!signed?.data?.signedUrl) {
      w?.close();
      setErr(t(vsUi.openFailed));
    } else if (w) {
      w.location.href = signed.data.signedUrl;
    } else {
      window.location.href = signed.data.signedUrl;
    }
    qc.invalidateQueries({ queryKey: ["shop-shared-records", business] });
  }
  const now = Date.now();
  return (
    <section className="space-y-2 print:hidden" aria-busy={list.isPending}>
      <h2 className="text-xl font-bold text-primary">{t(vsUi.shopTitle)}</h2>
      <p className="text-sm text-muted-foreground">{t(vsUi.shopHint)}</p>
      {list.isPending && <p aria-live="polite">{t(psUi.loading)}</p>}
      {list.error && <LoadError onRetry={() => list.refetch()} />}
      {list.data?.length === 0 && <p>{t(vsUi.nothing)}</p>}
      {err && (
        <p role="alert" className="text-destructive">
          {err}
        </p>
      )}
      <ul className="space-y-2">
        {list.data?.map((r) => (
          <li key={r.share_id} className="rounded-xl border bg-card p-3">
            <b className="break-words">{r.title}</b>
            <p className="break-words text-sm">
              {r.patient_name || t(psUi.patient)}
              {r.record_date ? ` · ${r.record_date}` : ""}
            </p>
            <p className="text-sm text-muted-foreground">{timeLeftText(r.expires_at, now, t)}</p>
            <button
              type="button"
              onClick={() => openShare(r.share_id)}
              className="mt-2 min-h-11 w-full rounded-lg border-2 border-primary font-semibold text-primary"
            >
              {t(vsUi.open)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
