import { expect, test } from "bun:test";
import { checkUpload, checkUploads, uploadWithRetry } from "./upload-rules";

const f = (name: string, type: string, size = 100) => new File([new Uint8Array(size)], name, { type });
test("WhatsApp file with empty type is accepted by extension", () => {
  expect(checkUpload(f("DOC-20261210-WA0001.pdf", ""), "bill").ok).toBe(true);
  expect(checkUpload(f("IMG-1-WA0002.jpg", ""), "photo").ok).toBe(true);
});
test("octet-stream pdf is accepted for resume; exe-like refused with a bilingual reason", () => {
  expect(checkUpload(f("cv.docx", "application/octet-stream"), "resume").ok).toBe(true);
  const v = checkUpload(f("setup.exe", "application/octet-stream"), "bill");
  expect(v.ok).toBe(false);
  if (!v.ok) { expect(v.reason).toBe("type"); expect(v.message.en.length).toBeGreaterThan(5); expect(v.message.te.length).toBeGreaterThan(5); }
});
test("empty and oversize files are refused with their own reason", () => {
  const e = checkUpload(f("a.jpg", "image/jpeg", 0), "photo"); expect(!e.ok && e.reason).toBe("empty");
  const big = checkUpload(f("a.jpg", "image/jpeg", 11 * 1024 * 1024), "photo"); expect(!big.ok && big.reason).toBe("size");
});
test("a pick is split into good and bad, nothing silently dropped", () => {
  const r = checkUploads([f("a.jpg", "image/jpeg"), f("b.pdf", "application/pdf"), f("c.mp3", "audio/mpeg")], "bill");
  expect(r.good.length).toBe(2); expect(r.bad.length).toBe(1);
});
test("photo role does not take a pdf; media takes a short video", () => {
  expect(checkUpload(f("a.pdf", "application/pdf"), "photo").ok).toBe(false);
  expect(checkUpload(f("v.mp4", "video/mp4"), "media").ok).toBe(true);
});
test("retry: succeeds on the second try, gives up after retries, reports tries", async () => {
  let n = 0; const tries: number[] = [];
  const ok = await uploadWithRetry(async () => { if (++n < 2) throw new Error("net"); return "done"; }, { wait: async () => {}, onTry: (t) => tries.push(t) });
  expect(ok).toBe("done"); expect(tries).toEqual([1, 2]);
  let m = 0;
  await expect(uploadWithRetry(async () => { m++; throw new Error("down"); }, { retries: 2, wait: async () => {} })).rejects.toThrow("down");
  expect(m).toBe(3);
});
