// One installable app per role (owner, 3 Dec 2026: "on every role separate app"). The master app stays in the library
// for reference only. Each role has its own name, home-screen icon and manifest; opening a role screen points the
// browser at that role's manifest, so "Add to home screen" installs that role alone. Pure data (test: role-apps.test.ts).
import { THEMES, roleOf, type RoleId } from "./role-shell";

export type RoleApp = { name: string; short: string; te: string };

export const ROLE_APPS: Record<RoleId, RoleApp> = {
  driver: { name: "Bharose Driver", short: "Driver", te: "భరోసే డ్రైవర్" },
  passenger: { name: "Bharose Passenger", short: "Passenger", te: "భరోసే ప్రయాణికుడు" },
  seeker: { name: "Bharose Jobs", short: "Jobs", te: "భరోసే ఉద్యోగాలు" },
  employer: { name: "Bharose Employers", short: "Employers", te: "భరోసే ఎంప్లాయర్స్" },
  kids: { name: "Bharose Kids", short: "Kids", te: "భరోసే పిల్లలు" },
  youth: { name: "Bharose Circles", short: "Circles", te: "భరోసే సర్కిల్స్" },
  devotee: { name: "Temple Circles", short: "Temple", te: "Temple Circles" }, // owner, 8 Dec 2026 (was "AI for Sanatani", issue #593)
  parents: { name: "Bharose Family", short: "Family", te: "భరోసే కుటుంబం" },
  life: { name: "Bharose Life", short: "Life", te: "భరోసే జీవితం" },
  parentkids: { name: "Bharose Parents", short: "Parents", te: "భరోసే తల్లిదండ్రులు" },
};

export const roleManifestHref = (id: RoleId) => `/apps/role-${id}.webmanifest`;
/** The screen the installed icon opens, and the link the bot sends for this role. */
export const roleAppStart = (id: RoleId) => {
  const h = roleOf(id).home;
  return `${h}${h.includes("?") ? "&" : "?"}source=app`;
};

/** Make this tab install and read as the role's own app. Safe to call again. */
export function wearRoleApp(id: RoleId): void {
  if (typeof document === "undefined") return;
  const app = ROLE_APPS[id];
  document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.setAttribute("href", roleManifestHref(id));
  document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.setAttribute("href", `/icons/role-${id}-192.png`);
  // iPhone "Add to Home Screen" names the icon from this tag (not the manifest), so it must follow the role too.
  document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')?.setAttribute("content", app.short);
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
  meta.content = THEMES[id].band;
  document.title = app.name;
}
