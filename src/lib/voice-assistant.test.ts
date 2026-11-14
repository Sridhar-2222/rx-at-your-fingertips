import { describe, expect, test } from "bun:test";
import { VOICE_WAIT_MS, voiceChoices } from "./voice-assistant";
describe("voice assistant safety", () => {
  test("no-result deadline is eight seconds", () => expect(VOICE_WAIT_MS).toBe(8000));
  test("ambiguous saves remain separate choices", () => {
    expect(voiceChoices("yes", [{ id: "a", label: "Save draft" }, { id: "b", label: "Save product" }]).map(c => c.id)).toEqual(["a", "b"]);
  });
  test("does not dictate credentials", () => {
    expect(voiceChoices("password", [{ id: "a", label: "Password" }])).toEqual([]);
  });
  test("only returns existing page actions", () => {
    expect(voiceChoices("expiry", [{ id: "a", label: "Upload photo" }])).toEqual([]);
  });
  test("supports Telugu photo keywords", () => {
    expect(voiceChoices("ఫోటో", [{ id: "a", label: "ఫోటో తీయండి" }])[0]?.id).toBe("a");
  });
});