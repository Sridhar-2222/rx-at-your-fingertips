import { z } from "zod";
import {
  resources,
  isResource,
  movementSchema,
  memberSchema,
} from "@/lib/domain";
import { tenant, checkOrigin, failure, HttpError } from "@/lib/access";
import { jsonBody } from "@/lib/http";
type Context = { params: Promise<{ id: string; resource: string }> };
export async function GET(request: Request, context: Context) {
  try {
    const { id, resource } = await context.params;
    if (!z.uuid().safeParse(id).success)
      throw new HttpError(400, "Invalid business.");
    const definition = isResource(resource) ? resources[resource] : null;
    const permission =
      resource === "members" || resource === "audit"
        ? "staff"
        : resource === "expenses"
          ? "finance"
          : "read";
    const { client } = await tenant(id, permission);
    const table =
      definition?.table ??
      (
        {
          members: "bon_members",
          movements: "bon_stock_movements",
          balances: "bon_stock_balances",
          documents: "bon_documents",
          audit: "bon_audit_events",
        } as Record<string, string>
      )[resource];
    if (!table) throw new HttpError(404, "Module not found.");
    const page = Math.max(
      0,
      Math.min(
        100000,
        Number(new URL(request.url).searchParams.get("page")) || 0,
      ),
    );
    if (!Number.isInteger(page)) throw new HttpError(400, "Invalid page.");
    const stableKey =
      resource === "members"
        ? "user_id"
        : resource === "balances"
          ? "product_id"
          : "id";
    let query = client
      .from(table)
      .select("*", { count: "exact" })
      .eq("business_id", id)
      .order(stableKey);
    const term = new URL(request.url).searchParams
      .get("q")
      ?.trim()
      .slice(0, 120)
      .replaceAll("%", "")
      .replaceAll("_", "");
    if (
      term &&
      ["contacts", "products", "warehouses", "departments"].includes(resource)
    )
      query = query.ilike("name", `%${term}%`);
    if (resource === "balances") query = query.order("warehouse_id");
    const { data, error, count } = await query.range(page * 50, page * 50 + 49);
    if (error)
      throw new HttpError(503, "Could not load records. Please retry.");
    return Response.json(
      { rows: data, count, page },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request, context: Context) {
  try {
    checkOrigin(request);
    const { id, resource } = await context.params;
    if (!z.uuid().safeParse(id).success)
      throw new HttpError(400, "Invalid business.");
    const definition = isResource(resource) ? resources[resource] : null;
    if (!definition && !["movements", "members"].includes(resource))
      throw new HttpError(404, "Module not found.");
    const { client } = await tenant(
      id,
      definition?.permission ??
        (resource === "members" ? "staff" : "inventory"),
    );
    const schema =
      definition?.schema ??
      (resource === "members" ? memberSchema : movementSchema);
    const parsed = schema.safeParse(await jsonBody(request));
    if (!parsed.success)
      throw new HttpError(400, "Check all required fields and amounts.");
    let error;
    if (resource === "movements") {
      const v = movementSchema.parse(parsed.data);
      ({ error } = await client.rpc("bon_move_stock", {
        b: id,
        p: v.product_id,
        w: v.warehouse_id,
        q: v.quantity,
        n: v.reason,
        k: v.request_id,
      }));
    } else if (resource === "members") {
      const v = memberSchema.parse(parsed.data);
      ({ error } = await client.rpc("bon_set_member", {
        b: id,
        u: v.user_id,
        r: v.role,
        d: v.department_id,
      }));
    } else {
      ({ error } = await client
        .from(definition!.table)
        .insert({ ...parsed.data, business_id: id }));
    }
    if (error)
      throw new HttpError(
        400,
        "Could not save. Check for duplicates, linked records, permissions or insufficient stock.",
      );
    return Response.json({ saved: true }, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    checkOrigin(request);
    const { id, resource } = await context.params;
    if (resource !== "members" || !z.uuid().safeParse(id).success)
      throw new HttpError(404, "Action not found.");
    const { client } = await tenant(id, "staff");
    const value = z
      .object({ user_id: z.uuid() })
      .safeParse(await jsonBody(request));
    if (!value.success) throw new HttpError(400, "Invalid member.");
    const { error } = await client.rpc("bon_remove_member", {
      b: id,
      u: value.data.user_id,
    });
    if (error)
      throw new HttpError(
        400,
        "Could not remove member. Owners cannot be removed.",
      );
    return Response.json({ saved: true });
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    checkOrigin(request);
    const { id, resource } = await context.params;
    if (
      !z.uuid().safeParse(id).success ||
      !["contacts", "products"].includes(resource)
    )
      throw new HttpError(404, "Editing is unavailable for this module.");
    const definition = resources[resource as "contacts" | "products"];
    const { client } = await tenant(id, definition.permission);
    const body = await jsonBody(request);
    const identity = z
      .object({
        id: z.uuid(),
        version: z.number().int().min(1).max(2147483646),
      })
      .safeParse(body);
    const values = definition.schema.safeParse(body);
    if (!identity.success || !values.success)
      throw new HttpError(400, "Check the record fields.");
    const { data, error } = await client
      .from(definition.table)
      .update({ ...values.data, version: identity.data.version + 1 })
      .eq("business_id", id)
      .eq("id", identity.data.id)
      .eq("version", identity.data.version)
      .select("id")
      .maybeSingle();
    if (error)
      throw new HttpError(
        400,
        "Could not update. Check fields, duplicate SKU and permissions.",
      );
    if (!data)
      throw new HttpError(
        409,
        "This record changed or is unavailable. Reload the records before editing.",
      );
    return Response.json({ saved: true });
  } catch (error) {
    return failure(error);
  }
}
