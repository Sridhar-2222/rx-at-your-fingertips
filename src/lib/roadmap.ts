// Roadmap version 1 (owner "keep", 7 Dec 2026). ONE tree decides every jobs/employers/business page:
// WhatsApp → A / B / C → A1, A2 … → A1.1, A1.2 … Every page, number, title, back step and button is drawn from this
// tree with one layout (components/roadmap/road-page.tsx), so pages cannot drift apart or lead nowhere.
// Changes after version 1 go to a change list and come in together as version 2 (owner rule, 7 Dec 2026).
// Demo of the same tree: https://claude.ai/artifact/Qk9jeG4DZACBsbf4RStbeu
export const ROADMAP_VERSION = 1;

export type Pair = { te: string; en: string };
/** ok = works today, part = partly there, build = not built yet (shown as "coming", never a dead button). */
export type Status = "ok" | "part" | "build";
/** Where a last-level page's work happens. "here" = shown on the same page (jobs page views). */
export type Target =
  | { kind: "here"; view: "jobs" | "resume" | "code" | "applied" | "shortlisted" }
  | { kind: "page"; to: string }
  | { kind: "chat"; word: string }
  | { kind: "app"; screen: "mock" }
  | { kind: "node"; id: string }
  | { kind: "soon" };
export type RoadNode = { id: string; te: string; en: string; does?: string; st?: Status; go?: Target; kids?: RoadNode[] };

const soon = { kind: "soon" } as const;

