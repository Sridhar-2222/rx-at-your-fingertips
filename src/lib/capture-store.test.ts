import { expect, test } from "bun:test";
import { indexedDB as memoryDB } from "fake-indexeddb";
import { captureKey, wasInterrupted, saveDraftLocal, loadDraft, clearDraftLocal, DraftStoreQueue } from "./capture-store";
import { blankDetails } from "./chemist-capture";

globalThis.indexedDB = memoryDB;

test("local save reports success only after storage commits", async () => {
  const key = captureKey("commit-result", "product", "staff");
  expect(await saveDraftLocal(key, { id: "kept", details: {}, local: [], pickingAt: null })).toBe(true);
  expect((await loadDraft(key))?.id).toBe("kept");
  await clearDraftLocal(key);
});

test("blocked local storage is reported instead of promising a restored photo", async () => {
  const previous = globalThis.indexedDB;
  try {
    Object.defineProperty(globalThis, "indexedDB", { configurable: true, writable: true, value: undefined });
    expect(await saveDraftLocal("blocked-test", { id: "lost", details: {}, local: [], pickingAt: null })).toBe(false);
  } finally { globalThis.indexedDB = previous; }
});

test("a picker opened shortly before a restart counts as interrupted", () => {
  const now = 1_000_000_000;
  expect(wasInterrupted(now - 60_000, now)).toBe(true);
  expect(wasInterrupted(now - 11 * 60_000, now)).toBe(false);
  expect(wasInterrupted(null, now)).toBe(false);
});
test("drafts are kept per person, shop and operation", () => {
  expect(captureKey("b1", "product", "u1")).not.toBe(captureKey("b1", "purchase", "u1"));
  expect(captureKey("b1", "product", "u1")).not.toBe(captureKey("b2", "product", "u1"));
});

test("review corrections and uploaded photo references survive a reopen without becoming verified", async () => {
  const key = captureKey("shop-review", "product", "staff-review");
  const details = { ...blankDetails(), product_name: "TEST label corrected", batch: "STAFF-42", quantity: "7", mrp: "45" };
  const photos = [{ path: "shop-review/draft-1/front.jpg", name: "front.jpg", type: "image/jpeg", side: "front", size: 123 }];
  await saveDraftLocal(key, { id: "draft-1", details, local: [], photos, step: "details", pickingAt: null });
  const reopened = await loadDraft<typeof details>(key);
  expect(reopened?.id).toBe("draft-1");
  expect(reopened?.details).toEqual(details);
  expect(reopened?.photos).toEqual(photos);
  expect(reopened?.step).toBe("details");
  expect(reopened).not.toHaveProperty("verified");
  expect(reopened).not.toHaveProperty("aiOptIn");
  expect(await loadDraft(captureKey("other-shop", "product", "staff-review"))).toBeNull();
  expect(await loadDraft(captureKey("shop-review", "product", "other-staff"))).toBeNull();
});

test("old photo-step drafts still load without the new review fields", async () => {
  const key = captureKey("legacy", "product", "staff");
  await saveDraftLocal(key, { id: "old-draft", details: blankDetails(), local: [], pickingAt: null });
  expect((await loadDraft(key))?.id).toBe("old-draft");
});

test("save, confirmation clear, and next draft finish in order even when not awaited by UI", async () => {
  const key = captureKey("shop-ordered", "product", "staff-ordered");
  const original = saveDraftLocal(key, { id: "previous", details: blankDetails(), local: [], pickingAt: null });
  const clear = clearDraftLocal(key);
  const next = saveDraftLocal(key, { id: "next", details: blankDetails(), local: [], pickingAt: null });
  expect((await loadDraft(key))?.id).toBe("next");
  await Promise.all([original, clear, next]);
  const finalClear = clearDraftLocal(key);
  expect(await loadDraft(key)).toBeNull();
  await finalClear;
});

test("a slow draft write cannot recreate a cleared draft or block another shop", async () => {
  const queue = new DraftStoreQueue();
  let finish!: () => void;
  let saved: string | null = null;
  const gate = new Promise<void>(resolve => { finish = resolve; });
  const oldWrite = queue.run("shop-1", async () => { await gate; saved = "old"; });
  const clear = queue.run("shop-1", async () => { saved = null; });
  let otherShop = false;
  await queue.run("shop-2", async () => { otherShop = true; });
  expect(otherShop).toBe(true);
  finish();
  await Promise.all([oldWrite, clear]);
  expect(saved).toBeNull();
  await expect(queue.run("shop-1", async () => { throw new Error("quota"); })).rejects.toThrow("quota");
  await queue.run("shop-1", async () => { saved = "recovered"; });
  expect(saved).toBe("recovered");
});
