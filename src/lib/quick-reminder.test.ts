import { describe, expect, it } from "vitest";
import { blank, minus, savedSay, summary, toRow } from "./quick-reminder";

describe("quick reminder", () => {
  it("two taps: only a time is needed", () => {
    expect(toRow({ ...blank(), time: "21:00" }, "en")).toEqual({
      name: "Medicine", take_at: "21:00", remind_at: null, repeat: "daily", weekday: null, remind_note: null, times: ["night"],
    });
    expect(toRow({ ...blank(), time: "21:00" }, "te")?.name).toBe("మందు");
  });
  it("no time, nothing to save", () => {
    expect(toRow({ ...blank(), name: "Acitrom" }, "en")).toBeNull();
    expect(toRow({ ...blank(), time: "25:00" }, "en")).toBeNull();
  });
  it("optional extras are used only when given", () => {
    const r = toRow({ name: " Acitrom 3mg ", time: "21:00", earlier: 10, weekday: 0, note: "  After dinner " }, "en")!;
    expect(r).toMatchObject({ name: "Acitrom 3mg", take_at: "21:00", remind_at: "20:50", repeat: "weekly", weekday: 0, remind_note: "After dinner" });
  });
  it("earlier wraps past midnight", () => {
    expect(minus("00:05", 10)).toBe("23:55");
    expect(minus("08:30", 30)).toBe("08:00");
  });
  it("summaries", () => {
    expect(summary({ name: "A", take_at: "21:00:00", repeat: "daily" }, "en")).toBe("9:00 PM · every day");
    expect(summary({ name: "A", take_at: "21:00", remind_at: "20:50", repeat: "weekly", weekday: 0 }, "te")).toBe("రాత్రి 9:00 · ప్రతి ఆది · 🔔 రాత్రి 8:50");
    expect(summary({ name: "A" }, "en")).toBeNull();
    expect(savedSay(toRow({ ...blank(), name: "Acitrom", time: "08:00" }, "en")!, "en")).toBe("Acitrom: 8:00 AM · every day. Reminder set.");
  });
});
