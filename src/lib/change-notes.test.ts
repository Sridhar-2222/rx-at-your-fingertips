import { describe, expect, test } from "bun:test";
import {
  MAX_NOTES,
  MAX_NOTE_LENGTH,
  addNote,
  clearNotes,
  editFlagFromSearch,
  notesText,
  readNotes,
  removeNote,
} from "./change-notes";

function mem() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("change notes", () => {
  test("edit flag from the address", () => {
    expect(editFlagFromSearch("?edit=on")).toBe(true);
    expect(editFlagFromSearch("?a=1&edit=OFF")).toBe(false);
    expect(editFlagFromSearch("?edit=maybe")).toBe(null);
    expect(editFlagFromSearch("")).toBe(null);
  });

  test("add, read, remove, clear", () => {
    const s = mem();
    expect(readNotes(s)).toEqual([]);
    addNote(s, "/pharmacy-pack", "  Make the cards bigger ", new Date("2026-12-21T08:15:00Z"));
    addNote(s, "/pharmacy-pack", "   ");
    addNote(s, "/expiry-report", "Show the batch number");
    const n = readNotes(s);
    expect(n.length).toBe(2);
    expect(n[0].text).toBe("Make the cards bigger");
    expect(removeNote(s, 0).map((x) => x.page)).toEqual(["/expiry-report"]);
    clearNotes(s);
    expect(readNotes(s)).toEqual([]);
  });

  test("limits and bad stored data", () => {
    const s = mem();
    addNote(s, "/", "x".repeat(MAX_NOTE_LENGTH + 50));
    expect(readNotes(s)[0].text.length).toBe(MAX_NOTE_LENGTH);
    for (let i = 0; i < MAX_NOTES + 5; i++) addNote(s, "/", `n${i}`);
    const n = readNotes(s);
    expect(n.length).toBe(MAX_NOTES);
    expect(n[n.length - 1].text).toBe(`n${MAX_NOTES + 4}`);
    s.setItem("rxf-change-notes", "not json");
    expect(readNotes(s)).toEqual([]);
    s.setItem("rxf-change-notes", JSON.stringify([{ page: 1 }, { page: "/a", text: "ok", at: "2026-12-21T08:00:00Z" }]));
    expect(readNotes(s).length).toBe(1);
  });

  test("text to share groups by page", () => {
    const t = notesText([
      { page: "/pharmacy-pack", text: "A", at: "2026-12-21T08:15:00Z" },
      { page: "/expiry-report", text: "B", at: "2026-12-21T08:16:00Z" },
      { page: "/pharmacy-pack", text: "C", at: "2026-12-21T08:17:00Z" },
    ]);
    expect(t.split("\n")[0]).toBe("Changes needed in Rx Fingertip (3)");
    expect(t).toContain("Page /pharmacy-pack\n1. A (21 Dec, 1:45 pm)".replace("pm", t.includes("PM") ? "PM" : "pm"));
    expect(t.indexOf("3. B")).toBeGreaterThan(t.indexOf("2. C"));
    expect(notesText([])).toBe("");
  });
});
