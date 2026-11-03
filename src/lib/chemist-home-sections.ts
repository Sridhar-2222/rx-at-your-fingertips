import type { Task, TaskPath } from "./role-home";

type T = { en: string; te: string };
export type ChemistSectionKey = "capture" | "stock" | "shortages" | "bills" | "other";
export type ChemistTaskGroup = { key: ChemistSectionKey; title: T; tasks: Task[] };

const sectionTitle: Record<ChemistSectionKey, T> = {
  capture: { en: "Capture", te: "క్యాప్చర్" },
  stock: { en: "Stock & alerts", te: "స్టాక్ & హెచ్చరికలు" },
  shortages: { en: "Shortages & orders", te: "కొరతలు & ఆర్డర్లు" },
  bills: { en: "Bills & ledger", te: "బిల్లులు & లెడ్జర్" },
  other: { en: "Other tools", te: "ఇతర సాధనాలు" },
};

export const chemistHomeUi = {
  ...sectionTitle,
  account: { en: "Account & team", te: "ఖాతా & బృందం" },
  team: { en: "Team management", te: "బృంద నిర్వహణ" },
} satisfies Record<string, T>;

function groupFor(path: TaskPath): ChemistSectionKey {
  switch (path) {
    case "/shop-stock":
    case "/purchase-invoice":
    case "/sales-bill":
      return "capture";
    case "/stock-records":
    case "/stock-review":
    case "/special-drugs":
      return "stock";
    case "/shortages":
    case "/orders":
      return "shortages";
    case "/stock-moves":
      return "bills";
    default:
      return "other";
  }
}

const ORDER: ChemistSectionKey[] = ["capture", "stock", "shortages", "bills", "other"];

/** Groups existing chemist tasks without dropping or duplicating a route. */
export function groupChemistTasks(tasks: Task[]): ChemistTaskGroup[] {
  const grouped: Record<ChemistSectionKey, Task[]> = {
    capture: [],
    stock: [],
    shortages: [],
    bills: [],
    other: [],
  };
  for (const task of tasks) grouped[groupFor(task.to)].push(task);
  return ORDER.filter((key) => grouped[key].length > 0).map((key) => ({
    key,
    title: sectionTitle[key],
    tasks: grouped[key],
  }));
}
