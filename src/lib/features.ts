// One page per feature, for every role, so each part can be checked and noted on its own during the pilot.
// A feature page shows one feature, opens its existing screen (or says it is not built yet),
// lists what is still pending for that screen, and carries the owner's observation notes.
import { CHEMIST_MENUS, SCREEN_NAME, type MenuKey, type MenuPath } from "./chemist-menus";
import { tasksFor, type HomeKind } from "./role-home";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type FeatureRole = HomeKind;
export type Feature = {
  role: FeatureRole;
  id: string;
  title: T;
  hint: T | null;
  /** Existing screen this feature opens, or null when it is not built yet. */
  to: MenuPath | null;
  /** Chemist submenu the feature belongs to, so "back" returns there. */
  menu: MenuKey | null;
  menuTitle: T | null;
};

export const FEATURE_ROLES: FeatureRole[] = ["chemist", "distributor", "hospital", "clinic", "patient"];

export const roleName: Record<FeatureRole, T> = {
  chemist: p("Chemist", "కెమిస్ట్"),
  distributor: p("Distributor", "డిస్ట్రిబ్యూటర్"),
  hospital: p("Hospital", "ఆసుపత్రి"),
  clinic: p("Doctor / clinic", "డాక్టర్ / క్లినిక్"),
  patient: p("Patient", "రోగి"),
};

/** URL-safe id from an English title: "Invoice & Billing" -> "invoice-billing". */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function chemistFeatures(): Feature[] {
  return CHEMIST_MENUS.flatMap((m) =>
    m.items.map((i) => ({
      role: "chemist" as const,
      id: `${m.key}-${slug(i.title.en)}`,
      title: i.title,
      hint: null,
      to: i.to,
      menu: m.key,
      menuTitle: m.title,
    })),
  );
}

function taskFeatures(role: Exclude<FeatureRole, "chemist">): Feature[] {
  return tasksFor(role).map((x) => ({
    role,
    id: slug(x.title.en),
    title: x.title,
    hint: x.hint,
    to: x.to,
    menu: null,
    menuTitle: null,
  }));
}

const ALL: Record<FeatureRole, Feature[]> = {
  chemist: chemistFeatures(),
  distributor: taskFeatures("distributor"),
  hospital: taskFeatures("hospital"),
  clinic: taskFeatures("clinic"),
  patient: taskFeatures("patient"),
};

export function isFeatureRole(role: string | null | undefined): role is FeatureRole {
  return !!role && Object.hasOwn(ALL, role);
}

export function featuresFor(role: string | null | undefined): Feature[] {
  return isFeatureRole(role) ? ALL[role] : [];
}

export function findFeature(role: string | null | undefined, id: string | null | undefined): Feature | null {
  return featuresFor(role).find((f) => f.id === id) ?? null;
}

/** Path of a feature page. */
export function featurePath(f: Pick<Feature, "role" | "id">): string {
  return `/feature/${f.role}/${f.id}`;
}

/** The feature behind a pathname like /feature/chemist/stock-current-stock, if any. */
export function featureFromPath(pathname: string): Feature | null {
  const m = pathname.match(/^\/feature\/([a-z]+)\/([a-z0-9-]+)\/?$/);
  return m ? findFeature(m[1], m[2]) : null;
}

/** The chemist feature for one submenu item. */
export function chemistFeatureId(menu: MenuKey, title: string): string {
  return `${menu}-${slug(title)}`;
}

export function screenName(to: MenuPath): T {
  return SCREEN_NAME[to];
}

export const featureUi = {
  allTitle: p("All features", "అన్ని ఫీచర్లు"),
  allIntro: p(
    "Every feature has its own page. Open one, try it, and write what needs fixing in the notes at the bottom.",
    "ప్రతి ఫీచర్‌కు దాని స్వంత పేజీ ఉంది. ఒకటి తెరిచి, వాడి చూసి, సరిచేయాల్సినవి కింద నోట్స్‌లో రాయండి.",
  ),
  open: p("Open", "తెరవండి"),
  working: p("Screen ready", "స్క్రీన్ సిద్ధం"),
  notBuilt: p("Not built yet", "ఇంకా తయారు కాలేదు"),
  notBuiltBody: p(
    "This feature has no screen yet. Use the notes below to write what it should do, so it can be built next.",
    "ఈ ఫీచర్‌కు ఇంకా స్క్రీన్ లేదు. ఇది ఏం చేయాలో కింద నోట్స్‌లో రాయండి, తర్వాత తయారు చేయవచ్చు.",
  ),
  checkBody: p(
    "Open the screen, try this task end to end, then write corrections and problems in the notes below.",
    "స్క్రీన్ తెరిచి, ఈ పనిని మొదటి నుండి చివరి వరకు చేసి చూడండి, తర్వాత సవరణలు, సమస్యలు కింద నోట్స్‌లో రాయండి.",
  ),
  backMenu: p("Back to menu", "మెనూకు వెనక్కి"),
  dashboard: p("Dashboard", "డాష్‌బోర్డ్"),
  allLink: p("All features", "అన్ని ఫీచర్లు"),
  notFound: p("This feature page does not exist.", "ఈ ఫీచర్ పేజీ లేదు."),
  ready: p("ready", "సిద్ధం"),
};
