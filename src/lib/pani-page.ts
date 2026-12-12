// నాకు పని కావాలి, details page (/work/me, owner 12 Dec 2026). Pure rules; the bot keeps the same work ids (pani.ts).
export const WORK_TE: Record<string, string> = {
  build: "కట్టడం పని", paint: "పెయింటింగ్", carpenter: "కార్పెంటర్", electric: "ఎలక్ట్రికల్", plumb: "ప్లంబింగ్",
  farm: "వ్యవసాయ పని", loading: "లోడింగ్", house: "ఇంటి పని", cook: "వంట", shop: "షాప్ పని", any: "ఏ పనైనా", other: "ఇతర పని",
};
export type Avail = "today" | "tomorrow" | "daily";
export const AVAIL: { id: Avail; te: string }[] = [{ id: "today", te: "ఈరోజు" }, { id: "tomorrow", te: "రేపు" }, { id: "daily", te: "రోజూ" }];
export type Form = { contact: string; name: string; village: string; lat: number | null; lng: number | null; avail: Avail | "" };

/** 10-digit Indian number from what the person typed or from the WhatsApp number (91xxxxxxxxxx). */
export function phoneFrom(s: string): string {
  const d = (s ?? "").replace(/\D/g, "");
  return d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
}
/** The first problem, in Telugu, or null when the form can be saved. */
export function formProblem(f: Form): string | null {
  if (!/^[6-9][0-9]{9}$/.test(phoneFrom(f.contact))) return "ఫోన్ నంబర్ 10 అంకెలు ఉండాలి";
  if (f.name.trim().length < 2 || f.name.trim().length > 60) return "మీ పేరు రాయండి";
  if (f.village.trim().length < 2 || f.village.trim().length > 40) return "మీ ఊరు / ఏరియా రాయండి";
  if (!f.avail) return "ఎప్పుడు పనికి వస్తారో ఎంచుకోండి";
  return null;
}
/** Location rounded to about 100 m: enough to find nearby work, not an exact house. */
export const roundLoc = (x: number) => Math.round(x * 1000) / 1000;
export function payload(f: Form) {
  const p: Record<string, unknown> = { contact: phoneFrom(f.contact), name: f.name.trim(), village: f.village.trim(), avail: f.avail };
  if (f.lat !== null && f.lng !== null) { p["lat"] = roundLoc(f.lat); p["lng"] = roundLoc(f.lng); }
  return p;
}
