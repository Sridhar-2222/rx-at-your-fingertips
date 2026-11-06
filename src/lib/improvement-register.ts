import { supabase } from "@/integrations/supabase/client";

export const IMPROVEMENT_PRIORITIES = ["low", "medium", "high", "critical"] as const;
export const IMPROVEMENT_STATUSES = ["pending", "in_progress", "blocked", "resolved"] as const;
export type ImprovementPriority = (typeof IMPROVEMENT_PRIORITIES)[number];
export type ImprovementStatus = (typeof IMPROVEMENT_STATUSES)[number];

export type ImprovementObservation = {
  id: string;
  created_by: string;
  route: string;
  department: string;
  service: string;
  observation: string;
  priority: ImprovementPriority;
  status: ImprovementStatus;
  responsibility: string;
  external_dependency: string | null;
  developer_response: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ImprovementDraft = Pick<ImprovementObservation, "route" | "department" | "service" | "observation" | "priority" | "status" | "responsibility" | "external_dependency" | "developer_response" | "resolution_notes">;

const isOneOf = <T extends readonly string[]>(values: T, value: string): value is T[number] => values.includes(value);

export function validateImprovementDraft(draft: ImprovementDraft): ImprovementDraft {
  const clean = {
    ...draft,
    route: draft.route.trim(),
    department: draft.department.trim(),
    service: draft.service.trim(),
    observation: draft.observation.trim(),
    responsibility: draft.responsibility.trim(),
    external_dependency: draft.external_dependency?.trim() || null,
    developer_response: draft.developer_response?.trim() || null,
    resolution_notes: draft.resolution_notes?.trim() || null,
  };
  if (!clean.route || !clean.observation || !isOneOf(IMPROVEMENT_PRIORITIES, clean.priority) || !isOneOf(IMPROVEMENT_STATUSES, clean.status)) throw new Error("invalid_observation");
  if (clean.observation.length > 20000) throw new Error("observation_too_long");
  return clean;
}

export async function loadImprovementObservations(): Promise<ImprovementObservation[]> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return [];
  const { data, error } = await supabase.from("owner_observations").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw error;
  return (data ?? []) as ImprovementObservation[];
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
