import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { useVertical } from "@/lib/use-vertical";
import { verticalKind } from "@/lib/verticals";
import { isTab, TABS, ui as u, type Tab } from "@/lib/hospital-desk";
import { DepartmentsPanel } from "@/components/hospital/departments-panel";
import { OpDesk } from "@/components/hospital/op-desk";
import { Worklist } from "@/components/hospital/worklist";
import { FollowUps, IpDesk } from "@/components/hospital/ip-desk";
import { hdb, type Dept, type Hospital } from "@/components/hospital/shared";

export const Route = createFileRoute("/_authenticated/hospital-desk")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab | undefined } =>
    isTab(s["tab"]) ? { tab: s["tab"] } : {},
  head: () => ({ meta: [{ title: "Hospital desk — Rx Fingertip" }] }),
  component: HospitalDeskPage,
});

const KINDS = ["hospital", "clinic"];

function HospitalDeskPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const app = useVertical();
  const [picked, setPicked] = useState<string | null>(null);
  const all = (shops.data ?? []).filter((s) => KINDS.includes(s.businesses?.kind ?? ""));
  const appKind = app ? verticalKind[app] : null;
  const inApp = appKind ? all.filter((s) => s.businesses?.kind === appKind) : all;
  const list = inApp.length ? inApp : all;
  const shop = list.find((s) => s.business_id === picked) ?? list[0];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="flex items-center gap-2 text-3xl font-bold text-primary">
          <Building2 aria-hidden className="h-7 w-7" /> {t(u.title)}
        </h1>
        <p className="rounded-lg border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">
          {t(u.testData)}
        </p>
        {shops.isLoading ? (
          <Loading />
        ) : shops.error ? (
          <LoadFailed onRetry={() => shops.refetch()} />
        ) : !shop ? (
          <p className="rounded-lg bg-secondary p-3">{t(u.noHospital)}</p>
        ) : (
          <>
            <ShopPicker list={list} value={shop.business_id} onChange={setPicked} />
            <Desk
              key={shop.business_id}
              h={{
                id: shop.business_id,
                name: shop.businesses?.legal_name ?? "",
                kind: shop.businesses?.kind ?? "hospital",
                manager: shop.role === "owner" || shop.role === "admin",
              }}
            />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Desk({ h }: { h: Hospital }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const { tab } = Route.useSearch();
  const me = useQuery({
    queryKey: ["hd-me"],
    queryFn: async () => (await supabase.auth.getUser()).data.user?.id ?? "",
  });
  const depts = useQuery({
    queryKey: ["hd-depts", h.id],
    queryFn: async () => {
      const { data, error } = await hdb()
        .from("hospital_departments")
        .select("id, business_id, kind, name, phone, active")
        .eq("business_id", h.id)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as Dept[];
    },
  });
  const mine = useQuery({
    queryKey: ["hd-mine", h.id, me.data],
    enabled: !!me.data,
    queryFn: async () => {
      const { data, error } = await hdb()
        .from("department_staff")
        .select("department_id")
        .eq("business_id", h.id)
        .eq("user_id", me.data!);
      if (error) throw error;
      return (data ?? []).map((r: { department_id: string }) => r.department_id);
    },
  });
  if (depts.isLoading || me.isLoading || mine.isLoading) return <Loading />;
  if (depts.error || me.error || mine.error)
    return (
      <LoadFailed
        onRetry={() => {
          void depts.refetch();
          void mine.refetch();
        }}
      />
    );
  const d = depts.data ?? [];
  const myIds = mine.data ?? [];
  const myKinds = new Set(d.filter((x) => myIds.includes(x.id)).map((x) => x.kind));
  // Each person sees the tabs of their own departments; owner/admin see all.
  const shown = TABS.filter((x) => {
    if (x === "departments") return true;
    if (h.manager)
      return (
        x === "followups" ||
        d.some((dd) => (x === "op" ? dd.kind === "op" || dd.kind === "emergency" : dd.kind === x))
      );
    if (x === "op") return myKinds.has("op") || myKinds.has("emergency");
    if (x === "followups")
      return myKinds.has("op") || myKinds.has("emergency") || myKinds.has("ip");
    return myKinds.has(x);
  });
  const active: Tab =
    tab && shown.includes(tab) ? tab : shown.length > 1 && d.length ? shown[1]! : "departments";
  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-2" aria-label={t(u.title)}>
        {shown.map((x) => (
          <button
            key={x}
            type="button"
            aria-pressed={active === x}
            onClick={() =>
              void navigate({ to: "/hospital-desk", search: { tab: x }, replace: true })
            }
            className={`min-h-11 rounded-full border-2 px-4 font-semibold ${active === x ? "border-primary bg-primary text-primary-foreground" : "border-primary text-primary"}`}
          >
            {t(u.tabs[x])}
          </button>
        ))}
      </nav>
      {active === "departments" && <DepartmentsPanel h={h} depts={d} me={me.data ?? ""} />}
      {active === "op" && <OpDesk h={h} depts={d} me={me.data ?? ""} myDeptIds={myIds} />}
      {(active === "lab" || active === "radiology" || active === "pharmacy") && (
        <Worklist key={active} h={h} kind={active} />
      )}
      {active === "ip" && <IpDesk h={h} />}
      {active === "followups" && <FollowUps h={h} />}
    </div>
  );
}
