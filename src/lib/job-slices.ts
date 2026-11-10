import { reachAreasFor, type ReachArea, type ReachItem, type ReachPath } from "./reach-home";
import { areaBenefit, itemBenefit, itemSearch } from "./benefit-navigation";

export type JobSlice = {
  id: string;
  title: { en: string; te: string };
  to?: ReachPath | "/hospital-desk" | undefined;
  search: { task?: import("./benefit-navigation").OrderTask | import("./benefit-navigation").HealthTask; edit?: "hospital" | "doctor"; tab?: "departments" | "op" | "lab" | "radiology" | "pharmacy" | "ip" | "followups" };
};
export type SliceGroup = { id: string; title: { en: string; te: string }; jobs: JobSlice[] };
export function sliceGroups(kind: string | null | undefined): SliceGroup[] {
  const groups = reachAreasFor(kind).map((area: ReachArea) => ({
    id: area.id,
    title: areaBenefit(area),
    jobs: area.items.map((item: ReachItem, index: number): JobSlice => ({
      id: area.id + "-" + index,
      title: itemBenefit(item),
      to: item.to,
      search: item.to === "/doctors" && (area.id === "hospital-profile" || area.id === "doctor-profile")
        ? { edit: area.id === "hospital-profile" ? "hospital" : "doctor" }
        : itemSearch(area, item),
    })),
  }));
  if (kind === "hospital" || kind === "clinic") {
    const p = (en: string, te: string) => ({ en, te });
    groups.push({
      id: kind + "-desk-slices", title: p("Hospital work", "ఆసుపత్రి పనులు"),
      jobs: ([
        ["departments", p("Assign department staff", "విభాగ సిబ్బందిని కేటాయించండి")],
        ["op", p("Attend an outpatient", "ఓపీ పేషెంట్‌ను చూడండి")],
        ["lab", p("Complete a lab test", "ల్యాబ్ పరీక్ష పూర్తి చేయండి")],
        ["radiology", p("Complete a scan", "స్కాన్ పూర్తి చేయండి")],
        ["pharmacy", p("Dispense prescribed medicines", "రాసిన మందులు ఇవ్వండి")],
        ["ip", p("Care for an admitted patient", "చేరిన పేషెంట్‌ను చూసుకోండి")],
        ["followups", p("Remind a patient to return", "తిరిగి రావాలని గుర్తు చేయండి")],
      ] as const).map(([tab, title]) => ({
        id: kind + "-desk-" + tab, title: title as JobSlice["title"],
        to: "/hospital-desk", search: { tab },
      })),
    });
  }
  return groups;
}
