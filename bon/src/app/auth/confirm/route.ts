import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token_hash");
  if (token && url.searchParams.get("type") === "email") {
    const client = await db();
    const { error } = await client.auth.verifyOtp({
      token_hash: token,
      type: "email",
    });
    if (!error) return NextResponse.redirect(new URL("/app", url.origin));
  }
  return NextResponse.redirect(new URL("/auth?message=failed", url.origin));
}
