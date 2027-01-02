import "fake-indexeddb/auto";
import { expect, test } from "bun:test";
import { dropFile, keepFile, loadFile } from "./tech-book-files";

test("originals: kept whole per document, missing stays missing, removing one leaves the others", async () => {
  await keepFile("a", new Blob(["bill A"], { type: "image/jpeg" }));
  await keepFile("b", new Blob(["bill B"], { type: "application/pdf" }));
  const a = await loadFile("a");
  expect(await a!.text()).toBe("bill A");
  expect(a!.type).toBe("image/jpeg");
  expect(await loadFile("old-doc")).toBeUndefined();
  await dropFile("a");
  expect(await loadFile("a")).toBeUndefined();
  expect(await (await loadFile("b"))!.text()).toBe("bill B");
});
