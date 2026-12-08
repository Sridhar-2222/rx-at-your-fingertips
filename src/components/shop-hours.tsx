// Shop open / closed status: customers see it on /my-shops; the chemist sets it on /patient-orders.
// Rules: src/lib/shop-hours.ts. Database: 20261208120000_shop_hours (until applied, screens say "not switched on yet").
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  DAY_SHORT,
  QUICK_CLOSE,
  QUICK_MINUTES,
  QUICK_TIMES,
  hoursNotSetUp,
  shopStatus,
  shUi,
  timeText,
  toMin,
  type ShopHours,
} from "@/lib/shop-hours";

type RpcFn = (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
// Called as a method so supabase-js keeps its `this`.
const rpc: RpcFn = (fn, args) => (supabase.rpc as unknown as RpcFn)(fn, args);

/** Re-render every minute so "open now" turns into "closed now" on time. */
function useMinute(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** Customer: one line per joined shop that has set its hours. Shows nothing otherwise. */
export function ShopStatusStrip({ shops }: { shops: { business_id: string; shop_name: string }[] }) {
  const { t } = useLang();
  const now = useMinute();
  const hours = useQuery({
    queryKey: ["my-shops-hours"],
    enabled: shops.length > 0,
    retry: false,
    refetchInterval: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await rpc("my_shops_hours");
      if (error) {
        if (hoursNotSetUp(error)) return [] as ShopHours[];
        throw error;
      }
      return (data ?? []) as ShopHours[];
    },
  });
  const rows = shops
    .map((s) => ({ s, st: shopStatus(hours.data?.find((h) => h.business_id === s.business_id), now) }))
    .filter((r) => r.st);
  if (rows.length === 0) return null;
  return (
    <ul className="space-y-2" aria-live="polite">
      {rows.map(({ s, st }) => (
        <li
          key={s.business_id}
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 p-3 ${st!.open ? "border-emerald-600/60" : "border-red-600/50"}`}
        >
          <span className="min-w-0 break-words font-bold">{s.shop_name}</span>
          <span className="font-semibold">{t(st!.text)}</span>
        </li>
      ))}
    </ul>
  );
}

const chip = (on: boolean) =>
  `min-h-11 rounded-lg border-2 px-3 font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background"}`;

/** Chemist: current status, quick "closed now" marks for everyone, regular hours for owner/admin. */
export function ShopHoursCard({ business, isAdmin }: { business: string; isAdmin: boolean }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const now = useMinute();
  const key = ["shop-hours", business];
  const hours = useQuery({
    queryKey: key,
    retry: false,
    queryFn: async () => {
      const { data, error } = await rpc("get_shop_hours", { p_business: business });
      if (error) {
        if (hoursNotSetUp(error)) return "off" as const;
        throw error;
      }
      return ((data ?? []) as ShopHours[])[0] ?? null;
    },
  });
  const h = hours.data && hours.data !== "off" ? hours.data : null;
  const [all, setAll] = useState(false);
  const [opens, setOpens] = useState("09:00");
  const [closes, setCloses] = useState("22:00");
  const [days, setDays] = useState<number[]>([]);
  useEffect(() => {
    if (!h) return;
    setAll(h.open_24x7);
    if (h.opens) setOpens(h.opens.slice(0, 5));
    if (h.closes) setCloses(h.closes.slice(0, 5));
    setDays(h.closed_days ?? []);
  }, [h?.open_24x7, h?.opens, h?.closes, h?.closed_days?.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await rpc("set_shop_hours", {
        p_business: business,
        p_open_24x7: all,
        p_opens: all ? null : opens,
        p_closes: all ? null : closes,
        p_closed_days: days,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
  const mark = useMutation({
    mutationFn: async (v: { state: "open" | "closed" | null; minutes: number | null }) => {
      const { error } = await rpc("set_shop_now", { p_business: business, p_state: v.state, p_minutes: v.minutes });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  if (hours.data === "off") {
    return <p className="rounded-xl bg-muted p-3 text-sm font-semibold">{t(shUi.title)} · {t(shUi.notSetUp)}</p>;
  }
  const st = shopStatus(h, now);
  const sameHours = all ? (h?.open_24x7 ?? false) : opens !== closes;
  return (
    <details className="rounded-xl border bg-card p-3" open={!h}>
      <summary className="cursor-pointer text-lg font-bold">
        {t(shUi.title)} {st ? `· ${t(st.text)}` : ""}
      </summary>
      <div className="mt-3 space-y-4">
        <p className="font-semibold">
          {t(shUi.customerSees)} {st ? t(st.text) : t(shUi.notYet)}
        </p>

        <div className="flex flex-wrap gap-2" role="group" aria-label={t(shUi.closedNow)}>
          <span className="w-full font-semibold">{t(shUi.closedNow)}</span>
          {QUICK_MINUTES.map((m) => (
            <button key={m} type="button" className={chip(false)} disabled={mark.isPending}
              onClick={() => mark.mutate({ state: "closed", minutes: m })}>
              🔴 {t(shUi.minutes(m))}
            </button>
          ))}
          <button type="button" className={chip(false)} disabled={mark.isPending}
            onClick={() => mark.mutate({ state: "open", minutes: 120 })}>
            🟢 {t(shUi.openNow)}
          </button>
          {h?.now_state && (
            <button type="button" className={chip(true)} disabled={mark.isPending}
              onClick={() => mark.mutate({ state: null, minutes: null })}>
              ↩ {t(shUi.backToHours)}
            </button>
          )}
        </div>

        {isAdmin ? (
          <form
            className="space-y-3 border-t pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <button type="button" className={chip(all)} aria-pressed={all} onClick={() => setAll((v) => !v)}>
              {t(shUi.allDay)}
            </button>
            {!all && (
              <>
                <TimePick label={t(shUi.opens)} value={opens} onChange={setOpens} quick={QUICK_TIMES} />
                <TimePick label={t(shUi.closes)} value={closes} onChange={setCloses} quick={QUICK_CLOSE} />
              </>
            )}
            <div className="flex flex-wrap gap-2" role="group" aria-label={t(shUi.closedOn)}>
              <span className="w-full font-semibold">{t(shUi.closedOn)}</span>
              {DAY_SHORT.map((d, i) => {
                const on = days.includes(i);
                return (
                  <button key={i} type="button" className={chip(on)} aria-pressed={on}
                    onClick={() => setDays((v) => (on ? v.filter((x) => x !== i) : v.length < 6 ? [...v, i] : v))}>
                    {t(d)}
                  </button>
                );
              })}
            </div>
            <button type="submit" disabled={save.isPending || !sameHours}
              className="min-h-12 w-full rounded-xl bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50">
              {save.isSuccess ? `✓ ${t(shUi.saved)}` : t(shUi.save)}
            </button>
          </form>
        ) : (
          <p className="text-sm">{t(shUi.ownerSets)}</p>
        )}
        {(save.isError || mark.isError || hours.isError) && (
          <p role="alert" className="text-destructive">{t(shUi.failed)}</p>
        )}
      </div>
    </details>
  );
}

function TimePick({ label, value, onChange, quick }: {
  label: string; value: string; onChange: (v: string) => void; quick: readonly string[];
}) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 font-semibold">
        {label}
        <input type="time" value={value} onChange={(e) => onChange(e.target.value)}
          className="min-h-11 rounded-lg border-2 border-input bg-background px-2" />
      </label>
      {quick.map((q) => (
        <button key={q} type="button" className={chip(value === q)} onClick={() => onChange(q)}>{t(timeText(toMin(q) ?? 0))}</button>
      ))}
    </div>
  );
}
