import { expect, test } from "bun:test";
import {
  DOCUMENT_ACCEPT,
  DOCUMENT_TYPES,
  normalizeUpload,
  uploadMime,
  uploadExtension,
} from "./document-upload";
import { vaultFileOk } from "./modules";
import { checkBillFile, billPath } from "./orders";
import { rxFileOk, rxPath } from "./rx-reading";
import { uploadVault } from "./patient-vault";

test("PDF, Word, Excel and CSV have matching validators, picker filters and storage extensions", () => {
  for (const type of DOCUMENT_TYPES) {
    const f = { type, size: 100 };
    expect(vaultFileOk(f)).toBe(true);
    expect(checkBillFile(f)).toBeNull();
    expect(rxFileOk(f)).toBe(true);
    expect(DOCUMENT_ACCEPT).toContain(type);
    expect(uploadExtension(type)).not.toBe("bin");
    expect(billPath("dist", "order", type, "id")).toEndWith("." + uploadExtension(type));
    expect(rxPath({ businessId: null, userId: "user" }, "rx", 1, type)).toEndWith(
      "." + uploadExtension(type),
    );
  }
  for (const type of ["text/html", "application/javascript", "application/x-msdownload"]) {
    expect(vaultFileOk({ type, size: 100 })).toBe(false);
    expect(checkBillFile({ type, size: 100 })).toBe("type");
    expect(rxFileOk({ type, size: 100 })).toBe(false);
  }
  expect(vaultFileOk({ type: "application/pdf", size: 11 * 1024 * 1024 })).toBe(false);
});
test("Android files with missing/generic MIME preserve their name and exact bytes", async () => {
  for (const name of [
    "bill.PDF",
    "patient.doc",
    "patient.docx",
    "stock.xls",
    "stock.xlsx",
    "stock.csv",
  ]) {
    const original = new File(["unchanged bytes"], name, {
      type: "application/octet-stream",
      lastModified: 1234,
    });
    const fixed = normalizeUpload(original);
    expect(DOCUMENT_TYPES).toContain(fixed.type);
    expect(fixed.name).toBe(name);
    expect(fixed.lastModified).toBe(1234);
    expect(await fixed.text()).toBe(await original.text());
  }
  expect(uploadMime({ name: "invoice.pdf.exe", type: "" })).toBe("");
  expect(uploadMime({ name: "photo.jpeg", type: "image/jpg" })).toBe("image/jpeg");
  expect(uploadMime({ name: "word.docx", type: "application/zip" })).toBe(DOCUMENT_TYPES[2]);
});
test("each Office Bharose Store upload retains a real document extension and its original MIME", async () => {
  for (const type of DOCUMENT_TYPES) {
    let path = "",
      sentType = "";
    const outcome = await uploadVault(
      {
        user: "user-1",
        file: new File(["document bytes"], `test.${uploadExtension(type)}`, { type }),
        kind: "report",
        title: "Synthetic document",
        date: "",
        consent: true,
        now: Date.now(),
      },
      {
        active: () => true,
        authorize: async () => "user-1",
        prepare: async (f) => f,
        find: async () => null,
        upload: async (p, f) => {
          path = p;
          sentType = f.type;
        },
        insert: async () => {},
        remove: async () => {},
        stage: () => {},
      },
    );
    expect(outcome).toBe("saved");
    expect(path).toEndWith("." + uploadExtension(type));
    expect(sentType).toBe(type);
  }
});
