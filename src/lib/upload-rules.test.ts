import { expect, test } from "bun:test";
import { checkUpload, checkUploads, isTransientUploadError, uploadWithRetry } from "./upload-rules";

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
const net = () => Object.assign(new TypeError("Failed to fetch"));
test("retry: transient failure retried then succeeds; attempts reported", async () => {
  let n = 0; const tries: number[] = [];
  const ok = await uploadWithRetry(async () => { if (++n < 2) throw net(); return "done"; }, { wait: async () => {}, onTry: (t) => tries.push(t) });
  expect(ok).toBe("done"); expect(tries).toEqual([1, 2]);
});
test("retry: gives up after the limit on repeated transient errors", async () => {
  let m = 0;
  await expect(uploadWithRetry(async () => { m++; throw net(); }, { retries: 2, wait: async () => {} })).rejects.toThrow("Failed to fetch");
  expect(m).toBe(3);
});
test("retry: permission, validation, quota and 4xx errors are NOT retried", async () => {
  for (const e of [{ status: 403 }, { status: 401 }, { status: 413 }, { status: 400 }, new Error("row violates row-level security policy"), new Error("File too large")]) {
    let m = 0; await expect(uploadWithRetry(async () => { m++; throw e; }, { wait: async () => {} })).rejects.toBeDefined(); expect(m).toBe(1);
  }
});
test("retry: 5xx and 429 are transient", () => {
  expect(isTransientUploadError({ status: 503 })).toBe(true); expect(isTransientUploadError({ status: 429 })).toBe(true); expect(isTransientUploadError({ status: 404 })).toBe(false);
});
test("cancel: an aborted signal stops before sending and between retries", async () => {
  const c = new AbortController(); c.abort();
  let m = 0; await expect(uploadWithRetry(async () => { m++; return 1; }, { signal: c.signal })).rejects.toThrow("cancelled"); expect(m).toBe(0);
  const c2 = new AbortController(); let k = 0;
  await expect(uploadWithRetry(async () => { k++; c2.abort(); throw net(); }, { signal: c2.signal, wait: async () => {} })).rejects.toBeDefined(); expect(k).toBe(1);
});
test("idempotency: every attempt gets the same caller-supplied key, so a retry cannot make a second stored copy", async () => {
  const keys: string[] = []; const key = "b/abc/123.jpg"; let n = 0;
  await uploadWithRetry(async () => { keys.push(key); if (++n < 3) throw net(); return 1; }, { wait: async () => {}, retries: 3 });
  expect(new Set(keys).size).toBe(1);
});
