import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { SHARE_MAX_BYTES, SHARE_TTL_MS, destinationsFor, isFresh, shareFileOk } from "./shared-files";
import { sharedUi } from "./shared-files-content";
import { safeNext } from "./auth-content";

test("a shared file is fresh for exactly one hour", () => {
  const now = 10_000_000;
  expect(isFresh(now, now)).toBe(true);
  expect(isFresh(now - SHARE_TTL_MS + 1, now)).toBe(true);
  expect(isFresh(now - SHARE_TTL_MS, now)).toBe(false);
  expect(isFresh(now + 5, now)).toBe(false);
  expect(isFresh(Number.NaN, now)).toBe(false);
});

test("only photos and supported documents up to 20 MB are accepted, including Android blank or generic types", () => {
  expect(shareFileOk({ type: "image/jpeg", name: "a.jpg", size: 100 })).toBe(true);
  expect(shareFileOk({ type: "application/pdf", name: "a.pdf", size: 100 })).toBe(true);
  expect(shareFileOk({ type: "", name: "bill.xlsx", size: 100 })).toBe(true);
  expect(shareFileOk({ type: "application/octet-stream", name: "bill.docx", size: 100 })).toBe(true);
  expect(shareFileOk({ type: "text/html", name: "a.html", size: 100 })).toBe(false);
  expect(shareFileOk({ type: "application/x-msdownload", name: "a.exe", size: 100 })).toBe(false);
  expect(shareFileOk({ type: "", name: "noextension", size: 100 })).toBe(false);
  expect(shareFileOk({ type: "image/png", name: "a.png", size: 0 })).toBe(false);
  expect(shareFileOk({ type: "image/png", name: "a.png", size: SHARE_MAX_BYTES + 1 })).toBe(false);
  expect(shareFileOk({ type: "image/png", name: "a.png", size: SHARE_MAX_BYTES })).toBe(true);
});

test("destinations exist only where the receiving page can really take the file", () => {
  expect(destinationsFor("patient").map((d) => d.to)).toEqual(["/my-health"]);
  expect(destinationsFor("chemist").map((d) => d.to)).toEqual(["/photo-batch", "/purchase-invoice", "/sales-bill"]);
  for (const role of ["distributor", "hospital", "doctor", "", null, undefined]) expect(destinationsFor(role)).toEqual([]);
  for (const d of [...destinationsFor("patient"), ...destinationsFor("chemist")]) {
    expect(d.title.en.length).toBeGreaterThan(0);
    expect(d.title.te.length).toBeGreaterThan(0);
  }
});

test("every shared-files string has English and Telugu text", () => {
  for (const value of Object.values(sharedUi)) {
    expect(value.en.trim().length).toBeGreaterThan(0);
    expect(value.te.trim().length).toBeGreaterThan(0);
  }
  expect(sharedUi.bannerMany.en).toContain("{n}");
  expect(sharedUi.bannerMany.te).toContain("{n}");
});

test("manifest declares a POST share target for files that matches the service worker route", () => {
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
  expect(manifest.share_target.action).toBe("/share-target");
  expect(manifest.share_target.method).toBe("POST");
  expect(manifest.share_target.enctype).toBe("multipart/form-data");
  const spec = manifest.share_target.params.files[0];
  expect(spec.name).toBe("files");
  for (const type of ["image/jpeg", "application/pdf", ".docx", ".xlsx", ".csv"]) expect(spec.accept).toContain(type);
  const sw = readFileSync("public/sw.js", "utf8");
  expect(sw).toContain('"/share-target"');
  expect(sw).toContain("/share-receive");
});

type Listener = (event: { request: unknown; respondWith: (p: Promise<unknown>) => void }) => void;
function loadSw(store: Record<string, unknown>[], failWith?: Error) {
  const listeners: Record<string, Listener> = {};
  const redirects: string[] = [];
  const fakeIdb = {
    open: () => {
      const req: Record<string, unknown> = { result: { objectStoreNames: { contains: () => true }, close() {}, transaction: () => {
        const tx: Record<string, unknown> = { objectStore: () => ({ add: (row: Record<string, unknown>) => { if (failWith) throw failWith; store.push(row); } }) };
        setTimeout(() => (tx.oncomplete as () => void)?.(), 0);
        return tx;
      } } };
      setTimeout(() => (req.onsuccess as () => void)?.(), 0);
      return req;
    },
  };
  const ctx = {
    self: { addEventListener: (n: string, f: Listener) => { listeners[n] = f; }, location: { origin: "https://app.test" }, skipWaiting() {}, clients: { claim() {} } },
    indexedDB: fakeIdb, caches: {}, URL, Date, Response: { redirect: (to: string, code: number) => { redirects.push(`${code} ${to}`); return { to, code }; } }, setTimeout,
  };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), ctx);
  return { listeners, redirects };
}
function post(files: { name: string; size: number; type: string }[]) {
  return { method: "POST", url: "https://app.test/share-target", formData: async () => ({ getAll: () => files }) };
}

