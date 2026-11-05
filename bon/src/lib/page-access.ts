import { redirect } from "next/navigation";
import { session, tenant, HttpError } from "./access";
import { getConfig } from "./config";
export async function pageSession() {
  if (!getConfig()) redirect("/auth?message=setup");
  try {
    return await session();
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) redirect("/auth");
    throw error;
  }
}
export async function pageTenant(id: string) {
  if (!getConfig()) redirect("/auth?message=setup");
  try {
    return await tenant(id);
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) redirect("/auth");
    throw error;
  }
}
