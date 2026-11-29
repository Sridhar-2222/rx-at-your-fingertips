// DUMMY test data for the owner menu prototype. Fake names and codes only.
// Not connected to any database. Used by wa-bizmenu-dummy.test.ts.
import type { Business } from "./wa-bizmenu-session";

export const DUMMY_BUSINESSES: Business[] = [
  {
    name: "Test Pharmacy Alpha",
    members: [
      { code: "1111", member: { kind: "owner" } },
      { code: "1112", member: { kind: "worker", n: 1 } },
      { code: "1113", member: { kind: "worker", n: 2 } },
    ],
  },
  {
    name: "Test Auto Stand Beta",
    members: [{ code: "2222", member: { kind: "owner" } }],
  },
];

export const DUMMY_APP_BASE = "https://app.example";
