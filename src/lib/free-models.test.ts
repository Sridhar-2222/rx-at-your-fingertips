import { describe, expect, test } from "bun:test";
import { freeModels } from "./gemma.server";

describe("free model order", () => {
  test("Gemini Flash first, Gemma last", () => {
    expect(freeModels(undefined)).toEqual(["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemma-4-31b-it"]);
  });
  test("override goes first without duplicates", () => {
    expect(freeModels("gemma-4-31b-it")).toEqual(["gemma-4-31b-it", "gemini-3.8-flash", "gemini-3.5-flash-lite"]);
  });
});
