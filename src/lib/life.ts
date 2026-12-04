// Life — Family Halls (owner, 2 Dec 2026): children, youngsters, couples, parents and grandparents live under ONE
// Life experience, separate from Sanatana AI — Temple. FingerTrips (journey safety: start, arrived, I'm safe, need help,
// location only on a tap) lives inside Life. Every tile points at a screen that already works; nothing is a stub.
import type { RoleId } from "./role-shell";

export type HallId = "children" | "youngsters" | "couples" | "parents" | "grandparents";
export type HallTile = { te: string; en: string; href: string; icon: string; big?: boolean };
export type Hall = { id: HallId; te: string; en: string; guide: string; tiles: HallTile[] };

/** Roles that now open from inside Life instead of the role switcher. */
export const LIFE_INSIDE: RoleId[] = ["kids", "youth", "parents", "parentkids"];

const TRIPS: HallTile = { te: "ఫింగర్‌ట్రిప్స్ — ప్రయాణ భద్రత", en: "FingerTrips · journey safety", href: "/family", icon: "pin", big: true };
const STORIES_TILE: HallTile = { te: "నిద్ర కథలు", en: "Bedtime stories", href: "/life/stories", icon: "book" };
const ALBUM: HallTile = { te: "కుటుంబ ఆల్బమ్", en: "Family album · this phone", href: "/personal", icon: "photo" };
const PLAY: HallTile = { te: "కలిసి ఆడదాం", en: "Play together · quiz", href: "/family/play", icon: "game" };

export const HALLS: Hall[] = [
  { id: "children", te: "పిల్లల హాల్", en: "Children", guide: "పిల్లల కోసం ఆటలు, పొడుపు కథలు. పెద్దలు అనుమతి ఇచ్చాకే.",
    tiles: [{ te: "పిల్లల ఆటలు", en: "Kids' games", href: "/kids", icon: "game", big: true }, { te: "పిల్లల క్లాసులు", en: "Classes for kids", href: "/kids?s=teachers", icon: "book" }, ALBUM] },
  { id: "youngsters", te: "యువత హాల్", en: "Youngsters", guide: "స్నేహితులతో సర్కిల్స్, ఆటలు, నేర్చుకోవడం.",
    tiles: [{ te: "సర్కిల్స్", en: "Circles", href: "/circle", icon: "friends", big: true }, { te: "ఆటలు", en: "Games", href: "/circle/games", icon: "game" }, { te: "నేర్చుకోండి", en: "Learn", href: "/learn-teach", icon: "book" }] },
  { id: "couples", te: "జంటల హాల్", en: "Couples", guide: "ఒకరికొకరు ప్రయాణ భద్రత, కలిసి ఆటలు, ఫోటోలు.",
    tiles: [TRIPS, PLAY, ALBUM] },
  { id: "parents", te: "తల్లిదండ్రుల హాల్", en: "Parents", guide: "పిల్లల ఆటల అనుమతి, ప్రయాణ భద్రత, కుటుంబ ఆల్బమ్.",
    tiles: [TRIPS, { te: "పిల్లల ఆటల నియంత్రణ", en: "Kids' controls", href: "/kids?s=parent", icon: "user" }, { te: "పిల్లల క్లాసులు", en: "Classes for kids", href: "/kids?s=teachers", icon: "book" }, STORIES_TILE, ALBUM, PLAY] },
  { id: "grandparents", te: "తాతయ్య అమ్మమ్మ హాల్", en: "Grandparents", guide: "క్షేమంగా ఉన్నానని చెప్పండి, ఫోటోలు చూడండి, అత్యవసరమైతే 112.",
    tiles: [{ te: "క్షేమంగా ఉన్నాను", en: "I'm safe · tell family", href: "/family", icon: "check", big: true }, STORIES_TILE, ALBUM, PLAY, { te: "అత్యవసరం 112", en: "Emergency 112", href: "tel:112", icon: "sos" }] },
];
export const hallOf = (id: string) => HALLS.find((h) => h.id === id) ?? null;
