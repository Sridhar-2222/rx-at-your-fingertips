import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { ChevronDown } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { Loading, LoadFailed } from "@/components/net-status";
import { RoleTasks } from "@/components/role-tasks";
import { homeTitle, homeUi } from "@/lib/role-home";
import { chemistHomeUi } from "@/lib/chemist-home-sections";
import { legalUi } from "@/lib/legal-content";
import { accountTypeLabel, authUi, errorKey, errorText, roleLabel, roleText, welcomeUi, type AccountType, type ErrorKey } from "@/lib/auth-content";
import { needsWelcome as askWelcome, welcomeSkipped } from "@/lib/pilot-session";
import { usesPatientHome } from "@/lib/patient-home";
import { OwnerModuleSwitch } from "@/components/owner-module-switch";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { moduleKind } from "@/lib/owner-module";
import { SpecialDrugReminder } from "@/components/special-drug-reminder";
import { canChangeStatus, isManagerRole, isNotLive } from "@/lib/tenant-admin";
import { tenantUi } from "@/lib/tenant-admin-content";

export const Route = createFileRoute("/_authenticated/pharmacy")({
  head: () => ({
    meta: [
      { title: "My pharmacy — Rx Fingertip" },
      { name: "description", content: "Your pharmacy and staff on Rx Fingertip." },
      { property: "og:title", content: "My pharmacy — Rx Fingertip" },
      { property: "og:description", content: "Pharmacy staff and roles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PharmacyPage,
});

async function loadMine() {
  const { data: u } = await supabase.auth.getUser();
  const user = u.user;
  if (!user) throw new Error("signin");
  const [{ data: profile }, { data: members, error }] = await Promise.all([
    supabase.from("profiles").select("email, full_name, phone, account_type").eq("user_id", user.id).maybeSingle(),
    supabase.from("business_members").select("business_id, role, businesses(legal_name, kind)").eq("user_id", user.id),
  ]);
  if (error) throw error;
  return { user, profile, members: members ?? [] };
}

function PharmacyPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ["mine"], queryFn: loadMine });
  const owner = usePlatformOwner();
  const skipped = welcomeSkipped(q.data?.user.id);
  const patientHome = !!q.data && usesPatientHome(q.data.profile?.account_type, q.data.members.length, skipped);
  const needsWelcome = !!q.data && askWelcome({ accountType: q.data.profile?.account_type, memberships: q.data.members.length, skipped });
  useEffect(() => { if (needsWelcome) navigate({ to: "/welcome", replace: true }); }, [needsWelcome, navigate]);
  useEffect(() => { if (patientHome) navigate({ to: "/my-health", replace: true }); }, [patientHome, navigate]);
  if (q.isLoading || needsWelcome || patientHome || owner.checking) return <SiteShell><Loading className="p-8" /></SiteShell>;
  if (q.error || !q.data) return <SiteShell><LoadFailed className="p-8" onRetry={() => q.refetch()} /></SiteShell>;
  const { user, profile, members } = q.data;
  const acct = profile?.account_type as AccountType | null | undefined;
  const shownMembers = owner.isOwner && moduleKind(acct) ? members.filter((m) => m.businesses?.kind === moduleKind(acct)) : members;

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(homeTitle(acct, shownMembers[0]?.businesses?.kind))}</h1>
        {acct && <p>{t(welcomeUi.accountType)}: <strong>{t(accountTypeLabel[acct])}</strong></p>}
        {shownMembers.length === 0 ? (
          acct === "patient" || (!acct && skipped) ? (
            <section className="space-y-3 rounded-xl border bg-card p-4"><RoleTasks kind="patient" /></section>
          ) : (
          <section role="status" className="space-y-3 rounded-xl border-2 border-accent bg-accent/15 p-4">
            <h2 className="text-xl font-bold">{t(welcomeUi.noWorkspace)}</h2>
            <p>{t(authUi.waitingBody)}</p>
            <p className="break-all rounded bg-background p-2 font-mono font-semibold">{user.email}</p>
            <Link to="/welcome" className="inline-flex min-h-12 items-center rounded-xl bg-primary px-4 font-bold text-primary-foreground">{t(welcomeUi.openOwn)}</Link>
          </section>
          )
        ) : (
          shownMembers.map((m) => (
            <section key={m.business_id} className="space-y-4 rounded-xl border bg-card p-4">
              <div>
                <h2 className="text-2xl font-bold text-primary">{m.businesses?.legal_name}</h2>
                <p>{t(authUi.yourRole)}: <strong>{t(roleText(m.role))}</strong></p>
              </div>
              {m.businesses?.kind === "chemist" && <SpecialDrugReminder key={`${user.id}:${m.business_id}`} userId={user.id} businessId={m.business_id} />}
              <RoleTasks kind={m.businesses?.kind} />
              <details className="group rounded-lg border p-3">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-lg font-bold [&::-webkit-details-marker]:hidden">
                  {t(chemistHomeUi.team)}
                  <ChevronDown aria-hidden className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="pt-2">
                  <StaffList businessId={m.business_id} myRole={m.role} myId={user.id} />
                </div>
              </details>
            </section>
          ))
        )}
        <details className="group rounded-lg border p-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-lg font-bold [&::-webkit-details-marker]:hidden">
            {t(chemistHomeUi.account)}
            <ChevronDown aria-hidden className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="pt-2">
            <div className="pb-3"><OwnerModuleSwitch /></div>
            <ProfileCard userId={user.id} initialName={profile?.full_name ?? ""} initialPhone={profile?.phone ?? ""} email={profile?.email ?? user.email ?? ""} />
          </div>
        </details>
      </div>
    </SiteShell>
  );
}

