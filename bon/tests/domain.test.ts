import { describe, it, expect, afterEach } from "vitest";
import {
  can,
  businessSchema,
  contactSchema,
  orderSchema,
  movementSchema,
  industries,
  industryExtensions,
} from "../src/lib/domain";
import { getConfig } from "../src/lib/config";
import { detectFile } from "../src/lib/files";
describe("permissions and validation", () => {
  it("grants roles only intended actions", () => {
    expect(can("viewer", "crm")).toBe(false);
    expect(can("staff", "finance")).toBe(false);
    expect(can("manager", "staff")).toBe(false);
    expect(can("accountant", "finance")).toBe(true);
    expect(can("owner", "staff")).toBe(true);
  });
  it("has an extension configuration for every approved industry", () => {
    expect(industries).toHaveLength(12);
    for (const i of industries)
      expect(industryExtensions[i].length).toBeGreaterThan(0);
  });
  it("rejects malformed and unsafe business inputs", () => {
    expect(
      businessSchema.safeParse({ name: "A", industry: "Trading" }).success,
    ).toBe(false);
    expect(
      businessSchema.safeParse({
        name: "Acme",
        industry: "Trading",
        gstin: "invalid",
      }).success,
    ).toBe(false);
  });
  it("strips tenant and role injection from CRM payloads", () => {
    expect(
      contactSchema.parse({
        name: "Acme",
        kind: "customer",
        business_id: "other",
        role: "owner",
      }),
    ).not.toHaveProperty("business_id");
  });
  it("rejects fractional paise and invalid order relations", () => {
    expect(
      orderSchema.safeParse({
        reference: "x",
        contact_id: "other",
        kind: "sale",
        total_paise: 1.3,
      }).success,
    ).toBe(false);
  });
  it("requires nonzero, bounded inventory quantities", () => {
    expect(
      movementSchema.safeParse({
        product_id: crypto.randomUUID(),
        warehouse_id: crypto.randomUUID(),
        quantity: 0,
        reason: "Opening count",
        request_id: crypto.randomUUID(),
      }).success,
    ).toBe(false);
  });
  it("rejects disguised executable uploads", () => {
    expect(
      detectFile(new TextEncoder().encode("<script>alert(1)</script>")),
    ).toBeNull();
    expect(detectFile(new TextEncoder().encode("%PDF-1.7"))).toBe(
      "application/pdf",
    );
  });
});
describe("configuration isolation", () => {
  const previous = {
    url: process.env.BON_SUPABASE_URL,
    key: process.env.BON_SUPABASE_PUBLISHABLE_KEY,
  };
  afterEach(() => {
    if (previous.url) process.env.BON_SUPABASE_URL = previous.url;
    else delete process.env.BON_SUPABASE_URL;
    if (previous.key) process.env.BON_SUPABASE_PUBLISHABLE_KEY = previous.key;
    else delete process.env.BON_SUPABASE_PUBLISHABLE_KEY;
  });
  it("does not inherit Rx environment configuration", () => {
    delete process.env.BON_SUPABASE_URL;
    expect(getConfig()).toBeNull();
  });
  it("refuses known healthcare database and secret keys", () => {
    process.env.BON_SUPABASE_URL = "https://fsftbvchnifshndssowe.supabase.co";
    process.env.BON_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
    expect(() => getConfig()).toThrow("separate");
    process.env.BON_SUPABASE_URL = "https://bon.example.com";
    process.env.BON_SUPABASE_PUBLISHABLE_KEY = "sb_secret_test";
    expect(() => getConfig()).toThrow("publishable");
  });
});
