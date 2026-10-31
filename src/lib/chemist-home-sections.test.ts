import { expect, test } from "bun:test";
import { groupChemistTasks, chemistHomeUi } from "./chemist-home-sections";
import { tasksFor } from "./role-home";

test("chemist tasks are grouped into the four daily sections and other tools", () => {
  const groups = groupChemistTasks(tasksFor("chemist"));
  expect(groups.map((group) => group.key)).toEqual([
    "capture",
    "stock",
    "shortages",
    "bills",
    "other",
  ]);
  expect(groups.slice(0, 4).map((group) => group.title.en)).toEqual([
    "Capture",
    "Stock & alerts",
    "Shortages & orders",
    "Bills & ledger",
  ]);
  const groupedPaths = groups.flatMap((group) => group.tasks.map((task) => task.to));
  expect([...groupedPaths].sort()).toEqual(
    tasksFor("chemist")
      .map((task) => task.to)
      .sort(),
  );
  expect(new Set(groupedPaths).size).toBe(groupedPaths.length);
});

test("all chemist section, account and team labels include Telugu", () => {
  for (const value of Object.values(chemistHomeUi)) {
    expect(value.te.trim()).not.toBe("");
    expect(value.te).not.toBe(value.en);
  }
});
