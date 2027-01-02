import { supabase } from "@/integrations/supabase/client";

// Trade circles (owner, 8 Dec 2026: "100 chemists, 100 distributors in one circle, both can operate on the order
// mechanism"; "enable 1 to 1 out of 1000 participants"). A circle is only a membership list: two approved members
// (one chemist, one distributor) open the ordinary one-to-one trade link in one tap, and every order after that is
// the existing pair-private order. Database rules: supabase/migrations/…_trade_circles.sql (tc_* functions; no
// table reads from the phone). Ordering stays on the page, never in WhatsApp (rule 00).

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const CIRCLE_MAX_PER_SIDE = 100;
export type CircleKind = "chemist" | "distributor";
export const isCircleKind = (k: string | null | undefined): k is CircleKind => k === "chemist" || k === "distributor";

export type Circle = { circle_id: string; name: string; area: string | null; status: string; chemists: number; distributors: number };
export type MyCircle = { circle_id: string; name: string; area: string | null; circle_status: string; status: "pending" | "active" };
export type Partner = { partner_id: string; partner_name: string; link_status: "none" | "pending" | "active" | "revoked" };
export type Member = { business_id: string; business_name: string; kind: CircleKind; licence_no: string; status: string; created_at: string };

/** Same limits as the database, checked first so the person gets a plain message. */
export function nameProblem(name: string): T | null {
  const n = name.trim();
  return n.length < 3 || n.length > 80 ? circleUi.badName : null;
}
export function licenceProblem(licence: string): T | null {
  const n = licence.trim();
  return n.length < 3 || n.length > 60 ? circleUi.badLicence : null;
}

/** What a shop can do with one partner, from the link between them. */
export function partnerAction(kind: CircleKind, link: Partner["link_status"]): "order" | "connect" | "linked" | "blocked" {
  if (link === "revoked") return "blocked";
  if (link === "active") return kind === "chemist" ? "order" : "linked";
  return "connect";
}

/** Circles this shop has not asked to join yet. */
export function openCircles(all: Circle[], mine: MyCircle[]): Circle[] {
  const have = new Set(mine.map((m) => m.circle_id));
  return all.filter((c) => c.status === "active" && !have.has(c.circle_id));
}

export const circleUi = {
  title: p("Trade circle", "ట్రేడ్ సర్కిల్"),
  what: p("Chemists and distributors of one circle order from each other. Each order stays between the two shops.", "ఒకే సర్కిల్‌లోని కెమిస్టులు, డిస్ట్రిబ్యూటర్లు ఒకరి నుంచి ఒకరు ఆర్డర్ చేస్తారు. ప్రతి ఆర్డర్ ఆ రెండు షాపుల మధ్యే ఉంటుంది."),
  notShop: p("Trade circles are for chemist shops and distributors.", "ట్రేడ్ సర్కిల్స్ కెమిస్ట్ షాపులు, డిస్ట్రిబ్యూటర్ల కోసం."),
  mine: p("My circles", "నా సర్కిల్స్"),
  none: p("You are not in a circle yet.", "మీరు ఇంకా ఏ సర్కిల్‌లో లేరు."),
  waiting: p("Waiting for approval", "ఆమోదం కోసం వేచి ఉంది"),
  paused: p("This circle is paused.", "ఈ సర్కిల్ ప్రస్తుతం ఆపబడింది."),
  open: p("Open", "తెరవండి"),
  join: p("Circles you can join", "మీరు చేరగల సర్కిల్స్"),
  noOpen: p("No other circle to join right now.", "ప్రస్తుతం చేరడానికి వేరే సర్కిల్ లేదు."),
  licence: p("Drug licence number", "డ్రగ్ లైసెన్స్ నంబర్"),
  ask: p("Ask to join", "చేరడానికి అడగండి"),
  asked: p("Request sent. The circle admin will check your licence.", "అభ్యర్థన పంపబడింది. సర్కిల్ అడ్మిన్ మీ లైసెన్స్ చూస్తారు."),
  adminOnly: p("Only the shop owner or admin can ask to join.", "షాప్ ఓనర్ లేదా అడ్మిన్ మాత్రమే చేరడానికి అడగగలరు."),
  leave: p("Leave circle", "సర్కిల్ వదిలేయండి"),
  leaveAsk: p("Leave this circle? Shops you already order from stay linked.", "ఈ సర్కిల్ వదిలేయాలా? మీరు ఇప్పటికే ఆర్డర్ చేస్తున్న షాపులు లింక్‌లోనే ఉంటాయి."),
  distributors: p("Distributors in this circle", "ఈ సర్కిల్‌లోని డిస్ట్రిబ్యూటర్లు"),
  chemists: p("Chemists in this circle", "ఈ సర్కిల్‌లోని కెమిస్టులు"),
  nobody: p("Nobody on the other side yet.", "అవతలి వైపు ఇంకా ఎవరూ లేరు."),
  order: p("Order", "ఆర్డర్"),
  connect: p("Connect", "కనెక్ట్"),
  linked: p("Linked", "లింక్ అయింది"),
  blocked: p("Not available", "అందుబాటులో లేదు"),
  search: p("Search by shop name", "షాప్ పేరుతో వెతకండి"),
  back: p("Back to my circles", "నా సర్కిల్స్‌కు తిరిగి"),
  count: p("chemists · distributors", "కెమిస్టులు · డిస్ట్రిబ్యూటర్లు"),
  // circle admin
  admin: p("Circle admin", "సర్కిల్ అడ్మిన్"),
  newName: p("New circle name", "కొత్త సర్కిల్ పేరు"),
  area: p("Town or area (optional)", "ఊరు లేదా ప్రాంతం (ఐచ్ఛికం)"),
  create: p("Create circle", "సర్కిల్ సృష్టించండి"),
  requests: p("Waiting requests", "వేచి ఉన్న అభ్యర్థనలు"),
  noRequests: p("No request is waiting.", "ఏ అభ్యర్థనా వేచి లేదు."),
  members: p("Members", "సభ్యులు"),
  approve: p("Approve", "ఆమోదించండి"),
  decline: p("Decline", "తిరస్కరించండి"),
  remove: p("Remove", "తొలగించండి"),
  pause: p("Pause circle", "సర్కిల్ ఆపండి"),
  resume: p("Resume circle", "సర్కిల్ మళ్ళీ ప్రారంభించండి"),
  checkLicence: p("Check the drug licence before approving.", "ఆమోదించే ముందు డ్రగ్ లైసెన్స్ సరిచూడండి."),
  // problems
  badName: p("The name needs 3 to 80 letters.", "పేరు 3 నుంచి 80 అక్షరాలు ఉండాలి."),
  badLicence: p("Type the drug licence number (3 to 60 letters).", "డ్రగ్ లైసెన్స్ నంబర్ టైప్ చేయండి (3 నుంచి 60 అక్షరాలు)."),
  nameTaken: p("A circle with this name already exists.", "ఈ పేరుతో సర్కిల్ ఇప్పటికే ఉంది."),
  full: p("This side of the circle is full (100).", "సర్కిల్‌లో ఈ వైపు నిండిపోయింది (100)."),
  tooMany: p("This shop is already in 5 circles.", "ఈ షాప్ ఇప్పటికే 5 సర్కిల్స్‌లో ఉంది."),
  isBlocked: p("This shop is not taking orders from you.", "ఈ షాప్ మీ నుంచి ఆర్డర్లు తీసుకోవడం లేదు."),
  notReady: p("Trade circles are not switched on yet.", "ట్రేడ్ సర్కిల్స్ ఇంకా ప్రారంభం కాలేదు."),
  failed: p("Could not do that. Try again.", "అది జరగలేదు. మళ్ళీ ప్రయత్నించండి."),
} satisfies Record<string, T>;

