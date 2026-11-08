import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  DEPT_KINDS,
  deptKindName,
  missingDefaults,
  ui as u,
  type DeptKind,
} from "@/lib/hospital-desk";
import { hdb, input, outline, primary, type Dept, type Hospital } from "./shared";

type Staff = { user_id: string; email: string | null; full_name: string | null; role: string };
type Placement = { department_id: string; user_id: string };

/** Departments and who works in each. Owner/admin add and place; everyone sees where they are placed. */
export function DepartmentsPanel({ h, depts, me }: { h: Hospital; depts: Dept[]; me: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<DeptKind>("other");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState(false);
  const staff = useQuery({
    queryKey: ["hd-staff", h.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_business_staff", { p_business: h.id });
      if (error) throw error;
      return (data ?? []) as Staff[];
    },
  });
  const placed = useQuery({
    queryKey: ["hd-placed", h.id],
    queryFn: async () => {
      const { data, error } = await hdb()
        .from("department_staff")
        .select("department_id, user_id")
        .eq("business_id", h.id);
      if (error) throw error;
      return (data ?? []) as Placement[];
    },
  });
  const run = useMutation({
    mutationFn: async (fn: () => PromiseLike<{ error: unknown }>) => {
      const { error } = await fn();
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(false);
      void qc.invalidateQueries({ queryKey: ["hd-depts", h.id] });
      void qc.invalidateQueries({ queryKey: ["hd-placed", h.id] });
    },
    onError: () => setErr(true),
  });
  const missing = missingDefaults(h.kind, depts);
  const who = (id: string) => {
    const s = staff.data?.find((x) => x.user_id === id);
    return s?.full_name || s?.email || "—";
  };
  const mine = depts.filter((d) =>
    placed.data?.some((p) => p.department_id === d.id && p.user_id === me),
  );

  function addDept(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    run.mutate(() =>
      hdb()
        .from("hospital_departments")
        .insert({ business_id: h.id, kind, name: name.trim(), phone: phone.trim() || null }),
    );
    setName("");
    setPhone("");
  }

  if (staff.isLoading || placed.isLoading) return <Loading />;
  if (staff.error || placed.error)
    return (
      <LoadFailed
        onRetry={() => {
          void staff.refetch();
          void placed.refetch();
        }}
      />
    );
  return (
    <div className="space-y-4">
      <section className="rounded-xl bg-secondary p-3">
        <h3 className="font-bold">{t(u.myDepts)}</h3>
        <p>
          {mine.length
            ? mine.map((d) => d.name).join(", ")
            : t(h.manager ? u.onlyManagers : u.noDept)}
        </p>
      </section>
      {h.manager && missing.length > 0 && (
        <button
          type="button"
          disabled={run.isPending}
          onClick={() =>
            run.mutate(() =>
              hdb()
                .from("hospital_departments")
                .insert(missing.map((d) => ({ business_id: h.id, kind: d.kind, name: d.name }))),
            )
          }
          className={`${primary} w-full min-h-14 text-lg`}
        >
          {t(u.addDefaults)} ({missing.map((d) => d.name).join(", ")})
        </button>
      )}
      {depts.map((d) => {
        const here = placed.data?.filter((p) => p.department_id === d.id) ?? [];
        const free = (staff.data ?? []).filter((s) => !here.some((p) => p.user_id === s.user_id));
        return (
          <section key={d.id} className="space-y-2 rounded-xl border-2 p-3">
            <h3 className="text-lg font-bold text-primary">
              {d.name}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                · {t(deptKindName[d.kind])}
              </span>
            </h3>
            {d.phone && (
              <a href={`tel:${d.phone}`} className="text-sm underline">
                {d.phone}
              </a>
            )}
            <p className="text-sm font-semibold">{t(u.staffIn)}:</p>
            <ul className="space-y-1">
              {here.length === 0 && <li className="text-sm text-muted-foreground">—</li>}
              {here.map((p) => (
                <li key={p.user_id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 break-all">{who(p.user_id)}</span>
                  {h.manager && (
                    <button
                      type="button"
                      onClick={() =>
                        run.mutate(() =>
                          hdb()
                            .from("department_staff")
                            .delete()
                            .eq("department_id", d.id)
                            .eq("user_id", p.user_id),
                        )
                      }
                      className="min-h-11 text-sm font-semibold text-destructive underline"
                    >
                      {t(u.remove)}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {h.manager && free.length > 0 && (
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{t(u.placeStaff)}</span>
                <select
                  className={input}
                  value=""
                  onChange={(e) =>
                    e.target.value &&
                    run.mutate(() =>
                      hdb().from("department_staff").insert({
                        department_id: d.id,
                        user_id: e.target.value,
                        business_id: h.id,
                      }),
                    )
                  }
                >
                  <option value="">—</option>
                  {free.map((s) => (
                    <option key={s.user_id} value={s.user_id}>
                      {s.full_name || s.email}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </section>
        );
      })}
      {h.manager && (
        <form onSubmit={addDept} className="space-y-2 rounded-xl bg-secondary p-3">
          <h3 className="font-bold">{t(u.addDept)}</h3>
          <input
            className={input}
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            aria-label={t(u.deptName)}
            placeholder={t(u.deptName)}
          />
          <select
            className={input}
            value={kind}
            onChange={(e) => setKind(e.target.value as DeptKind)}
            aria-label={t(u.deptKind)}
          >
            {DEPT_KINDS.map((k) => (
              <option key={k} value={k}>
                {t(deptKindName[k])}
              </option>
            ))}
          </select>
          <input
            className={input}
            value={phone}
            inputMode="tel"
            onChange={(e) => setPhone(e.target.value)}
            aria-label={t(u.phone)}
            placeholder={t(u.phone)}
          />
          <button
            type="submit"
            disabled={run.isPending || !name.trim()}
            className={`${outline} w-full`}
          >
            {t(u.add)}
          </button>
        </form>
      )}
      {err && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 font-semibold text-destructive">
          {t(u.failed)}
        </p>
      )}
    </div>
  );
}
