import type { HjProfile } from "./hj-web";

const SEEKER_VIEWS = ["jobs", "resume", "code", "applied", "shortlisted", "download"] as const;
const EMPLOYER_VIEWS = ["all", "post", "posted"] as const;
export type JobWorkSearch = { role?: "seeker" | "employer"; view?: typeof SEEKER_VIEWS[number] | typeof EMPLOYER_VIEWS[number] };
/** Only allow same-app, enumerated view values. No arbitrary redirects. */
export function parseJobWorkSearch(s: Record<string, unknown>): JobWorkSearch {
  if (s["role"] === "seeker") return { role: "seeker", view: SEEKER_VIEWS.find(v => v === s["view"]) ?? "jobs" };
  const view = EMPLOYER_VIEWS.find(v => v === s["view"]);
  return view && view !== "all" ? { view } : {};
}
export function resumeText(p: HjProfile): string {
  const fields: [string, string | number | null | undefined][] = [
    ["Name / పేరు",p.name], ["Job / ఉద్యోగం",p.title], ["Town / ఊరు",p.town],
    ["Education / చదువు",p.qualification], ["Experience (years) / అనుభవం",p.experience_years],
    ["Skills / నైపుణ్యాలు",p.skills], ["Past work / గత పని",p.past_work], ["Salary / జీతం",p.expected_salary],
    ["Shift / సమయం",p.shift], ["Languages / భాషలు",p.languages],
  ];
  return ["BHAROSE JOBS — RESUME",...fields.filter(([,v]) => v !== undefined && v !== null && v !== "").map(([k,v]) => `${k}: ${v}`)].join("\n");
}
const BUSINESS_SECTIONS = ["home","catalog","orders","customers","suppliers","settings","activities"] as const;
export type BusinessLaunchSection = typeof BUSINESS_SECTIONS[number];
export function parseBusinessLaunch(s: Record<string, unknown>): { section?: BusinessLaunchSection } {
  const section=BUSINESS_SECTIONS.find(v=>v===s["section"]);
  return section ? {section} : {};
}
