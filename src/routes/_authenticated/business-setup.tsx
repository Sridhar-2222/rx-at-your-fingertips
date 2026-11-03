import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import {
  assignmentMap,
  cleanDepartmentName,
  isManagerRole,
  isNotLive,
  isValidDepartmentName,
  isValidDomain,
  normalizeDomain,
  parseBusinessId,
  tenantErrorKey,
  type TenantError,
} from "@/lib/tenant-admin";
import { domainStatusText, tenantErrorText, tenantUi } from "@/lib/tenant-admin-content";

export const Route = createFileRoute("/_authenticated/business-setup")({
  validateSearch: (s: Record<string, unknown>): { b?: string | undefined } => ({
    b: parseBusinessId(s["b"]),
  }),
  head: () => ({
    meta: [
      { title: "Business setup — Rx Fingertip" },
      {
        name: "description",
        content: "Departments and your own web address, for business owners and admins.",
      },
      { property: "og:title", content: "Business setup — Rx Fingertip" },
      { property: "og:description", content: "Departments and web address for your business." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BusinessSetup,
});

type RpcResult = PromiseLike<{ error: { message: string; code?: string } | null }>;

/** Shared save handler: one error line per section, "not switched on" when the database update is missing. */
function useSave(invalidate: readonly unknown[][]) {
  const qc = useQueryClient();
  const [err, setErr] = useState<TenantError | null>(null);
  const run = useMutation({
    mutationFn: async (fn: () => RpcResult) => {
      const { error } = await fn();
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(null);
      for (const key of invalidate) qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: { message?: string; code?: string }) => setErr(tenantErrorKey(e)),
  });
  return { run, err, setErr };
}

function ErrorLine({ err }: { err: TenantError | null }) {
  const { t } = useLang();
  if (!err) return null;
  return (
    <p role="alert" className="text-sm font-semibold text-destructive">
      {t(tenantErrorText[err])}
    </p>
  );
}

function NotLiveNote() {
  const { t } = useLang();
  return (
    <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3">
      {t(tenantUi.notLive)}
    </p>
  );
}

function BusinessSetup() {
  const { t } = useLang();
  const navigate = useNavigate();
  const { b } = Route.useSearch();
  const { session } = useSession();
  const user = session?.user.id;
  const mine = useQuery({
    queryKey: ["setup-shops", user],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_members")
        .select("business_id, role, businesses(legal_name, kind)")
        .eq("user_id", user ?? "");
      if (error) throw error;
      return (data ?? []).filter((m) => isManagerRole(m.role));
    },
  });
  const shops = mine.data ?? [];
  const current = shops.find((m) => m.business_id === b) ?? (b ? undefined : shops[0]);

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(tenantUi.pageTitle)}</h1>
        <p>{t(tenantUi.pageIntro)}</p>
        {!user || mine.isPending ? (
          <Loading />
        ) : mine.error ? (
          <LoadFailed onRetry={() => mine.refetch()} />
        ) : !current ? (
          <NotMember message={tenantUi.notManager} />
        ) : (
          <>
            {shops.length > 1 && (
              <select
                aria-label={t(tenantUi.pageTitle)}
                value={current.business_id}
                onChange={(e) =>
                  navigate({ to: "/business-setup", search: { b: e.target.value }, replace: true })
                }
                className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3"
              >
                {shops.map((m) => (
                  <option key={m.business_id} value={m.business_id}>
                    {m.businesses?.legal_name}
                  </option>
                ))}
              </select>
            )}
            <h2 className="text-2xl font-bold">{current.businesses?.legal_name}</h2>
            <Departments key={`d:${current.business_id}`} businessId={current.business_id} />
            <Domains key={`w:${current.business_id}`} businessId={current.business_id} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Departments({ businessId }: { businessId: string }) {
  const { t } = useLang();
  const depts = useQuery({
    queryKey: ["departments", businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("departments")
        .select("id, name, is_active")
        .eq("business_id", businessId)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
    retry: (n, e) => !isNotLive(e as { code?: string; message?: string }) && n < 2,
  });
  const links = useQuery({
    queryKey: ["member-departments", businessId],
    enabled: depts.isSuccess,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("member_departments")
        .select("user_id, department_id")
        .eq("business_id", businessId);
      if (error) throw error;
      return assignmentMap(data ?? []);
    },
  });
  const staff = useQuery({
    queryKey: ["staff", businessId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_business_staff", { p_business: businessId });
      if (error) throw error;
      return data ?? [];
    },
  });
  const { run, err, setErr } = useSave([
    ["departments", businessId],
    ["member-departments", businessId],
  ]);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);

  function add(e: FormEvent) {
    e.preventDefault();
    if (!isValidDepartmentName(name)) return setErr("bad_name");
    run.mutate(
      () =>
        supabase.rpc("save_department", {
          p_business: businessId,
          p_id: null,
          p_name: cleanDepartmentName(name),
          p_active: true,
        }),
      {
        onSuccess: () => setName(""),
      },
    );
  }
  function rename(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!isValidDepartmentName(editing.name)) return setErr("bad_name");
    const active = depts.data?.find((d) => d.id === editing.id)?.is_active ?? true;
    run.mutate(
      () =>
        supabase.rpc("save_department", {
          p_business: businessId,
          p_id: editing.id,
          p_name: cleanDepartmentName(editing.name),
          p_active: active,
        }),
      {
        onSuccess: () => setEditing(null),
      },
    );
  }

  const notLive = depts.error && isNotLive(depts.error as { code?: string; message?: string });
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h3 className="text-xl font-bold">{t(tenantUi.deptTitle)}</h3>
      <p className="text-sm">{t(tenantUi.deptIntro)}</p>
      {depts.isPending ? (
        <Loading />
      ) : notLive ? (
        <NotLiveNote />
      ) : depts.error ? (
        <LoadFailed onRetry={() => depts.refetch()} />
      ) : (
        <>
          {depts.data.length === 0 && (
            <p className="text-muted-foreground">{t(tenantUi.deptNone)}</p>
          )}
          <ul className="space-y-3">
            {depts.data.map((d) => (
              <li
                key={d.id}
                className={`space-y-2 rounded-lg border p-3 ${d.is_active ? "" : "opacity-70"}`}
              >
                {editing?.id === d.id ? (
                  <form onSubmit={rename} className="flex flex-wrap gap-2">
                    <input
                      aria-label={t(tenantUi.deptName)}
                      value={editing.name}
                      maxLength={60}
                      onChange={(e) => setEditing({ id: d.id, name: e.target.value })}
                      className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-input bg-background px-3"
                    />
                    <button
                      disabled={run.isPending}
                      className="min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground"
                    >
                      {t(tenantUi.deptSave)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="min-h-12 rounded-lg border-2 px-4 font-semibold"
                    >
                      {t(tenantUi.deptCancel)}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-lg font-semibold">
                      {d.name}
                      {!d.is_active && (
                        <span className="ml-2 rounded bg-muted px-2 py-0.5 text-sm font-normal">
                          {t(tenantUi.deptIsOff)}
                        </span>
                      )}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setEditing({ id: d.id, name: d.name })}
                        className="min-h-11 rounded-lg border-2 border-primary px-3 text-sm font-semibold text-primary"
                      >
                        {t(tenantUi.deptRename)}
                      </button>
                      <button
                        disabled={run.isPending}
                        onClick={() =>
                          run.mutate(() =>
                            supabase.rpc("save_department", {
                              p_business: businessId,
                              p_id: d.id,
                              p_name: d.name,
                              p_active: !d.is_active,
                            }),
                          )
                        }
                        className="min-h-11 rounded-lg border-2 px-3 text-sm font-semibold"
                      >
                        {t(d.is_active ? tenantUi.deptOff : tenantUi.deptOn)}
                      </button>
                    </div>
                  </div>
                )}
                {d.is_active && (
                  <fieldset className="space-y-1">
                    <legend className="text-sm font-semibold">{t(tenantUi.deptPeople)}</legend>
                    {(staff.data ?? []).length === 0 && (
                      <p className="text-sm text-muted-foreground">{t(tenantUi.deptNoPeople)}</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {(staff.data ?? []).map((s) => {
                        const on = links.data?.get(s.user_id)?.has(d.id) ?? false;
                        return (
                          <label
                            key={s.user_id}
                            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 px-3 ${on ? "border-primary bg-primary/10" : "border-input"}`}
                          >
                            <input
                              type="checkbox"
                              className="h-5 w-5"
                              checked={on}
                              disabled={run.isPending || !links.isSuccess}
                              onChange={() =>
                                run.mutate(() =>
                                  supabase.rpc("set_member_department", {
                                    p_business: businessId,
                                    p_user: s.user_id,
                                    p_department: d.id,
                                    p_assigned: !on,
                                  }),
                                )
                              }
                            />
                            <span className="break-all">{s.full_name || s.email}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                )}
              </li>
            ))}
          </ul>
          <form onSubmit={add} className="space-y-2 rounded-lg bg-secondary p-3">
            <label className="block font-semibold" htmlFor="new-dept">
              {t(tenantUi.deptAdd)}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="new-dept"
                placeholder={t(tenantUi.deptName)}
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-input bg-background px-3"
              />
              <button
                disabled={run.isPending}
                className="min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground"
              >
                {t(tenantUi.deptAdd)}
              </button>
            </div>
          </form>
        </>
      )}
      <ErrorLine err={err} />
    </section>
  );
}

function Domains({ businessId }: { businessId: string }) {
  const { t } = useLang();
  const domains = useQuery({
    queryKey: ["business-domains", businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_domains")
        .select("id, domain_name, verification_status")
        .eq("business_id", businessId)
        .order("created_at");
      if (error) throw error;
      return data ?? [];
    },
    retry: (n, e) => !isNotLive(e as { code?: string; message?: string }) && n < 2,
  });
  const { run, err, setErr } = useSave([["business-domains", businessId]]);
  const [domain, setDomain] = useState("");

  function add(e: FormEvent) {
    e.preventDefault();
    if (!isValidDomain(domain)) return setErr("bad_domain");
    run.mutate(
      () =>
        supabase.rpc("request_business_domain", {
          p_business: businessId,
          p_domain: normalizeDomain(domain),
        }),
      {
        onSuccess: () => setDomain(""),
      },
    );
  }

  const notLive = domains.error && isNotLive(domains.error as { code?: string; message?: string });
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h3 className="text-xl font-bold">{t(tenantUi.domainTitle)}</h3>
      <p className="text-sm">{t(tenantUi.domainIntro)}</p>
      {domains.isPending ? (
        <Loading />
      ) : notLive ? (
        <NotLiveNote />
      ) : domains.error ? (
        <LoadFailed onRetry={() => domains.refetch()} />
      ) : (
        <>
          {domains.data.length === 0 && (
            <p className="text-muted-foreground">{t(tenantUi.domainNone)}</p>
          )}
          <ul className="space-y-2">
            {domains.data.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <p className="break-all font-mono font-semibold">{d.domain_name}</p>
                  <p
                    className={`text-sm font-semibold ${d.verification_status === "verified" ? "text-primary" : d.verification_status === "failed" ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {t(domainStatusText(d.verification_status))}
                  </p>
                </div>
                <button
                  disabled={run.isPending}
                  onClick={() => {
                    if (window.confirm(t(tenantUi.confirmDomainRemove)))
                      run.mutate(() =>
                        supabase.rpc("remove_business_domain", {
                          p_business: businessId,
                          p_domain_id: d.id,
                        }),
                      );
                  }}
                  className="min-h-11 rounded-lg border-2 border-destructive px-3 text-sm font-semibold text-destructive"
                >
                  {t(tenantUi.domainRemove)}
                </button>
              </li>
            ))}
          </ul>
          {domains.data.some((d) => d.verification_status !== "verified") && (
            <p className="text-sm">{t(tenantUi.domainNext)}</p>
          )}
          <form onSubmit={add} className="space-y-2 rounded-lg bg-secondary p-3">
            <label className="block font-semibold" htmlFor="new-domain">
              {t(tenantUi.domainLabel)}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="new-domain"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="shop.example.com"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-input bg-background px-3 font-mono"
              />
              <button
                disabled={run.isPending}
                className="min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground"
              >
                {t(tenantUi.domainAdd)}
              </button>
            </div>
          </form>
        </>
      )}
      <ErrorLine err={err} />
    </section>
  );
}
