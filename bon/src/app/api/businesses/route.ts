import { businessSchema } from "@/lib/domain";
import { session, checkOrigin, failure, HttpError } from "@/lib/access";
import { jsonBody } from "@/lib/http";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { client } = await session();
    const value = businessSchema.safeParse(await jsonBody(request));
    if (!value.success)
      throw new HttpError(
        400,
        "Check business name, industry and GSTIN format.",
      );
    const { data, error } = await client.rpc("bon_register_business", {
      n: value.data.name,
      i: value.data.industry,
      g: value.data.gstin,
    });
    if (error)
      throw new HttpError(
        400,
        "Business could not be registered. Check the details or your business limit.",
      );
    return Response.json({ id: data }, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}