/** Database error -> plain message. A missing function means the database step is not applied yet. */
export function circleProblem(message: string | undefined): T {
  const m = message ?? "";
  if (/tc_[a-z_]+.*(does not exist|not find|schema cache)|PGRST202/i.test(m)) return circleUi.notReady;
  if (m.includes("name_taken")) return circleUi.nameTaken;
  if (m.includes("bad_name")) return circleUi.badName;
  if (m.includes("bad_licence")) return circleUi.badLicence;
  if (m.includes("circle_full")) return circleUi.full;
  if (m.includes("too_many")) return circleUi.tooMany;
  if (m.includes("blocked")) return circleUi.isBlocked;
  if (m.includes("not_allowed")) return circleUi.adminOnly;
  return circleUi.failed;
}

// ---------- calls (typed loosely until the generated types include tc_*) ----------
type Rpc = (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string; code?: string } | null }>;
const rpc = ((fn: string, args?: Record<string, unknown>) => (supabase.rpc as unknown as Rpc)(fn, args)) as Rpc;
async function call<R>(fn: string, args?: Record<string, unknown>): Promise<R> {
  const { data, error } = await rpc(fn, args);
  if (error) throw new Error(`${fn} ${error.code ?? ""} ${error.message}`);
  return data as R;
}
const num = (v: unknown) => Number(v ?? 0);

export const circles = {
  list: async () => (await call<Circle[]>("tc_list")).map((c) => ({ ...c, chemists: num(c.chemists), distributors: num(c.distributors) })),
  my: (business: string) => call<MyCircle[]>("tc_my", { p_business: business }),
  partners: (circle: string, business: string) => call<Partner[]>("tc_partners", { p_circle: circle, p_business: business }),
  requestJoin: (circle: string, business: string, licence: string) => call<string>("tc_request_join", { p_circle: circle, p_business: business, p_licence: licence.trim() }),
  connect: (circle: string, business: string, partner: string) => call<string>("tc_connect", { p_circle: circle, p_business: business, p_partner: partner }),
  remove: (circle: string, business: string) => call<string>("tc_remove", { p_circle: circle, p_business: business }),
  create: (name: string, area: string) => call<string>("tc_create", { p_name: name.trim(), p_area: area.trim() }),
  setStatus: (circle: string, status: "active" | "paused") => call<string>("tc_set_status", { p_circle: circle, p_status: status }),
  members: (circle: string) => call<Member[]>("tc_members", { p_circle: circle }),
  decide: (circle: string, business: string, accept: boolean) => call<string>("tc_decide", { p_circle: circle, p_business: business, p_accept: accept }),
};
