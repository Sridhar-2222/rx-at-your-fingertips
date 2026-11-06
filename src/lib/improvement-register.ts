import { supabase } from "@/integrations/supabase/client";
import { fetchAllExact } from "./paginate";

export * from "./improvement-register-core";
import { validateImprovementDraft, type ImprovementDraft, type ImprovementObservation } from "./improvement-register-core";

export async function loadImprovementObservations(ownOnly = false): Promise<ImprovementObservation[]> {
  const { data: user, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user.user) throw new Error("signin_required");
  const rows = await fetchAllExact<ImprovementObservation>("owner_observations", async (from, to) => {
    let query = supabase.from("owner_observations").select("*", { count: "exact" }).order("id").range(from, to);
    if (ownOnly) query = query.eq("created_by", user.user!.id);
    const result = await query;
    return { ...result, data: result.data as ImprovementObservation[] | null };
  });
  return rows.sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
}

export async function saveImprovementObservation(draft: ImprovementDraft, id?: string): Promise<ImprovementObservation> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error("signin_required");
  const clean = validateImprovementDraft(draft);
  if (id) {
    const { data, error } = await supabase.from("owner_observations").update(clean).eq("id", id).select("*").single();
    if (error) throw error;
    return data as ImprovementObservation;
  }
  const { data, error } = await supabase.from("owner_observations").insert({ ...clean, created_by: user.user.id }).select("*").single();
  if (error) throw error;
  return data as ImprovementObservation;
}

