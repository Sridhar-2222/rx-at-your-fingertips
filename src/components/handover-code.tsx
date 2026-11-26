// Rapido-style handover code screens. Customer sees the code big; provider types it. See src/lib/handover.ts.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { cleanCode, handoverUi as h, parseCheck, parseShowCode, type CheckResult, type HandoverKind } from "@/lib/handover";

/** Customer: show the 4-digit code to tell the delivery person, or "Received" once confirmed. */
export function HandoverShow({ kind, refId }: { kind: HandoverKind; refId: string }) {
  const { t } = useLang();
  const q = useQuery({
    queryKey: ["handover-show", kind, refId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_handover_code", { p_kind: kind, p_ref: refId });
      if (error) throw error;
      return parseShowCode(data);
    },
    refetchInterval: 30_000,
  });
  const s = q.data;
  if (!s?.ready) return null;
  if ("confirmedAt" in s) return <div className="text-base font-bold text-green-800">{t(h.received)}</div>;
  return (
    <div className="rounded-xl bg-primary/10 p-3 text-center">
      <div className="text-sm font-semibold">🔐 {t(h.yourCode)}</div>
      <div className="font-mono text-4xl font-bold tracking-[0.4em] text-primary" aria-label={s.code.split("").join(" ")}>{s.code}</div>
      <div className="text-sm">{t(h.tellIt)}</div>
    </div>
  );
}

/** Provider: type the code the customer says. `done` = already confirmed (from handover_done). */
export function HandoverCheck({ kind, refId, done, onConfirmed }: { kind: HandoverKind; refId: string; done: boolean; onConfirmed?: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [res, setRes] = useState<CheckResult | null>(null);
  const check = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("confirm_handover", { p_kind: kind, p_ref: refId, p_code: code });
      if (error) throw error;
      return parseCheck(data);
    },
    onSuccess: (r) => {
      setRes(r);
      if (r.ok) { setCode(""); onConfirmed?.(); void qc.invalidateQueries({ queryKey: ["handover-done", kind] }); }
    },
    onError: () => setRes({ ok: false, reason: "failed" }),
  });
  if (done || res?.ok) return <div className="text-base font-bold text-green-800">{t(h.delivered)}</div>;
  const msg = res && !res.ok
    ? res.reason === "wrong" ? `${t(h.wrong)} ${res.left ?? ""}`
      : res.reason === "locked" ? t(h.locked)
      : res.reason === "not_ready" ? t(h.notReady)
      : res.reason === "no_code_yet" ? t(h.noCode) : t(h.failed)
    : null;
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) check.mutate(); }}>
      <label className="block text-sm font-semibold" htmlFor={`ho-${refId}`}>{t(h.askCode)}</label>
      <div className="flex gap-2">
        <input id={`ho-${refId}`} inputMode="numeric" autoComplete="off" maxLength={4} value={code}
          onChange={(e) => setCode(cleanCode(e.target.value))}
          className="w-32 rounded-xl border-2 px-3 py-2 text-center font-mono text-2xl tracking-[0.3em]" />
        <button type="submit" disabled={code.length !== 4 || check.isPending}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-60">
          {check.isPending && <Loader2 className="size-5 animate-spin" />}{t(h.check)}
        </button>
      </div>
      {msg && <div role="status" className="text-sm font-semibold text-red-800">{msg}</div>}
    </form>
  );
}

/** Which of these refs are confirmed (never returns codes). */
export function useHandoverDone(kind: HandoverKind, refs: string[]) {
  return useQuery({
    queryKey: ["handover-done", kind, refs],
    enabled: refs.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("handover_done", { p_kind: kind, p_refs: refs });
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.ref_id));
    },
    refetchInterval: 30_000,
  });
}
