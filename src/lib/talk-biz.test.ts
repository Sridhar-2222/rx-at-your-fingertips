import { describe, expect, test } from "bun:test";
import { answer } from "./talk-desk";
import { checkCallback, deskFromKb } from "./talk-biz";

const kb = [
  { topic: "hours", title: "Timings", body: "Doctors 12 AM to 10 PM", keywords: [] },
  { topic: "price", title: "Fee", body: "Consultation 500 rupees", keywords: [] },
  { topic: "service", title: "Lab", body: "Lab is open daily", keywords: ["lab", "test"] },
];
const d = deskFromKb("surya", { name: "Surya Hospital", kind: "hospital", kb });

describe("business talk desk", () => {
  test("answers only from saved text", () => {
    expect(answer(d, "feez entha")?.say.en).toBe("Consultation 500 rupees");
    expect(answer(d, "సమయాలు")?.say.te).toBe("Doctors 12 AM to 10 PM");
    expect(answer(d, "do you have a lab")?.say.en).toBe("Lab is open daily");
    expect(answer(d, "parking")).toBeNull();
  });
  test("emergency and medicine words never get a guess", () => {
    expect(answer(d, "chest pain")?.id).toBe("emergency");
    expect(answer(d, "which tablet")?.id).toBe("health");
  });
  test("callback needs a name and a 10-digit Indian number, refuses health words", () => {
    expect(checkCallback("Ravi", "Karimnagar", "98480 12345")).toEqual({ ok: true, name: "Ravi", address: "Karimnagar", phone: "9848012345" });
    expect(checkCallback("Ravi", "", "+91 9848012345").ok).toBe(true);
    expect(checkCallback("R", "", "9848012345")).toEqual({ ok: false, why: "name" });
    expect(checkCallback("Ravi", "", "12345")).toEqual({ ok: false, why: "number" });
    expect(checkCallback("Ravi", "need tablet", "9848012345")).toEqual({ ok: false, why: "health" });
  });
});
