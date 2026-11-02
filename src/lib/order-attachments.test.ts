import { expect, test } from "bun:test";
import {
  checkOrderFile,
  cleanFileName,
  orderFileError,
  orderFilePath,
  orderFileUi,
  ORDER_FILE_MAX_BYTES,
} from "./order-attachments";

test("order file path keeps chemist, order and attachment id in the folders the storage rule checks", () => {
  expect(orderFilePath("chem", "ord", "att", "image/jpeg")).toBe("chem/ord/att.jpg");
  expect(orderFilePath("chem", "ord", "att", "application/pdf")).toBe("chem/ord/att.pdf");
});
test("only photos and documents up to 10 MB are accepted", () => {
  expect(checkOrderFile({ type: "image/jpeg", size: 1000 })).toBeNull();
  expect(checkOrderFile({ type: "application/pdf", size: ORDER_FILE_MAX_BYTES })).toBeNull();
  expect(checkOrderFile({ type: "application/x-msdownload", size: 10 })).toBe("type");
  expect(checkOrderFile({ type: "image/png", size: 0 })).toBe("size");
  expect(checkOrderFile({ type: "image/png", size: ORDER_FILE_MAX_BYTES + 1 })).toBe("size");
});
test("file names are cleaned for display and never empty", () => {
  expect(cleanFileName("C:\\Users\\x\\order 1.jpg")).toBe("order 1.jpg");
  expect(cleanFileName("a/b/\u0000bad\nname.pdf")).toBe("bad name.pdf");
  expect(cleanFileName("   ")).toBe("order");
  expect(cleanFileName("x".repeat(300)).length).toBe(120);
});
test("server errors map to clear messages", () => {
  expect(orderFileError("too_many_files")).toBe("tooMany");
  expect(orderFileError("order_closed")).toBe("closed");
  expect(orderFileError("network")).toBe("failed");
});
test("all order file labels are bilingual", () => {
  for (const label of Object.values(orderFileUi)) {
    expect(label.en.trim().length).toBeGreaterThan(0);
    expect(label.te).toMatch(/[\u0C00-\u0C7F]/);
  }
});
