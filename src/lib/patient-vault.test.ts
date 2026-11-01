import { describe, expect, test } from "bun:test";
import { createVaultRun, readVaultConsent, writeVaultConsent, recordMonth, writtenMonth, monthTone, vaultIdentity, uploadVault, validDocumentDate, type VaultUploadDeps, type UploadJob, type VaultRecord } from "./patient-vault";

const file = new File(["synthetic pdf"], "test.pdf", { type: "application/pdf" });
const job: UploadJob = { user: "device-a", file, kind: "prescription", title: "Prescription · upload time", date: "", consent: true, now: Date.parse("2026-11-01T05:36:00Z") };
function harness() {
  const records = new Map<string, VaultRecord>(), objects = new Set<string>(), calls: string[] = [];
  let active = true, account = job.user;
  const d: VaultUploadDeps = {
    active: () => active, authorize: async () => account,
    prepare: async f => f, find: async id => records.get(id) ?? null,
    upload: async path => { calls.push("upload"); objects.add(path); },
    insert: async row => { calls.push("insert"); records.set(row.id, { ...row, created_at: new Date(job.now).toISOString() }); },
    remove: async path => { calls.push("remove"); objects.delete(path); }, stage: () => {},
  };
  return { d, records, objects, calls, switch: () => { account = "device-b"; }, stop: () => { active = false; } };
}
describe("private vault uploads", () => {
  test("no private send without consent; selected file can start after consent", async () => {
    const h = harness(); await expect(uploadVault({ ...job, consent: false }, h.d)).rejects.toThrow("consent"); expect(h.calls).toEqual([]);
    expect(await uploadVault(job, h.d)).toBe("saved"); expect(h.records.size).toBe(1);
  });
  test("invalid MIME, empty and over 10MB rejected before storage", async () => {
    for (const f of [new File(["x"], "x.exe", { type: "application/octet-stream" }), new File([], "e.pdf", { type: "application/pdf" }), new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.pdf", { type: "application/pdf" })]) {
      const h = harness(); await expect(uploadVault({ ...job, file: f }, h.d)).rejects.toThrow("file"); expect(h.calls).toEqual([]);
    }
  });
  test("repeat selection and reload retry reuse same row, unknown document date stays null", async () => {
    const h = harness(); await uploadVault(job, h.d); expect(await uploadVault(job, h.d)).toBe("existing");
    expect(h.calls).toEqual(["upload", "insert"]); expect([...h.records.values()][0]?.record_date).toBeNull();
  });
  test("synchronous run lock stops selection/consent race and drops late unmounted results", () => {
    const g = createVaultRun(), token = g.start(); expect(token).toBe(1); expect(g.start()).toBeNull();
    if (token === null) throw Error("no token"); g.invalidate(); expect(g.accepts(token)).toBe(false); expect(g.start()).toBeNull();
  });
  test("failed storage never inserts; retry remains safe", async () => {
    const h = harness(), upload = h.d.upload; h.d.upload = async () => { throw Error("storage"); };
    await expect(uploadVault(job, h.d)).rejects.toThrow("storage"); expect(h.records.size).toBe(0);
    h.d.upload = upload; await uploadVault(job, h.d); expect(h.records.size).toBe(1);
  });
  test("DB insert failure cleans private storage; retry adds exactly one record", async () => {
    const h = harness(), insert = h.d.insert; h.d.insert = async () => { throw Error("insert"); };
    await expect(uploadVault(job, h.d)).rejects.toThrow("insert"); expect(h.objects.size).toBe(0); expect(h.records.size).toBe(0);
    h.d.insert = insert; await uploadVault(job, h.d); expect(h.records.size).toBe(1); expect(h.objects.size).toBe(1);
  });
  test("committed insert with lost response is found, never cleaned or duplicated", async () => {
    const h = harness(), insert = h.d.insert; h.d.insert = async row => { await insert(row); throw Error("network lost"); };
    expect(await uploadVault(job, h.d)).toBe("existing"); expect(h.calls).not.toContain("remove"); expect(h.objects.size).toBe(1);
  });
  test("unknown commit status fails closed without destructive cleanup", async () => {
    const h = harness(); let finds = 0; h.d.find = async () => { if (++finds > 1) throw Error("offline"); return null; }; h.d.insert = async () => { throw Error("offline"); };
    await expect(uploadVault(job, h.d)).rejects.toThrow("uncertain"); expect(h.calls).not.toContain("remove");
  });
  test("cleanup failure is explicit and retry reconciles the same file", async () => {
    const h = harness(), insert = h.d.insert; h.d.insert = async () => { throw Error("insert"); }; h.d.remove = async () => { throw Error("cleanup"); };
    await expect(uploadVault(job, h.d)).rejects.toThrow("cleanup"); h.d.insert = insert; await uploadVault(job, h.d); expect(h.records.size).toBe(1);
  });
  test("account switch after preparation prevents upload", async () => {
    const h = harness(); h.d.prepare = async f => { h.switch(); return f; }; await expect(uploadVault(job, h.d)).rejects.toThrow("scope"); expect(h.calls).toEqual([]);
  });
  test("unmount after upload prevents insert and attempts cleanup", async () => {
    const h = harness(), upload = h.d.upload; h.d.upload = async (p, f) => { await upload(p, f); h.stop(); };
    await expect(uploadVault(job, h.d)).rejects.toThrow("scope"); expect(h.calls).toEqual(["upload", "remove"]);
  });
  test("two accounts have different content-derived IDs and separate consent", async () => {
    const a = await vaultIdentity("device-a", await file.arrayBuffer()), b = await vaultIdentity("device-b", await file.arrayBuffer()); expect(a).not.toBe(b);
    const store = new Map<string, string>(), storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
    writeVaultConsent(storage, "a", true); expect(readVaultConsent(storage, "a")).toBe(true); expect(readVaultConsent(storage, "b")).toBe(false); writeVaultConsent(storage, "a", false); expect(readVaultConsent(storage, "a")).toBe(false);
  });
});
describe("honest document dates and month groups", () => {
  test("existing supplied September clinical date preserved despite November upload", () => { expect(recordMonth({ record_date: "2026-09-15", created_at: "2026-11-01T05:30:00Z" })).toEqual({ key: "2026-09", month: 9, document: true }); });
  test("undated files use explicitly uploaded month in IST, not a guessed clinical date", () => { expect(recordMonth({ record_date: null, created_at: "2026-10-31T20:00:00Z" })).toEqual({ key: "2026-11", month: 11, document: false }); });
  test("year separates identical months and is written in both languages", () => { expect(writtenMonth("2025-09", "en")).toBe("September 2025"); expect(writtenMonth("2026-09", "en")).toBe("September 2026"); expect(writtenMonth("2026-11", "te")).toContain("2026"); });
  test("September red, October blue, November charcoal semantic identities", () => { expect(monthTone(9)).toBe("september"); expect(monthTone(10)).toBe("october"); expect(monthTone(11)).toBe("november"); });
  test("invalid and future dates rejected but unknown optional date allowed", async () => { expect(validDocumentDate("2026-02-30", job.now)).toBe(false); expect(validDocumentDate("2026-11-02", job.now)).toBe(false); expect(validDocumentDate("", job.now)).toBe(true); await expect(uploadVault({ ...job, date: "2026-02-30" }, harness().d)).rejects.toThrow("date"); });
});