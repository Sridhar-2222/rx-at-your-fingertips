// "My tools" in groups (owner, 13 Dec 2026: "These many features makes one dizzy. Can't you categorize them?").
// The one My tools page (My tools + My network, owner 6 Dec) was a flat list of about 23 rows. Here it is cut into four
// short groups, a tool reached by two names appears once, and everything that cannot open on this screen (not built
// yet, or only in the WhatsApp chat) is kept together in one closed "Later / on WhatsApp" box at the bottom.
// Nothing is removed: every tool of both lists appears exactly once (tests: my-tools-groups.test.ts).
import type { Solution, T } from "./chemist-quadrants";
import { pageStays } from "./bot-only";

export type ToolGroupId = "papers" | "team" | "people" | "help" | "other";
export type ToolGroup = { id: ToolGroupId; icon: string; title: T; tools: Solution[] };

const p = (en: string, te: string): T => ({ en, te });
export const TOOL_GROUPS: { id: ToolGroupId; icon: string; title: T }[] = [
  { id: "papers", icon: "📷", title: p("Papers & photos", "కాగితాలు, ఫోటోలు") },
  { id: "team", icon: "👥", title: p("My team", "నా బృందం") },
  { id: "people", icon: "🤝", title: p("People I work with", "నాతో పనిచేసేవారు") },
  { id: "help", icon: "💡", title: p("Help & ask", "సహాయం, అడగండి") },
  { id: "other", icon: "➕", title: p("More", "మరిన్ని") },
];
export const LATER_TITLE = p("Later / on WhatsApp", "తర్వాత / WhatsApp లో");

/** Which group a screen belongs to, by the screen it opens. Unknown screens go to "More", never lost. */
const BY_PATH: Record<string, ToolGroupId> = {
  "/rx-reading": "papers", "/purchase-invoice": "papers", "/photo-review": "papers", "/vault": "papers", "/special-drugs": "papers", "/computer-export": "papers",
  "/rx-desk/staff-list": "team", "/rx-desk/tasks": "team", "/commands": "team", "/rx-desk/brief": "team",
  "/orders": "people", "/patient-orders": "people", "/business-app": "people", "/doctors": "people", "/announcements": "people",
  "/talk": "help", "/rx-desk/science": "help", "/learn": "help", "/rx-desk/i-want": "help",
};
const pathOf = (to: string) => to.split("?")[0]!.replace(/\/+$/, "") || "/";

/** Can this tool open on this screen for this person? (Same rule as SolutionRow.) */
export const opensHere = (tool: Solution, isAdmin: boolean) => !!tool.to && !(tool.owner && !isAdmin) && pageStays(pathOf(tool.to));

/** Groups for the My tools page. Same screen twice (e.g. Staff / Employees) is shown once, under the first name. */
export function groupTools(tools: Solution[], isAdmin: boolean): { groups: ToolGroup[]; later: Solution[] } {
  const seen = new Set<string>();
  const unique = tools.filter((x) => {
    const key = x.to ? `to:${x.to}` : `name:${x.title.en}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const later = unique.filter((x) => !opensHere(x, isAdmin));
  const now = unique.filter((x) => opensHere(x, isAdmin));
  const groups = TOOL_GROUPS.map((g) => ({ ...g, tools: now.filter((x) => (BY_PATH[pathOf(x.to!)] ?? "other") === g.id) })).filter((g) => g.tools.length);
  return { groups, later };
}
