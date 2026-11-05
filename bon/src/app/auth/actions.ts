"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { getConfig } from "@/lib/config";
export async function authenticate(form: FormData) {
  if (!getConfig()) redirect("/auth?message=setup");
  const parsed = z
    .object({
      email: z.email().max(254),
      password: z.string().min(12).max(128),
      mode: z.enum(["login", "signup"]),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/auth?message=fields");
  const client = await db();
  const { email, password, mode } = parsed.data;
  const result =
    mode === "signup"
      ? await client.auth.signUp({ email, password })
      : await client.auth.signInWithPassword({ email, password });
  if (result.error) redirect("/auth?message=failed");
  if (!result.data.session) redirect("/auth?message=confirm");
  redirect("/app");
}
export async function signOut() {
  const client = await db();
  const { error } = await client.auth.signOut();
  if (error) redirect("/app?message=signout-failed");
  redirect("/");
}
