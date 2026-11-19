// Patient: my family helpers (owner, 19 Nov 2026, step 7b). Invite → share on own WhatsApp → they accept.
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { cgUi as u, errText, inviteText, joinLink, type Link } from "@/lib/caregivers";

export const Route = createFileRoute("/_authenticated/caregivers")({
  head: () => ({ meta: [{ title: "Family helpers" }, { name: "robots", content: "noindex" }] }),
  component: CaregiversPage,
});

const db = () => supabase as unknown as SupabaseClient;
const chip = (on: boolean) => `flex min-h-12 w-full items-center gap-3 rounded-lg border-2 px-3 text-left font-semibold ${on ? "border-primary bg-primary/10" : "border-primary/30"}`;

function Toggles({ v, set }: { v: { d: boolean; a: boolean; r: boolean }; set: (x: { d: boolean; a: boolean; r: boolean }) => void }) {
  const { t } = useLang();
  return (
    <div className="space-y-2">
      {([["d", u.doses], ["a", u.appointments], ["r", u.readings]] as const).map(([k, label]) => (
        <button key={k} type="button" aria-pressed={v[k]} onClick={() => set({ ...v, [k]: !v[k] })} className={chip(v[k])}>
          <span aria-hidden className="text-xl">{v[k] ? "☑️" : "⬜"}</span>{t(label)}
        </button>
      ))}
    </div>
  );
}

function CaregiversPage() {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["caregivers", uid], enabled: !!uid,
    queryFn: async () => { const { data, error } = await db().from("patient_caregivers").select("*").eq("patient_id", uid).order("created_at", { ascending: false }); if (error) throw error; return (data ?? []) as Link[]; },
  });
  const name = useQuery({ queryKey: ["patient-profile-name", uid], enabled: !!uid, queryFn: async () => { const { data } = await db().from("patient_profile").select("preferred_name").eq("user_id", uid).maybeSingle(); return (data?.preferred_name as string | undefined) ?? ""; } });
  const [label, setLabel] = useState("");
  const [perm, setPerm] = useState({ d: true, a: true, r: false });
  const [made, setMade] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ id: string; d: boolean; a: boolean; r: boolean } | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["caregivers", uid] });

  const create = useMutation({
    mutationFn: async () => { const { data, error } = await db().rpc("create_caregiver_invite", { p_label: label.trim(), p_doses: perm.d, p_appointments: perm.a, p_readings: perm.r }); if (error) throw error; return data as string; },
    onSuccess: (code) => { setMade(code); setLabel(""); setMsg(null); refresh(); },
    onError: (e) => setMsg(t(u[errText(e)] as { en: string; te: string })),
  });
  const stop = useMutation({ mutationFn: async (id: string) => { const { error } = await db().rpc("end_caregiver", { p_id: id }); if (error) throw error; }, onSuccess: () => { setAsk(null); refresh(); } });
  const savePerm = useMutation({
    mutationFn: async (x: { id: string; d: boolean; a: boolean; r: boolean }) => { const { error } = await db().rpc("set_caregiver_permissions", { p_id: x.id, p_doses: x.d, p_appointments: x.a, p_readings: x.r }); if (error) throw error; },
    onSuccess: () => { setEdit(null); refresh(); }, onError: (e) => setMsg(t(u[errText(e)] as { en: string; te: string })),
  });
  const share = (code: string) => {
    const text = inviteText(name.data ?? "", joinLink(window.location.origin, code), l);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const shared = (x: Link) => [x.see_doses && t(u.doses), x.see_appointments && t(u.appointments), x.see_readings && t(u.readings)].filter(Boolean).join(" · ");

  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
          <h2 className="text-xl font-bold">{t(u.invite)}</h2>
          <label className="block font-semibold">{t(u.who)}<input value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} className="mt-1 min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" /></label>
          <p className="font-semibold">{t(u.what)}</p>
          <Toggles v={perm} set={setPerm} />
          <button type="button" disabled={!label.trim() || create.isPending} onClick={() => create.mutate()} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(u.create)}</button>
          {made && (
            <div className="space-y-2 rounded-lg bg-secondary p-3">
              <p className="font-semibold">{t(u.code)}: <span className="font-mono text-2xl tracking-widest">{made}</span></p>
              <button type="button" onClick={() => share(made)} className="min-h-12 w-full rounded-lg bg-[#25D366] font-bold text-white">{t(u.share)}</button>
            </div>
          )}
          {msg && <p role="alert" className="font-semibold text-destructive">{msg}</p>}
        </section>

        <section className="space-y-2">
          {!uid || q.isLoading ? <Loading /> : q.error ? <LoadFailed onRetry={() => void q.refetch()} /> : !q.data!.filter((x) => x.status !== "ended").length ? <p className="text-muted-foreground">{t(u.none)}</p> : (
            <ul className="space-y-2">
              {q.data!.filter((x) => x.status !== "ended").map((x) => (
                <li key={x.id} className="space-y-2 rounded-xl border-2 bg-card p-3">
                  <p className="text-lg font-semibold">{x.label}</p>
                  <p className="text-sm">{x.status === "invited" ? `${t(u.pending)} · ${x.code}` : `${t(u.active)}: ${shared(x)}`}</p>
                  {x.status === "active" && <p className="text-xs text-muted-foreground">{t(u.lastSeen)}: {x.last_viewed_at ? new Date(x.last_viewed_at).toLocaleString(l === "te" ? "te-IN" : "en-IN") : t(u.never)}</p>}
                  {x.status === "invited" && x.code && <button type="button" onClick={() => share(x.code!)} className="min-h-11 w-full rounded-lg border-2 border-[#25D366] font-bold">{t(u.share)}</button>}
                  {edit?.id === x.id ? (
                    <div className="space-y-2">
                      <Toggles v={edit} set={(v) => setEdit({ ...edit, ...v })} />
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => savePerm.mutate(edit)} className="min-h-11 rounded-lg bg-primary font-bold text-primary-foreground">{t(u.save)}</button>
                        <button type="button" onClick={() => setEdit(null)} className="min-h-11 rounded-lg border font-bold">{t(u.cancel)}</button>
                      </div>
                    </div>
                  ) : ask === x.id ? (
                    <div className="space-y-2 rounded-lg bg-secondary p-2">
                      <p className="font-semibold">{t(u.stopAsk)}</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => stop.mutate(x.id)} className="min-h-11 rounded-lg bg-destructive font-bold text-white">{t(u.stop)}</button>
                        <button type="button" onClick={() => setAsk(null)} className="min-h-11 rounded-lg border font-bold">{t(u.cancel)}</button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => setEdit({ id: x.id, d: x.see_doses, a: x.see_appointments, r: x.see_readings })} className="min-h-11 rounded-lg border-2 border-primary font-bold text-primary">{t(u.what)}</button>
                      <button type="button" onClick={() => setAsk(x.id)} className="min-h-11 rounded-lg border-2 border-destructive font-bold text-destructive">{t(u.stop)}</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="text-sm text-muted-foreground">{t(u.rule)}</p>
      </main>
    </SiteShell>
  );
}
