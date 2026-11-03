export const OWNER_MODULES = ["chemist", "distributor", "hospital", "doctor", "patient"] as const;
export type OwnerModule = (typeof OWNER_MODULES)[number];
export function isOwnerModule(value: unknown): value is OwnerModule {
  return typeof value === "string" && (OWNER_MODULES as readonly string[]).includes(value);
}
/** UI hint only; the existing switch RPC authorizes every mutation itself. Fail closed. */
export function showOwnerSwitch(signedIn: boolean, data: unknown, error: unknown): boolean {
  return signedIn && !error && data === true;
}
export function moduleHome(role: OwnerModule): "/my-health" | "/pharmacy" { return role === "patient" ? "/my-health" : "/pharmacy"; }
export function moduleKind(role: unknown): string | null { return isOwnerModule(role) ? role === "doctor" ? "clinic" : role : null; }
export const ownerModuleUi = {
  title: { en: "Owner: switch module", te: "యజమాని: విభాగం మార్చండి" },
  menu: { en: "Owner menu", te: "యజమాని మెను" },
  choose: { en: "Module", te: "విభాగం" },
  switching: { en: "Switching…", te: "మారుస్తోంది…" },
  failed: { en: "Could not switch module. Try again.", te: "విభాగం మార్చలేకపోయాం. మళ్లీ ప్రయత్నించండి." },
};