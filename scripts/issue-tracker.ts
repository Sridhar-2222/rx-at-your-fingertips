// Regenerates docs/handover/issue-tracker.md from the page data: bun scripts/issue-tracker.ts
import { writeFileSync } from "node:fs";
import { pageIssues, projectIssues } from "../src/lib/page-issues";
import { pageRemedies, remedyUi } from "../src/lib/page-remediation";
import { pendingPages, pendingRoles, type PendingId } from "../src/lib/page-pending";

const where = (id: PendingId) =>
  [
    ...Object.entries(pendingPages).filter(([, ids]) => ids.includes(id)).map(([p]) => "`" + p + "`"),
    ...Object.entries(pendingRoles).filter(([, ids]) => ids.includes(id)).map(([r]) => r + " role"),
  ].join(", ") || "-";
const order = ["build", "setup", "test", "source"] as const;
const ids = (Object.keys(pageIssues) as PendingId[]).sort(
  (a, b) => order.indexOf(pageRemedies[a].state) - order.indexOf(pageRemedies[b].state),
);
let md = `# Rx Fingertip issue tracker\n\nGenerated from \`src/lib/page-issues.ts\` (run \`bun scripts/issue-tracker.ts\`). The same sentences appear at the bottom of each page under "Issue list for this page". Tick an item when it is solved and remove or reword it in the source file.\n\n`;
for (const state of order) {
  const group = ids.filter((id) => pageRemedies[id].state === state);
  if (!group.length) continue;
  md += `## ${remedyUi[state].en}\n\n`;
  for (const id of group) {
    const x = pageIssues[id];
    md += `- [ ] **${id}**: ${x.issue.en}\n  - Alternative before launch: ${x.alternative.en}\n  - Pages: ${where(id)}\n`;
  }
  md += "\n";
}
md += "## Project-wide\n\n" + projectIssues.map((x) => `- [ ] ${x.en}\n`).join("") + "\n";
writeFileSync(new URL("../docs/handover/issue-tracker.md", import.meta.url), md);
console.log("wrote", ids.length, "issues");
