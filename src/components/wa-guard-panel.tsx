// /auto-live "Flagged numbers" (owner decision 26 Nov 2026: shared blocklist between the bot and the app).
// Platform owner only (wa_admin_guard / wa_admin_guard_set refuse everyone else). Clear = the bot may answer again;
// Block = never answer. Buttons only; a short flash after each tap.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { ago, phoneShow } from "@/lib/auto-live";
import { guardNumber, guardUi as u, reasonText, sortGuard, STATUS_UI, type GuardRow, type GuardStatus } from "@/lib/wa-guard";

export function WaGuardPanel() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const list = useQuery({
    queryKey: ["wa-guard"],
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("wa_admin_guard");
      if (error) throw error;
      return sortGuard((data ?? []) as unknown as GuardRow[]);
    },
  });
  const set = useMutation({
    mutationFn: async (v: { number: string; status: GuardStatus; note?: string }) => {
      const { error } = await supabase.rpc("wa_admin_guard_set", { p_number: v.number, p_status: v.status, p_note: v.note ?? "" });
      if (error) throw error;
    },
    onSuccess: () => { setFlash(t(u.done)); setPhone(""); setNote(""); void qc.invalidateQueries({ queryKey: ["wa-guard"] }); },
    onError: () => setFlash(t(u.failed)),
  });
  const now = Date.now();
  const rows = list.data ?? [];

  return (
    <section className="space-y-2 rounded-2xl border p-3">
      <h2 className="text-xl font-bold text-primary">🛡️ {t(u.title)}</h2>
      {flash && <div className="rounded-xl bg-muted p-2 text-sm font-bold" onClick={() => setFlash(null)}>{flash}</div>}
      <form className="flex flex-wrap gap-2" onSubmit={(e) => {
        e.preventDefault();
        const n = guardNumber(phone);
        if (!n) { setFlash(t(u.badPhone)); return; }
        set.mutate({ number: n, status: "blocked", note });
      }}>
        <Input className="w-40" placeholder={t(u.phone)} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Input className="w-40" placeholder={t(u.note)} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        <Button type="submit" variant="outline" disabled={set.isPending}>⛔ {t(u.add)}</Button>
      </form>
      {list.isLoading ? null : list.error ? <div className="text-red-800">{t(u.failed)}</div> : !rows.length ? <div>{t(u.none)}</div> : rows.map((r) => {
        const s = STATUS_UI[r.status];
        return (
          <div key={r.number} className="space-y-1 border-t pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>{phoneShow(r.number)}</b>
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${s.tone}`}>{lang === "te" ? s.te : s.en}</span>
            </div>
            <div className="text-sm">
              {reasonText(r.reasons, lang === "te" ? "te" : "en")}
              {r.hits > 0 && <> · {r.hits} {t(u.times)}</>} · {ago(r.last_at, now)}
              {r.note && <> · 📝 {r.note}</>}
            </div>
            <div className="flex gap-2">
              {r.status !== "cleared" && <Button size="sm" disabled={set.isPending} onClick={() => set.mutate({ number: r.number, status: "cleared" })}>✅ {t(u.clear)}</Button>}
              {r.status !== "blocked" && <Button size="sm" variant="outline" disabled={set.isPending} onClick={() => set.mutate({ number: r.number, status: "blocked" })}>⛔ {t(u.block)}</Button>}
            </div>
          </div>
        );
      })}
    </section>
  );
}
