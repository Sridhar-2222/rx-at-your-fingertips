import { z } from "zod";
import { tenant, checkOrigin, failure, HttpError } from "@/lib/access";
import { jsonBody } from "@/lib/http";
import { profileSchema } from "@/lib/business-page";
type Context = { params: Promise<{ id: string }> };
export async function PUT(request: Request, context: Context) {
  try {
    checkOrigin(request);
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) throw new HttpError(400, "Invalid business.");
    const { client } = await tenant(id, "staff");
    const value = profileSchema.safeParse(await jsonBody(request));
    if (!value.success) throw new HttpError(400, "Check the name, phone and field lengths.");
    const updated = await client.from("bon_profiles").update(value.data).eq("business_id", id).select("id");
    if (updated.error) throw new HttpError(503, "Could not save the draft. Please retry.");
    if (!updated.data.length) {
      const result = await client.from("bon_profiles").insert({ ...value.data, id, business_id: id });
      if (result.error) throw new HttpError(409, "Could not confirm the draft. Reload the page before retrying.");
    }
    return Response.json({ saved: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return failure(error); }
}
