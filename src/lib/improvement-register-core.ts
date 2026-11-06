import { observationPath, showsObservations } from "./owner-observations";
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
    route: observationPath(draft.route.trim()),
    department: draft.department.trim(),
    service: draft.service.trim(),
    observation: draft.observation.trim(),
    responsibility: draft.responsibility.trim(),
    external_dependency: draft.external_dependency?.trim() || null,
    developer_response: draft.developer_response?.trim() || null,
    resolution_notes: draft.resolution_notes?.trim() || null,
  };
  if (!showsObservations(clean.route) || !clean.observation || !isOneOf(IMPROVEMENT_PRIORITIES, clean.priority) || !isOneOf(IMPROVEMENT_STATUSES, clean.status)) throw new Error("invalid_observation");
  for (const [field, max] of [["route", 200], ["department", 120], ["service", 120], ["responsibility", 160], ["external_dependency", 500], ["developer_response", 20000], ["resolution_notes", 20000]] as const) {
    if ((clean[field]?.length ?? 0) > max) throw new Error("field_too_long");
  }
  if (clean.observation.length > 20000) throw new Error("observation_too_long");
  return clean;
}