test("service worker keeps shared files locally and redirects to the receiving page", async () => {
  const store: Record<string, unknown>[] = [];
  const { listeners, redirects } = loadSw(store);
  let answer: Promise<unknown> | undefined;
  listeners.fetch({ request: post([{ name: "a.pdf", size: 10, type: "application/pdf" }, { name: "empty.pdf", size: 0, type: "application/pdf" }, { name: "huge.pdf", size: SHARE_MAX_BYTES + 1, type: "application/pdf" }]), respondWith: (p) => { answer = p; } });
  await answer;
  expect(store.map((r) => r.name)).toEqual(["a.pdf"]);
  expect(redirects).toEqual(["303 /share-receive?status=ok"]);
});

test("service worker reports when nothing usable was shared or storage fails, and leaves other POSTs alone", async () => {
  const none = loadSw([]);
  let answer: Promise<unknown> | undefined;
  none.listeners.fetch({ request: post([{ name: "huge.pdf", size: SHARE_MAX_BYTES + 1, type: "application/pdf" }]), respondWith: (p) => { answer = p; } });
  await answer;
  expect(none.redirects).toEqual(["303 /share-receive?status=none"]);

  const broken = loadSw([], new Error("quota"));
  answer = undefined;
  broken.listeners.fetch({ request: post([{ name: "a.pdf", size: 10, type: "application/pdf" }]), respondWith: (p) => { answer = p; } });
  await answer;
  expect(broken.redirects).toEqual(["303 /share-receive?status=failed"]);

  let responded = false;
  none.listeners.fetch({ request: { method: "POST", url: "https://app.test/api/other" }, respondWith: () => { responded = true; } });
  expect(responded).toBe(false);
});

test("a signed-out person who shares a file comes back to the receiving page after sign-in", () => {
  expect(safeNext("/share-receive")).toBe("/share-receive");
  expect(safeNext("/share-receive?status=ok")).toBeUndefined();
  expect(safeNext("https://evil.example/share-receive")).toBeUndefined();
});

test("service worker still installs when the offline page is missing on the host", async () => {
  const added: string[] = [];
  const cache = { add: async (url: string) => { if (url === "/offline" || url === "/offline.html") throw new Error("404"); added.push(url); } };
  let skipped = false;
  const listeners: Record<string, (e: { waitUntil: (p: Promise<unknown>) => void }) => void> = {};
  const ctx = {
    self: { addEventListener: (n: string, f: (e: { waitUntil: (p: Promise<unknown>) => void }) => void) => { listeners[n] = f; }, location: { origin: "https://app.test" }, skipWaiting() { skipped = true; }, clients: { claim() {} } },
    caches: { open: async () => cache, match: async () => undefined, keys: async () => [], delete: async () => true },
    URL, Date, Response, indexedDB: {}, setTimeout,
  };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), ctx);
  let done: Promise<unknown> | undefined;
  listeners.install({ waitUntil: (p) => { done = p; } });
  await done;
  expect(skipped).toBe(true);
  expect(added).toContain("/manifest.webmanifest");
});

test("service worker keeps up to 100 shared photos (Google Photos, WhatsApp, Gallery, Files) for batch photos", async () => {
  const store: Record<string, unknown>[] = [];
  const { listeners, redirects } = loadSw(store);
  let answer: Promise<unknown> | undefined;
  const photos = Array.from({ length: 120 }, (_, i) => ({ name: `IMG_${i}.jpg`, size: 3 * 1024 * 1024, type: "image/jpeg" }));
  listeners.fetch({ request: post(photos), respondWith: (p) => { answer = p; } });
  await answer;
  expect(store.length).toBe(100);
  expect(redirects).toEqual(["303 /share-receive?status=ok"]);
});
