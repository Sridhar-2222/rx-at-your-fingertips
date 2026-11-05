import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  update: vi.fn(),
  eq: vi.fn(),
  select: vi.fn(),
  maybeSingle: vi.fn(),
  tenant: vi.fn(),
  from: vi.fn(),
}));
vi.mock("../src/lib/access", async (original) => {
  const actual = await original<typeof import("../src/lib/access")>();
  return { ...actual, tenant: mocks.tenant };
});
import { PATCH } from "../src/app/api/businesses/[id]/[resource]/route";
const business = crypto.randomUUID(),
  record = crypto.randomUUID();
const context = {
  params: Promise.resolve({ id: business, resource: "contacts" }),
};
function request(payload: unknown, origin = "http://localhost:3000") {
  return new Request(
    `http://localhost:3000/api/businesses/${business}/contacts`,
    {
      method: "PATCH",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  const chain = {
    update: mocks.update,
    eq: mocks.eq,
    select: mocks.select,
    maybeSingle: mocks.maybeSingle,
  };
  mocks.from.mockReturnValue(chain);
  mocks.update.mockReturnValue(chain);
  mocks.eq.mockReturnValue(chain);
  mocks.select.mockReturnValue(chain);
  mocks.maybeSingle.mockResolvedValue({ data: { id: record }, error: null });
  mocks.tenant.mockResolvedValue({ client: { from: mocks.from } });
});
it("scopes updates to tenant, record and expected version while stripping injected fields", async () => {
  const response = await PATCH(
    request({
      id: record,
      version: 2,
      name: "Corrected customer",
      kind: "customer",
      business_id: crypto.randomUUID(),
      role: "owner",
    }),
    context,
  );
  expect(response.status).toBe(200);
  expect(mocks.tenant).toHaveBeenCalledWith(business, "crm");
  expect(mocks.eq.mock.calls).toEqual([
    ["business_id", business],
    ["id", record],
    ["version", 2],
  ]);
  expect(mocks.update.mock.calls[0][0]).toMatchObject({
    version: 3,
    name: "Corrected customer",
  });
  expect(mocks.update.mock.calls[0][0]).not.toHaveProperty("business_id");
  expect(mocks.update.mock.calls[0][0]).not.toHaveProperty("role");
});
it("returns a conflict if an edit no longer matches the current version", async () => {
  mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
  expect(
    (
      await PATCH(
        request({ id: record, version: 1, name: "Customer", kind: "customer" }),
        context,
      )
    ).status,
  ).toBe(409);
});
it("rejects malformed edits before issuing an update", async () => {
  expect(
    (
      await PATCH(
        request({ id: record, version: -1, name: "A", kind: "customer" }),
        context,
      )
    ).status,
  ).toBe(400);
  expect(mocks.update).not.toHaveBeenCalled();
});
it("rejects cross-origin edits before accessing the tenant", async () => {
  expect(
    (await PATCH(request({}, "https://attacker.example"), context)).status,
  ).toBe(403);
  expect(mocks.tenant).not.toHaveBeenCalled();
});
it("does not offer editing of balances or audit history", async () => {
  expect(
    (
      await PATCH(request({}), {
        params: Promise.resolve({ id: business, resource: "balances" }),
      })
    ).status,
  ).toBe(404);
  expect(mocks.tenant).not.toHaveBeenCalled();
});
