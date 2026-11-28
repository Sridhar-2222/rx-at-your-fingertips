import { describe, expect, test } from "bun:test";
import { appPointerText } from "./app-pointer";

describe("appPointerText", () => {
  test("points to the app and names no medicine", () => {
    const t = appPointerText("en", "Prescription ready", "token 12", "https://app.example/", "/my-records");
    expect(t).toBe("Prescription ready · token 12\nOpen it in the Fingertip app: https://app.example/my-records");
    expect(t).not.toMatch(/mg|tablet|dolo|metformin|\d+ ?x|days/i);
  });
  test("Telugu version and no reference", () => {
    const t = appPointerText("te", "ప్రిస్క్రిప్షన్ సిద్ధం", null, "https://app.example", "/my-records");
    expect(t.split("\n")[0]).toBe("ప్రిస్క్రిప్షన్ సిద్ధం");
    expect(t).toContain("https://app.example/my-records");
  });
});