export const ROADMAP: RoadNode = {
  id: "0", te: "WhatsApp · Hi", en: "Bharose bot", does: "Hi / JOBS / FEST పంపితే పోస్టర్ + 3 బటన్లు",
  kids: [
    { id: "A", te: "ఉద్యోగాలు / పని కొరకు", en: "Jobs", kids: [
      { id: "A1", te: "ఉద్యోగాలు వెతకండి", en: "Find jobs", kids: [
        { id: "A1.1", te: "రెగ్యులర్ ఉద్యోగాలు", en: "Regular jobs", st: "ok", does: "జాబితా → వివరాలు → దరఖాస్తు", go: { kind: "here", view: "jobs" } },
        { id: "A1.2", te: "పార్ట్‌టైమ్", en: "Part-time", st: "build", does: "సాయంత్రం / వీకెండ్ పనులు", go: soon },
        { id: "A1.3", te: "అత్యవసరం", en: "Emergency", st: "build", does: "24 గంటల్లో కావలసిన పనులు", go: soon },
        { id: "A1.4", te: "రెఫరల్ పనులు", en: "Referral work", st: "build", does: "కస్టమర్‌ను తెస్తే డబ్బు", go: soon }] },
      { id: "A2", te: "నా రెజ్యూమ్", en: "My resume", kids: [
        { id: "A2.1", te: "రెజ్యూమ్ చూడు / మార్చు", en: "View / edit", st: "ok", does: "పేరు, పని, చదువు, అనుభవం, ఊరు", go: { kind: "here", view: "resume" } },
        { id: "A2.2", te: "ఫోటో & సర్టిఫికేట్", en: "Photo & certificate", st: "part", does: "ఫోటో, అనుభవ సర్టిఫికేట్ — ఇప్పుడు WhatsApp లో పంపండి", go: { kind: "chat", word: "RESUME" } },
        { id: "A2.3", te: "నా కోడ్", en: "My code", st: "ok", does: "పేరు బదులు కనిపించే కోడ్ (HJ-…)", go: { kind: "here", view: "code" } }] },
      { id: "A3", te: "సిద్ధం అవ్వండి", en: "Get ready", kids: [
        { id: "A3.1", te: "మాక్ ఇంటర్వ్యూ", en: "Mock interview", st: "ok", does: "ఇక్కడే ప్రశ్నలు + స్కోర్ (టైప్ / మాట)", go: { kind: "app", screen: "mock" } },
        { id: "A3.2", te: "శిక్షణ పాఠాలు", en: "Training", st: "build", does: "5 చిన్న పాఠాలు → రెడీ బ్యాడ్జ్", go: soon },
        { id: "A3.3", te: "నేర్చుకో / నేర్పు", en: "Learn & teach", st: "ok", does: "క్లాసులు, టీచర్లు, ప్రకటనలు", go: { kind: "page", to: "/learn-teach" } }] },
      { id: "A4", te: "నా దరఖాస్తులు", en: "My applications", kids: [
        { id: "A4.1", te: "పంపినవి", en: "Applied", st: "ok", does: "నేను దరఖాస్తు చేసిన ఉద్యోగాలు", go: { kind: "here", view: "applied" } },
        { id: "A4.2", te: "షార్ట్‌లిస్ట్", en: "Shortlisted", st: "ok", does: "నంబర్ ఇవ్వాలా? అవును / కాదు", go: { kind: "here", view: "shortlisted" } },
        { id: "A4.3", te: "ఖరారు అయినవి", en: "Hired", st: "build", does: "ఇద్దరూ ఖరారు → పేరు, నంబర్", go: soon }] },
      { id: "A5", te: "సర్కిల్స్ & ఫెస్ట్", en: "Circles & fest", kids: [
        { id: "A5.1", te: "నా సర్కిల్స్", en: "My circles", st: "ok", does: "నేను ఉన్న సర్కిల్స్, చాట్", go: { kind: "page", to: "/circles" } },
        { id: "A5.2", te: "కొత్త సర్కిల్", en: "New circle", st: "ok", does: "పేరు + గ్రూప్ ఫోటో / ఐకాన్", go: { kind: "page", to: "/circles" } },
        { id: "A5.3", te: "ఉద్యోగ మేళా & వెలుగు", en: "Job mela & spotlight", st: "build", does: "పోస్టర్లు, నా విజయం (కోడ్‌తో)", go: soon }] }] },
    { id: "B", te: "ఉద్యోగాలు ఇచ్చేవారు", en: "Employers", kids: [
      { id: "B1", te: "ఉద్యోగం పెట్టండి", en: "Post a job", kids: [
        { id: "B1.1", te: "రెగ్యులర్", en: "Regular", st: "ok", does: "పని, ఊరు, జీతం → పోస్ట్", go: { kind: "page", to: "/work/hire" } },
        { id: "B1.2", te: "పార్ట్‌టైమ్", en: "Part-time", st: "build", does: "సమయం, రోజులు, జీతం", go: soon },
        { id: "B1.3", te: "అత్యవసరం", en: "Emergency", st: "build", does: "24 గంటల్లో — అలర్ట్ వెళ్తుంది", go: soon },
        { id: "B1.4", te: "రెఫరల్", en: "Referral", st: "build", does: "ఒక్కో కస్టమర్‌కు ₹ మొత్తం", go: soon }] },
      { id: "B2", te: "దరఖాస్తుదారులు", en: "Applicants", kids: [
        { id: "B2.1", te: "కోడ్‌తో జాబితా", en: "List by code", st: "ok", does: "పేరు, నంబర్ లేకుండా రెజ్యూమ్", go: { kind: "page", to: "/work/hire" } },
        { id: "B2.2", te: "షార్ట్‌లిస్ట్", en: "Shortlist", st: "ok", does: "అభ్యర్థి అవును అంటే నంబర్", go: { kind: "page", to: "/work/hire" } },
        { id: "B2.3", te: "ఖరారు", en: "Hire", st: "build", does: "ఖరారు → పేరు + నంబర్, ఉద్యోగం మూసివేత", go: soon }] },
      { id: "B3", te: "నేను పెట్టినవి", en: "My posts", kids: [
        { id: "B3.1", te: "ఓపెన్ ఉద్యోగాలు", en: "Open", st: "ok", does: "దరఖాస్తుల సంఖ్య, మూసివేయి", go: { kind: "page", to: "/work/hire" } },
        { id: "B3.2", te: "మూసినవి", en: "Closed", st: "ok", does: "పాత ఉద్యోగాలు", go: { kind: "page", to: "/work/hire" } }] },
      { id: "B4", te: "కంపెనీ జోన్", en: "Company zone", kids: [
        { id: "B4.1", te: "ఎగ్జిబిషన్ స్టాల్", en: "Exhibition stall", st: "build", does: "ఉద్యోగ మేళాలో స్టాల్ బుక్", go: soon },
        { id: "B4.2", te: "ప్రకటనలు", en: "Announcements", st: "part", does: "శిక్షణ, సహాయం, కార్యక్రమం", go: { kind: "page", to: "/learn-teach" } },
        { id: "B4.3", te: "నా బిజినెస్", en: "My business", st: "ok", does: "→ C బిజినెస్", go: { kind: "node", id: "C" } }] }] },
    { id: "C", te: "బిజినెస్", en: "Business", kids: [
      { id: "C1", te: "నా షాప్ పేజీ", en: "My shop page", kids: [
        { id: "C1.1", te: "క్యాటలాగ్", en: "Catalogue", st: "ok", does: "ఫోటో / మాటతో వస్తువులు", go: { kind: "page", to: "/business-app" } },
        { id: "C1.2", te: "ధరలు", en: "Prices", st: "ok", does: "ధరల పట్టిక", go: { kind: "page", to: "/business-app" } },
        { id: "C1.3", te: "QR & షేర్", en: "QR & share", st: "ok", does: "కస్టమర్లు చేరే QR", go: { kind: "page", to: "/business-app" } }] },
      { id: "C2", te: "అమ్మకాలు", en: "Sales", kids: [
        { id: "C2.1", te: "ఆర్డర్లు", en: "Orders", st: "ok", does: "కొత్తవి → కోట్ → డెలివరీ", go: { kind: "page", to: "/business-app" } },
        { id: "C2.2", te: "కస్టమర్లు", en: "Customers", st: "ok", does: "చేరిన కస్టమర్ల జాబితా", go: { kind: "page", to: "/business-app" } },
        { id: "C2.3", te: "స్టోర్ ఇవ్వండి", en: "Give a Store", st: "ok", does: "కస్టమర్‌కు భరోసే స్టోర్", go: { kind: "page", to: "/business-app" } }] },
      { id: "C3", te: "డబ్బు", en: "Money", kids: [
        { id: "C3.1", te: "ఖాతా", en: "Khata", st: "ok", does: "ఎవరు ఎంత ఇవ్వాలి", go: { kind: "page", to: "/business-app" } },
        { id: "C3.2", te: "బిల్లులు", en: "Bills", st: "ok", does: "బిల్లులు చేయు / చూడు", go: { kind: "page", to: "/business-app" } },
        { id: "C3.3", te: "సప్లయర్లు", en: "Suppliers", st: "ok", does: "కొన్నవి, బాకీలు", go: { kind: "page", to: "/business-app" } }] },
      { id: "C4", te: "ఉద్యోగులు", en: "Staff & hiring", kids: [
        { id: "C4.1", te: "ఉద్యోగం పెట్టండి", en: "Post a job", st: "ok", does: "→ B1 (అదే పేజీ)", go: { kind: "node", id: "B1" } },
        { id: "C4.2", te: "దరఖాస్తులు", en: "Applicants", st: "ok", does: "→ B2 (అదే పేజీ)", go: { kind: "node", id: "B2" } }] },
      { id: "C5", te: "వెలుగు & సర్కిల్స్", en: "Spotlight & circles", kids: [
        { id: "C5.1", te: "నేటి వెలుగు", en: "Today's spotlight", st: "build", does: "రోజుకు 10 బిజినెస్‌లు", go: soon },
        { id: "C5.2", te: "బిజినెస్ సర్కిల్స్", en: "Business circles", st: "part", does: "ఒకరినొకరు ప్రచారం", go: { kind: "page", to: "/circles" } },
        { id: "C5.3", te: "బిజినెస్ ఫెస్ట్", en: "Business fest", st: "build", does: "స్టాల్ పెట్టు", go: soon }] }] },
  ],
};