function ProfileCard({ userId, initialName, initialPhone, email }: { userId: string; initialName: string; initialPhone: string; email: string }) {
  const { t } = useLang();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setFailed(false);
    try {
      const { error } = await supabase.from("profiles").update({ full_name: name, phone }).eq("user_id", userId);
      setSaved(!error); setFailed(!!error);
    } catch {
      setSaved(false); setFailed(true);
    } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-lg font-bold">{t(authUi.profile)}</h2>
      <p className="break-all text-sm text-muted-foreground">{email}</p>
      <input aria-label={t(authUi.fullName)} placeholder={t(authUi.fullName)} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" />
      <input aria-label={t(authUi.phone)} placeholder={t(authUi.phone)} type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setSaved(false); }} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" />
      <button disabled={busy} className="min-h-11 rounded-lg bg-primary px-5 font-bold text-primary-foreground disabled:opacity-60">{busy ? t(homeUi.saving) : saved ? t(authUi.saved) : t(authUi.saveProfile)}</button>
      {failed && <p role="alert" className="text-sm font-semibold text-destructive">{t(homeUi.saveFailed)}</p>}
      <p className="pt-2 text-sm">
        <Link to="/delete-account" className="inline-flex min-h-11 items-center font-semibold text-destructive underline">{t(legalUi.profileDelete)}</Link>
      </p>
    </form>
  );
}

