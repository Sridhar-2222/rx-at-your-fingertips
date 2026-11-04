import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Account type and workspace kinds of the signed-in person (RLS returns only their own rows). */
async function loadReachKinds() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("signin");
  const [{ data: profile, error: e1 }, { data: members, error: e2 }] = await Promise.all([
    supabase.from("profiles").select("account_type").eq("user_id", u.user.id).maybeSingle(),
    supabase.from("business_members").select("businesses(kind)").eq("user_id", u.user.id),
  ]);
  if (e1 || e2) throw e1 ?? e2;
  return {
    userId: u.user.id,
    accountType: profile?.account_type ?? null,
    kinds: (members ?? []).map((m) => m.businesses?.kind).filter((k): k is string => !!k),
  };
}

export function useReachKinds() {
  return useQuery({ queryKey: ["reach-kinds"], queryFn: loadReachKinds });
}