export function findNode(id: string, n: RoadNode = ROADMAP): RoadNode | null {
  if (n.id === id) return n;
  for (const k of n.kids ?? []) { const f = findNode(id, k); if (f) return f; }
  return null;
}
/** The pages from the WhatsApp start down to this one (breadcrumb and back step). */
export function pathTo(id: string, n: RoadNode = ROADMAP, trail: RoadNode[] = []): RoadNode[] | null {
  const here = [...trail, n];
  if (n.id === id) return here;
  for (const k of n.kids ?? []) { const p = pathTo(id, k, here); if (p) return p; }
  return null;
}
export const leaves = (n: RoadNode): RoadNode[] => (n.kids ? n.kids.flatMap(leaves) : [n]);
export const isUnder = (id: string, root: string): boolean => id === root || id.startsWith(root);
/** "3 / 4 ✅" for a group row: how many of its last-level pages work today. */
export function readyCount(n: RoadNode): { ok: number; all: number } {
  const L = leaves(n);
  return { ok: L.filter((x) => x.st === "ok").length, all: L.length };
}
export const STATUS_TEXT: Record<Status, Pair & { fg: string; bg: string }> = {
  ok: { te: "✅ పని చేస్తుంది", en: "Works", fg: "#0b7a62", bg: "#d8f5ec" },
  part: { te: "🟡 కొంత ఉంది", en: "Partly", fg: "#8a6200", bg: "#fff3c4" },
  build: { te: "🛠 త్వరలో", en: "Coming", fg: "#b4491f", bg: "#ffe9d6" },
};
/** Door colours: one per top-level door, used by every page under it. */
export const DOOR_COLOR: Record<string, string> = { "0": "#20343a", A: "#2f55c9", B: "#7a3fb8", C: "#d6452b" };
export const colorOf = (id: string): string => DOOR_COLOR[id[0] ?? "0"] ?? DOOR_COLOR["0"]!;
