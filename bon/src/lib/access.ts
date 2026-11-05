import "server-only";
import { db } from "./supabase";
import { can, type Role } from "./domain";
import { getConfig } from "./config";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function session() {
  if (!getConfig()) throw new HttpError(503, "BON database setup is pending.");
  const client = await db();
  const { data, error } = await client.auth.getUser();
  if (error && (!error.status || error.status >= 500))
    throw new HttpError(
      503,
      "Sign-in check is temporarily unavailable. Please retry.",
    );
  if (error || !data.user || data.user.is_anonymous)
    throw new HttpError(401, "Please sign in to BON.");
  return { client, user: data.user };
}
export async function tenant(id: string, permission = "read") {
  const { client, user } = await session();
  const { data, error } = await client
    .from("bon_members")
    .select("role")
    .eq("business_id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error)
    throw new HttpError(503, "Could not check business access. Please retry.");
  if (!data || !can(data.role as Role, permission))
    throw new HttpError(
      403,
      "You do not have permission for this business action.",
    );
  return { client, user, role: data.role as Role };
}
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected = process.env.BON_APP_ORIGIN || new URL(request.url).origin;
  if (!origin || origin !== expected)
    throw new HttpError(403, "Request origin is not allowed.");
}
export function failure(error: unknown) {
  return Response.json(
    {
      error:
        error instanceof HttpError
          ? error.message
          : "The operation failed. Please retry.",
    },
    {
      status: error instanceof HttpError ? error.status : 500,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
