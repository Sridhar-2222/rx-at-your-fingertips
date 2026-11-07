import { expect, test } from "bun:test";
import { CHATGPT_OBSERVATIONS_URL, LOVABLE_OBSERVATIONS_URL, formatObservations, isObservationShareCancelled, observationDate, observationsKey, readObservations, saveObservation, showsObservations } from "./owner-observations";
const storage = () => { const values = new Map<string, string>(); return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } }; };
const now = new Date("2026-11-01T00:00:00Z");
test("per-page notes update in place and reload in their namespace", () => {
  const s = storage();
  saveObservation(s, "a", "/my-health?token=private", "first", now);
  saveObservation(s, "a", "/my-shops", "second", now);
  saveObservation(s, "a", "/my-health", "updated", new Date("2026-11-01T01:00:00Z"));
  expect(readObservations(s, "a").map(n => [n.path, n.text])).toEqual([["/my-health", "updated"], ["/my-shops", "second"]]);
});
test("accounts and guests never read one another's notes", () => {
  const s = storage(); saveObservation(s, "a", "/demo", "account", now); saveObservation(s, null, "/demo", "guest", now);
  expect(readObservations(s, "b")).toEqual([]); expect(readObservations(s, null)[0]?.text).toBe("guest"); expect(readObservations(s, "a")[0]?.text).toBe("account");
  expect(observationsKey("guest")).not.toBe(observationsKey(null));
});
test("denied or silently discarded storage never reports saved", () => {
  expect(() => saveObservation({ getItem: () => null, setItem: () => { throw new Error("denied"); } }, null, "/demo", "note", now)).toThrow("denied");
  expect(() => saveObservation({ getItem: () => null, setItem: () => {} }, null, "/demo", "note", now)).toThrow("not_saved");
});
test("export contains only manual note, pathname and IST timestamp", () => {
  const s = storage(); const notes = saveObservation(s, "private-account", "/my-health?access_token=secret#private", "Owner typed this", now);
  const text = formatObservations(notes, "en"); expect(text).toContain("/my-health\n"); expect(text).toContain("1 November 2026"); expect(text).toContain("5:30:00"); expect(text).toContain("IST\nOwner typed this");
  expect(text).not.toContain("access_token"); expect(text).not.toContain("private-account"); expect(text).not.toContain("#private");
});
test("IST date follows midnight in India and Telugu formatting", () => {
  expect(observationDate("2026-10-31T20:00:00Z", "en")).toContain("1 November 2026");
  expect(observationDate(now.toISOString(), "te")).toContain("2026");
});
test("all demo roles and pilot task pages included; auth callbacks and printing excluded", () => {
  for (const path of ["/demo", "/demo/chemist", "/demo/distributor", "/demo/patient", "/demo/hospital", "/demo/doctor", "/my-health", "/my-shops", "/shop-stock", "/orders", "/roles/patient", "/dashboards/chemist"]) expect(showsObservations(path)).toBe(true);
  for (const path of ["/auth", "/reset-password", "/api/public/callback", "/shop-poster", "/join/SECRET", "/privacy"]) expect(showsObservations(path)).toBe(false);
});
test("share cancellation is terminal without deleting saved text", () => {
  const s = storage();saveObservation(s, null, "/demo", "keep", now);const e = new Error("cancelled");e.name = "AbortError";
  expect(isObservationShareCancelled(e)).toBe(true); expect(isObservationShareCancelled(new Error("failed"))).toBe(false); expect(readObservations(s, null)[0]?.text).toBe("keep");
});
test("handoffs use exact existing project and ChatGPT URLs, without invented prompt parameters", () => {
  expect(LOVABLE_OBSERVATIONS_URL).toBe("https://lovable.dev/projects/f3e49536-7326-4203-921e-1eb222f08bb1"); expect(CHATGPT_OBSERVATIONS_URL).toBe("https://chatgpt.com/");
});
test("the change-request box also shows on the photo pages", () => {
  for (const path of ["/photo-batch", "/photo-check", "/photo-review"]) expect(showsObservations(path)).toBe(true);
});
