import { describe, expect, it } from "vitest";
import { batchRow, matchSaved, parseBatch } from "./reminder-batch";

const short = (s: string) => parseBatch(s).map((p) => [p.name, p.slots.join("+"), p.time ?? "", p.food ?? ""]);

describe("all medicines in one go", () => {
  it("owner's example", () => {
    expect(short("Dolo in the morning, Acitrom in the evening, Telma in the afternoon")).toEqual([
      ["dolo", "morning", "", ""], ["acitrom", "evening", "", ""], ["telma", "afternoon", "", ""],
    ]);
  });
  it("without commas, as speech comes", () => {
    expect(short("Dolo morning Acitrom evening Telma afternoon")).toEqual([
      ["dolo", "morning", "", ""], ["acitrom", "evening", "", ""], ["telma", "afternoon", "", ""],
    ]);
  });
  it("one medicine, two times", () => {
    expect(short("Dolo 650 morning and night, Telma 40 afternoon")).toEqual([
      ["dolo 650", "morning+night", "", ""], ["telma 40", "afternoon", "", ""],
    ]);
  });
  it("clock times and food", () => {
    expect(short("Acitrom 3mg at 9 pm after food, Thyronorm 7 am before food")).toEqual([
      ["acitrom 3mg", "", "21:00", "after_food"], ["thyronorm", "", "07:00", "before_food"],
    ]);
    expect(short("Dolo 8:30")).toEqual([["dolo", "", "08:30", ""]]);
  });
  it("Telugu", () => {
    expect(short("డోలో ఉదయం, టెల్మా మధ్యాహ్నం, అసిట్రామ్ రాత్రి 9 గంటలకు భోజనం తర్వాత")).toEqual([
      ["డోలో", "morning", "", ""], ["టెల్మా", "afternoon", "", ""], ["అసిట్రామ్", "", "21:00", "after_food"],
    ]);
    expect(short("షుగర్ మాత్ర పొద్దున రాత్రి")).toEqual([["షుగర్", "morning+night", "", ""]]);
  });
  it("a medicine without a time is kept (to tap a time later); same name twice merges", () => {
    expect(short("Dolo, Telma night")).toEqual([["dolo telma", "night", "", ""]]);
    expect(short("Dolo morning, Dolo night")).toEqual([["dolo", "morning+night", "", ""]]);
  });
  it("rows and matching saved medicines", () => {
    const [p] = parseBatch("Acitrom at 9 pm after food");
    expect(batchRow(p!)).toMatchObject({ name: "Acitrom", take_at: "21:00", times: ["night"], food: "after_food" });
    expect(batchRow(parseBatch("Dolo morning night")[0]!)).toMatchObject({ take_at: null, times: ["morning", "night"] });
    const saved = [{ id: "1", name: "Acitrom 3mg" }, { id: "2", name: "Dolo 650" }];
    expect(matchSaved(p!, saved)?.id).toBe("1");
    expect(matchSaved(parseBatch("Telma night")[0]!, saved)).toBeNull();
  });
});
