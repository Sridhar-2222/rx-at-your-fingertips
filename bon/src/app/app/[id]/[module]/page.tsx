import { z } from "zod";
import { notFound } from "next/navigation";
import { Shell, modules } from "@/components/shell";
import { Records, VaultUpload } from "@/components/records";
import { BusinessProfileEditor } from "@/components/business-profile";
import { pageTenant } from "@/lib/page-access";
import {
  can,
  resources,
  isResource,
  money,
  industryExtensions,
  type industries,
} from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function Module({
  params,
}: {
  params: Promise<{ id: string; module: string }>;
}) {
  const { id, module } = await params;
  if (
    !z.uuid().safeParse(id).success ||
    !modules.some(([key]) => key === module)
  )
    notFound();
  const { client, role } = await pageTenant(id);
  const { data: business, error } = await client
    .from("bon_businesses")
    .select("name,industry")
    .eq("id", id)
    .single();
  if (error || !business) throw new Error("Business unavailable.");
  const title = modules.find(([key]) => key === module)![1];
  let profile = null;
  if (module === "profile") {
    const result = await client.from("bon_profiles").select("name,description,location,phone,opening_hours").eq("business_id",id).maybeSingle();
    if (result.error) throw new Error("Business profile unavailable. Please retry.");
    profile = result.data;
  }
  let stats: Record<string, number | null> | null = null;
  if (module === "dashboard") {
    const result = await client.rpc("bon_dashboard", { b: id });
    if (result.error) throw new Error("Summary unavailable.");
    stats = result.data;
  }
  const limited =
    (module === "expenses" && !can(role, "finance")) ||
    (["members", "departments"].includes(module) && !can(role, "staff"));
  return (
    <Shell id={id} current={module}>
      <div className="row">
        <div>
          <p className="eyebrow">
            {business.name} / {business.industry}
          </p>
          <h1>{title}</h1>
        </div>
        <span className="pill">{role}</span>
      </div>
      {limited ? (
        <p className="notice warning">
          Your role does not include this module. Ask the business owner if you
          need access.
        </p>
      ) : module === "profile" ? (
        <BusinessProfileEditor key={id} id={id} writable={can(role,"staff")} initial={profile ?? {name:business.name,description:"",location:"",phone:"",opening_hours:""}} />
      ) : module === "dashboard" ? (
        <>
          <p className="muted">
            Your business at a glance. Figures come from this business’s saved
            records.
          </p>
          <div className="cards">
            {[
              ["Customers & suppliers", stats?.contacts],
              ["Products", stats?.products],
              ["Draft orders", stats?.orders],
              [
                "Recorded expenses",
                stats?.expenses_paise == null
                  ? "Restricted"
                  : money(stats.expenses_paise),
              ],
            ].map(([label, value]) => (
              <div className="card" key={String(label)}>
                <span className="muted">{label}</span>
                <div className="stat">{value ?? 0}</div>
              </div>
            ))}
          </div>
          <div className="cards">
            <div className="card">
              <h2>Your next steps</h2>
              <ol>
                <li>Add your customers and suppliers.</li>
                <li>Register products and warehouses.</li>
                <li>Record stock received or issued.</li>
                <li>Save draft orders and private documents.</li>
              </ol>
            </div>
            <div className="card">
              <h2>Common core, industry ready</h2>
              <p className="muted">
                The workspace uses your selected industry. Specialist workflows
                below are planned and are not active.
              </p>
              {(
                industryExtensions[
                  business.industry as (typeof industries)[number]
                ] || []
              ).map((item) => (
                <p key={item}>
                  {item} <span className="pill">Planned</span>
                </p>
              ))}
            </div>
          </div>
        </>
      ) : isResource(module) ? (
        <>
          <p className="muted">
            {module === "catalogue"
              ? "Private product and service drafts. Prices are displayed in rupees. These entries are not public and do not change stock. Editing, images, publication and customer enquiries are pending."
              : module === "expenses"
              ? "Manual expense register. These entries are not a posted accounting ledger."
              : module === "orders"
                ? "Draft quotations, sales and purchase records. Invoicing and stock posting are pending."
                : "Records stay within this business. New entries are recorded in the audit history."}
          </p>
          <Records
            key={`${id}/${module}`}
            id={id}
            resource={module}
            writable={can(role, resources[module].permission)}
          />
        </>
      ) : module === "inventory" ? (
        <>
          <p className="muted">
            Every stock change is recorded. Current balances cannot fall below
            zero.
          </p>
          <Records
            key={`${id}/movements`}
            id={id}
            resource="movements"
            writable={can(role, "inventory")}
          />
          <div style={{ marginTop: 24 }}>
            <Records
              key={`${id}/balances`}
              id={id}
              resource="balances"
              writable={false}
            />
          </div>
        </>
      ) : module === "vault" ? (
        <div className="stack">
          {can(role, "crm") && <VaultUpload id={id} />}
          <Records
            key={`${id}/documents`}
            id={id}
            resource="documents"
            writable={false}
          />
        </div>
      ) : module === "members" ? (
        <Records
          key={`${id}/members`}
          id={id}
          resource="members"
          writable={can(role, "staff")}
        />
      ) : (
        <div className="card">
          <h2>Modules still to build</h2>
          <p className="muted">
            These services are not active. The common business foundation is
            being delivered first.
          </p>
          <ul className="feature-list">
            {[
              "Posted accounting ledger, GST invoices, receivables & payables",
              "HR attendance, payroll & approvals",
              "B2B supplier links and trading",
              "WhatsApp notifications",
              "AI/OCR and n8n workflow automation",
              "Industry-specific operations",
              "Customer self-service Vault sharing",
              "Advanced analytics",
            ].map((item) => (
              <li className="row" key={item}>
                <span>{item}</span>
                <span className="pill">Pending</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Shell>
  );
}