function StaffList({ businessId, myRole, myId }: { businessId: string; myRole: string; myId: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const isManager = myRole === "owner" || myRole === "admin";
  const staff = useQuery({
    queryKey: ["staff", businessId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_business_staff", { p_business: businessId });
      if (error) throw error;
      return data;
    },
  });
  // Pause status comes from the tenant-foundation update; until it is live the column is missing and the
  // pause buttons stay hidden (statuses.data === null), so the existing staff list keeps working unchanged.
  const statuses = useQuery({
    queryKey: ["staff-status", businessId],
    enabled: isManager,
    queryFn: async () => {
      const { data, error } = await supabase.from("business_members").select("user_id, status").eq("business_id", businessId);
      if (error) {
        if (isNotLive(error)) return null;
        throw error;
      }
      return new Map((data ?? []).map((r) => [r.user_id, r.status]));
    },
  });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [err, setErr] = useState<ErrorKey | null>(null);
  const run = useMutation({
    mutationFn: async (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
      const { error } = await fn();
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { setErr(null); setEmail(""); qc.invalidateQueries({ queryKey: ["staff", businessId] }); qc.invalidateQueries({ queryKey: ["staff-status", businessId] }); },
    onError: (e: Error) => setErr(errorKey(e.message)),
  });

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold">{t(authUi.staffTitle)}</h3>
      {staff.isLoading && <Loading />}
      {staff.error && <LoadFailed message={homeUi.staffLoadFailed} onRetry={() => staff.refetch()} />}
      <ul className="space-y-2">
        {(staff.data ?? []).map((s) => {
          const paused = statuses.data?.get(s.user_id) === "suspended";
          return (
          <li key={s.user_id} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 ${paused ? "border-destructive/60 bg-destructive/5" : ""}`}>
            <div className="min-w-0">
              <p className="font-semibold">
                {s.full_name || s.email}
                {paused && <span className="ml-2 rounded bg-destructive px-2 py-0.5 text-sm font-bold text-destructive-foreground">{t(tenantUi.suspended)}</span>}
              </p>
              <p className="break-all text-sm text-muted-foreground">{s.email} · {t(roleText(s.role))}</p>
            </div>
            {isManager && s.role !== "owner" && s.user_id !== myId && (
              <div className="flex flex-wrap gap-2">
                {statuses.data && canChangeStatus(myRole, s.role, s.user_id === myId) && (
                  <button
                    disabled={run.isPending}
                    onClick={() => {
                      if (!paused && !window.confirm(t(tenantUi.confirmSuspend))) return;
                      run.mutate(() => supabase.rpc("set_business_member_status", { p_business: businessId, p_user: s.user_id, p_status: paused ? "active" : "suspended" }));
                    }}
                    className={`min-h-11 rounded-lg border-2 px-3 text-sm font-semibold ${paused ? "border-primary text-primary" : "border-destructive text-destructive"}`}
                  >
                    {t(paused ? tenantUi.restore : tenantUi.suspend)}
                  </button>
                )}
                {myRole === "owner" && (
                  <button onClick={() => run.mutate(() => supabase.rpc("set_business_member_role", { p_business: businessId, p_user: s.user_id, p_role: s.role === "admin" ? "staff" : "admin" }))} className="min-h-11 rounded-lg border-2 border-primary px-3 text-sm font-semibold text-primary">
                    {t(s.role === "admin" ? authUi.makeStaff : authUi.makeAdmin)}
                  </button>
                )}
                {(myRole === "owner" || s.role === "staff") && (
                  <button onClick={() => { if (window.confirm(t(authUi.confirmRemove))) run.mutate(() => supabase.rpc("remove_business_member", { p_business: businessId, p_user: s.user_id })); }} className="min-h-11 rounded-lg border-2 border-destructive px-3 text-sm font-semibold text-destructive">
                    {t(authUi.remove)}
                  </button>
                )}
              </div>
            )}
          </li>
          );
        })}
      </ul>
      {isManager && (
        <form onSubmit={(e) => { e.preventDefault(); run.mutate(() => supabase.rpc("add_business_member", { p_business: businessId, p_email: email, p_role: role })); }} className="space-y-2 rounded-lg bg-secondary p-3">
          <p className="font-semibold">{t(authUi.addStaff)}</p>
          <input type="email" required aria-label={t(authUi.email)} placeholder={t(authUi.email)} value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" />
          <div className="flex gap-2">
            {myRole === "owner" && (
              <select aria-label={t(authUi.yourRole)} value={role} onChange={(e) => setRole(e.target.value as "staff" | "admin")} className="min-h-12 flex-1 rounded-lg border-2 border-input bg-background px-2">
                <option value="staff">{t(roleLabel.staff)}</option>
                <option value="admin">{t(roleLabel.admin)}</option>
              </select>
            )}
            <button disabled={run.isPending} className="min-h-12 flex-1 rounded-lg bg-primary px-4 font-bold text-primary-foreground">{t(authUi.add)}</button>
          </div>
        </form>
      )}
      {err && <p role="alert" className="text-sm font-semibold text-destructive">{t(errorText[err])}</p>}
      {isManagerRole(myRole) && (
        <Link to="/business-setup" search={{ b: businessId }} className="inline-flex min-h-12 items-center rounded-xl border-2 border-primary px-4 font-bold text-primary">
          {t(tenantUi.openSetup)}
        </Link>
      )}
    </div>
  );
}
