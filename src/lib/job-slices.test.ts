import { expect, test } from "bun:test";
import { reachAreasFor } from "./reach-home";
import { itemSearch } from "./benefit-navigation";
import { sliceGroups } from "./job-slices";

test("every role's current and planned jobs remain independently visible", () => {
  for (const role of ["chemist", "hospital", "clinic", "distributor", "patient"]) {
    const groups = sliceGroups(role);
    for (const area of reachAreasFor(role)) {
      const group = groups.find((g) => g.id === area.id)!;
      expect(group.jobs.length).toBe(area.items.length);
      area.items.forEach((item, index) => {
        expect(group.jobs[index]!.to).toBe(item.to);
        expect(group.jobs[index]!.title.te).toMatch(/[ఀ-౿]/);
        if (item.to !== "/doctors") expect(group.jobs[index]!.search).toEqual(itemSearch(area, item));
      });
    }
    const ids = groups.flatMap((g) => g.jobs.map((j) => j.id));
    expect(new Set(ids).size).toBe(ids.length);
  }
  expect(sliceGroups("unknown")).toEqual([]);
});

test("hospital basic details and department work open the selected job", () => {
  const groups = sliceGroups("hospital");
  expect(groups.find((g) => g.id === "hospital-profile")!.jobs[0]!.search).toEqual({ edit: "hospital" });
  const desk = groups.find((g) => g.id === "hospital-desk-slices")!;
  expect(desk.jobs.map((j) => j.search.tab)).toEqual(["departments", "op", "lab", "radiology", "pharmacy", "ip", "followups"]);
  expect(desk.jobs.every((j) => j.to === "/hospital-desk")).toBe(true);
  expect(sliceGroups("patient").some((g) => g.id.endsWith("-desk-slices"))).toBe(false);
});
