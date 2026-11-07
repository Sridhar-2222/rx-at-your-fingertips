import { pendingItems } from "./page-pending-content";
import { featureFromPath } from "./features";
export type PendingId = keyof typeof pendingItems;
export const AUDIT_URL =
  "https://github.com/Sridhar-2222/rx-at-your-fingertips/blob/5ba9f2514173e9ab5df917f1aae02e4ae791a73b/docs/handover/2026-11-02-owner-feature-audit.md";
export const pendingRoles: Record<string, readonly PendingId[]> = {
  chemist: [
    "orderFile",
    "tradeTest",
    "reader",
    "salesReader",
    "patientFiles",
    "prescription",
    "reminders",
    "allVaultButtons",
  ],
  distributor: ["tradeTest", "desktop", "importTest", "otp", "contact", "allVaultButtons"],
  patient: ["vaultTest", "prescription", "location", "reminders", "searchAi", "contact"],
  hospital: [
    "departments",
    "hospitalReports",
    "hospitalInfo",
    "feedback",
    "otp",
    "contact",
    "allVaultButtons",
  ],
  doctor: ["doctorWorkflow", "patientFiles", "otp", "contact", "allVaultButtons"],
};
const overview: readonly PendingId[] = ["orderFile", "prescription", "departments", "otp"];
export const pendingPages: Record<string, readonly PendingId[]> = {
  "/": overview,
  "/pharmacy": overview,
  "/demo": overview,
  "/dashboards": overview,
  "/orders": ["orderFile", "tradeTest", "desktop", "receiptBatch"],
  "/shortages": ["orderFile", "tradeTest"],
  "/shop-stock": ["reader", "recovery", "captureNext", "phone", "stockTest"],
  "/purchase-invoice": ["reader", "recovery", "captureNext", "phone", "stockTest"],
  "/sales-bill": ["salesReader", "recovery", "captureNext", "phone", "stockTest"],
  "/photo-batch": ["reader", "phone"],
  "/photo-check": ["reader", "stockTest"],
  "/stock-records": ["stockTest", "dateReports", "phone"],
  "/stock-moves": ["stockTest", "dateReports"],
  "/stock-review": ["stockTest", "reader", "dateReports"],
  "/stock-report": ["dateReports", "stockTest"],
  "/stock-import": ["importTest", "tradeTest"],
  "/special-drugs": ["specialWhatsapp", "specialTest", "phone"],
  "/my-health": ["vitalNative", "vitalDelivery", "vitalCamera", "vitalScan", "sleepTest",
    "vaultTest",
    "shareRecipient",
    "prescription",
    "searchAi",
    "reminders",
    "contact",
    "location",
  ],
  "/my-shops": ["otp", "contact", "location", "locationTest"],
  "/my-medicines": ["reminders", "location"],
  "/patient-orders": ["patientFiles", "reminders", "contact", "otp"],
  "/rx-reading": ["prescription", "searchAccess", "phone"],
  "/doctors": ["doctorWorkflow", "departments", "hospitalInfo", "feedback"],
  "/directory": ["hospitalInfo", "searchAi", "feedback"],
  "/directory-admin": ["hospitalInfo", "feedback"],
  "/learn": ["searchAccess", "videoTest"],
  "/shop-poster": ["otp", "contact"],
  "/welcome": ["otp", "allVaultButtons", "pilotCodes", "pilotRequests"],
  "/auth": ["otp", "pilotCodes", "pilotRequests"],
  "/reset-password": ["otp"],
  "/stock": ["reader", "stockTest", "dateReports"],
  "/stock/checklist": ["reader", "stockTest"],
  "/stock/status": ["reader", "stockTest"],
  "/about": [],
  "/contact": [],
  "/privacy": [],
  "/terms": [],
  "/delete-account": [],
};
const dashRoles: Record<string, string> = {
  "retail-chemist": "chemist",
  "hospital-chemist": "hospital",
  "hospital-admin": "hospital",
  doctor: "doctor",
  distributor: "distributor",
  patient: "patient",
};
/** Only the route pathname is used: no record, patient or account details enter this panel. */
export function pendingForPath(pathname: string): readonly PendingId[] {
  const path = pathname.split(/[?#]/, 1)[0]!.replace(/\/+$/, "") || "/";
  const role = path.match(/^\/(roles|demo|dashboards)\/([^/]+)$/);
  if (role) {
    const category = role[1] === "dashboards" ? dashRoles[role[2]!] : role[2];
    return category && Object.hasOwn(pendingRoles, category) ? pendingRoles[category]! : [];
  }
  if (/^\/join\/[^/]+$/.test(path)) return ["otp", "contact"];
  // A feature page shows what is pending on the screen it opens.
  const feature = featureFromPath(path);
  if (feature) return feature.to ? (pendingPages[feature.to] ?? []) : [];
  if (path === "/features") return [];
  return pendingPages[path] ?? [];
}
export function pendingSource(id: PendingId): string {
  const item = pendingItems[id];
  return "pr" in item
    ? `https://github.com/Sridhar-2222/rx-at-your-fingertips/pull/${item.pr}`
    : AUDIT_URL;
}

