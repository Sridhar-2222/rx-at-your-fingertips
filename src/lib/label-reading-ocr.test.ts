import { expect, test } from "bun:test";
import { parseLabel } from "./label-reading";
import { sniffMime, normalizeUploadsAsync } from "./document-upload";

// Texts as Tesseract really returns them from pack photos (spaces before colons, "No." with a dot, ISO months).
test("reads batch, expiry and MRP from common pack layouts", () => {
  expect(parseLabel("B.No. : CA260609E\nMFG: 06/2025 EXP: 05/2027\nM.R.P. Rs. 899.00")).toMatchObject({ batch: "CA260609E", expiry_date: "2027-05-31", mrp: 899 });
  expect(parseLabel("Batch No.: ABC123 Mfg.Date 03/2025 Exp.Date 02/2027 MRP Rs.45.50 10 Tablets")).toMatchObject({ batch: "ABC123", expiry_date: "2027-02-28", mrp: 45.5, pack: "10 Tablets" });
  expect(parseLabel("BN: XY12345 Expiry Date: 12-2026 MRP: Rs 85/-")).toMatchObject({ batch: "XY12345", expiry_date: "2026-12-31", mrp: 85 });
  expect(parseLabel("Lot 8841B EXP 2027-03 MRP INR 250")).toMatchObject({ batch: "8841B", expiry_date: "2027-03-31", mrp: 250 });
});
test("does not take a label word as the batch", () => {
  expect(parseLabel("Batch No. Mfg 06/2025 Exp 05/2027").batch).toBeNull();
});
test("sniffs real file types from the first bytes", () => {
  expect(sniffMime(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("image/jpeg");
  expect(sniffMime(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))).toBe("image/png");
  expect(sniffMime(new TextEncoder().encode("\0\0\0\x18ftypheic"))).toBe("image/heic");
  expect(sniffMime(new TextEncoder().encode("hello world!"))).toBeNull();
});
test("a photo with no type and no extension is accepted by its content", async () => {
  const jpeg = new File([Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8])], "image:1000012345", { type: "" });
  const [out] = await normalizeUploadsAsync([jpeg]);
  expect(out!.type).toBe("image/jpeg");
});
