// Universal Business & Customer apps (owner, 9 Nov 2026): ONE Business app for every seller (roadside vendor to a
// multi-million builder, told apart by tags) and ONE Customer app for every buyer. Shared Vault database
// (schema customer_vault); a customer joins a business only by agreeing (link_business with consent). Files stay
// on people's phones (lib/phone-papers.ts); messages go from people's own WhatsApp. Text records only in the cloud.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const db = () => (supabase as unknown as SupabaseClient).schema("customer_vault");
async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
async function me(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("not_signed_in");
  return id;
}

export type Business = { id: string; name: string; logo: string | null; tags: string[]; phone: string | null; area: string | null; join_code: string | null; role: string };
export type BizCustomer = { customer_id: string; display_name: string | null; phone: string | null; joined_at: string | null };
export type Preview = { business_id: string; business_name: string; logo: string | null; tags: string[]; area: string | null };

/** Businesses I belong to (owner, admin or staff), newest first. */
export async function myBusinesses(): Promise<Business[]> {
  const uid = await me();
  const { data: rows, error } = await db().from("business_members").select("business_id, role").eq("user_id", uid);
  if (error) throw new Error(error.message);
  const roles = new Map(((rows ?? []) as { business_id: string; role: string }[]).map((r) => [r.business_id, r.role]));
  if (!roles.size) return [];
  const { data, error: e2 } = await db().from("businesses").select("id, name, logo, tags, phone, area, join_code, created_at").in("id", [...roles.keys()]).order("created_at", { ascending: false });
  if (e2) throw new Error(e2.message);
  return ((data ?? []) as (Omit<Business, "role"> & { created_at: string })[]).map((b) => ({ ...b, tags: b.tags ?? [], role: roles.get(b.id) ?? "staff" }));
}

export type Profile = { name: string; tags: string[]; logo: string | null; phone: string; area: string };
export async function createBusiness(p: Profile): Promise<string> {
  const id = await rpc<string>("create_business", { p_name: p.name.trim(), p_gstin: null });
  await saveProfile(id, p);
  return id;
}
export const saveProfile = (id: string, p: Profile) =>
  rpc<null>("set_business_profile", { p_business: id, p_name: p.name.trim(), p_tags: p.tags, p_logo: p.logo, p_phone: p.phone.trim() || null, p_area: p.area.trim() || null });
export const joinCode = (id: string) => rpc<string>("business_join_code", { p_business: id });
export const businessCustomers = (id: string) => rpc<BizCustomer[]>("business_customers", { p_business: id });

// ---- Customer side ----
export async function previewBusiness(code: string): Promise<Preview | null> {
  const rows = await rpc<Preview[]>("preview_business", { p_code: code.trim().toUpperCase() });
  return rows?.[0] ? { ...rows[0], tags: rows[0].tags ?? [] } : null;
}
export const joinBusiness = (code: string) => rpc<string>("link_business", { p_code: code.trim().toUpperCase(), p_consent: true });
export const leaveBusiness = (id: string) => rpc<null>("unlink_business", { p_business: id });
export const setMyCard = (name: string, phone: string) => rpc<null>("set_my_customer_profile", { p_name: name.trim(), p_phone: phone.trim() || null });
export async function myCard(): Promise<{ display_name: string; phone: string | null } | null> {
  const uid = await me();
  const { data, error } = await db().from("customer_profiles").select("display_name, phone").eq("user_id", uid).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as { display_name: string; phone: string | null } | null) ?? null;
}
export type Joined = { id: string; name: string; logo: string | null; tags: string[]; area: string | null; phone: string | null; joined_at: string | null };
/** Businesses I joined as a customer (active links only). */
export async function myJoinedBusinesses(): Promise<Joined[]> {
  const uid = await me();
  const { data: links, error } = await db().from("customer_links").select("business_id, consent_at").eq("customer_id", uid).eq("status", "active");
  if (error) throw new Error(error.message);
  const when = new Map(((links ?? []) as { business_id: string; consent_at: string | null }[]).map((l) => [l.business_id, l.consent_at]));
  if (!when.size) return [];
  const { data, error: e2 } = await db().from("businesses").select("id, name, logo, tags, area, phone").in("id", [...when.keys()]);
  if (e2) throw new Error(e2.message);
  return ((data ?? []) as Omit<Joined, "joined_at">[]).map((b) => ({ ...b, tags: b.tags ?? [], joined_at: when.get(b.id) ?? null }))
    .sort((a, b) => (a.joined_at ?? "") < (b.joined_at ?? "") ? 1 : -1);
}

// ---- Pure helpers (tested) ----
/** Common tags offered as one-tap chips; anything else can be typed. */
export const TAG_CHOICES = ["Kirana", "Pharmacy", "Vegetables & fruits", "Building material", "Builder", "Hardware", "Hotel", "Restaurant",
  "Garments", "Tailor", "Electronics", "Mobile repair", "Salon", "Dairy", "Bakery", "Furniture", "Clinic", "Street vendor"];
export const MAX_TAGS = 8;
export function addTag(tags: string[], raw: string): string[] {
  const t = raw.replace(/\s+/g, " ").trim().slice(0, 30);
  if (!t || tags.length >= MAX_TAGS || tags.some((x) => x.toLowerCase() === t.toLowerCase())) return tags;
  return [...tags, t];
}
export const removeTag = (tags: string[], t: string) => tags.filter((x) => x !== t);
/** A join code as typed (spaces, lower case) → the stored form. */
export const cleanCode = (s: string) => s.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 12);
/** Indian mobile for WhatsApp links: 10 digits → 91 + number. */
export function waNumber(phone: string | null | undefined): string {
  const d = String(phone ?? "").replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
}
export function joinLink(code: string, origin = "https://rx-fingertip.lovable.app") {
  return `${origin}/customer-app/join/${cleanCode(code)}`;
}
/** The invitation a business sends from its own WhatsApp (no paid messaging). */
export function inviteText(b: Pick<Business, "name">, code: string, lang: "en" | "te", origin?: string): string {
  const link = joinLink(code, origin);
  return lang === "te"
    ? `${b.name} మీ బిల్లులు, ఆఫర్లు నేరుగా మీ ఫోన్‌కు పంపడానికి Fingertip లో చేరండి.\nకోడ్: ${cleanCode(code)}\n${link}`
    : `Join ${b.name} on Fingertip to get your bills and offers on your phone.\nCode: ${cleanCode(code)}\n${link}`;
}
export const LOGO_MAX_CHARS = 8000;

/** Shrinks a picked logo to a small square image (fits the database's 8 000-character limit). */
export async function logoFromFile(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  for (const [size, q] of [[96, 0.8], [80, 0.7], [64, 0.6], [48, 0.5]] as const) {
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const ctx = c.getContext("2d")!;
    const s = Math.min(bmp.width, bmp.height);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, size, size);
    ctx.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);
    const url = c.toDataURL("image/jpeg", q);
    if (url.length <= LOGO_MAX_CHARS) { bmp.close(); return url; }
  }
  bmp.close();
  throw new Error("logo_too_big");
}

const p = (en: string, te: string) => ({ en, te });
export const bizUi = {
  businessApp: p("Fingertip Business", "Fingertip బిజినెస్"),
  customerApp: p("Fingertip Customer", "Fingertip కస్టమర్"),
  start: p("Start your business", "మీ వ్యాపారం ప్రారంభించండి"),
  name: p("Business name", "వ్యాపారం పేరు"),
  logo: p("Logo", "లోగో"),
  pickLogo: p("Choose logo", "లోగో ఎంచుకోండి"),
  tags: p("What do you sell?", "మీరు ఏమి అమ్ముతారు?"),
  addTag: p("Add", "చేర్చండి"),
  ownTag: p("Type your own", "మీరే టైప్ చేయండి"),
  phone: p("Phone (WhatsApp)", "ఫోన్ (WhatsApp)"),
  area: p("Area / town", "ప్రాంతం / ఊరు"),
  create: p("Create business", "వ్యాపారం సృష్టించండి"),
  save: p("Save", "సేవ్ చేయండి"),
  saved: p("Saved.", "సేవ్ అయింది."),
  failed: p("Could not save. Check the internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి."),
  logoBig: p("That picture is too detailed. Choose a simpler logo.", "ఆ చిత్రం చాలా పెద్దది. సాదా లోగో ఎంచుకోండి."),
  customers: p("Customers", "కస్టమర్లు"),
  orders: p("Orders & Quotes", "ఆర్డర్లు & కోట్‌లు"),
  bills: p("Bills", "బిల్లులు"),
  khata: p("Khata / Payments", "ఖాతా / చెల్లింపులు"),
  suppliers: p("Suppliers", "సరఫరాదారులు"),
  papers: p("Papers", "పత్రాలు"),
  settings: p("Settings", "సెట్టింగ్‌లు"),
  qr: p("My QR & code", "నా QR & కోడ్"),
  soon: p("Coming next", "త్వరలో"),
  joinCode: p("Join code", "చేరే కోడ్"),
  invite: p("Invite on WhatsApp", "WhatsApp లో ఆహ్వానించండి"),
  inviteNumber: p("Customer's WhatsApp number", "కస్టమర్ WhatsApp నంబర్"),
  noCustomers: p("No customers yet. Show your QR at the counter or invite on WhatsApp.", "ఇంకా కస్టమర్లు లేరు. కౌంటర్ వద్ద QR చూపండి లేదా WhatsApp లో ఆహ్వానించండి."),
  noName: p("(name not shared)", "(పేరు ఇవ్వలేదు)"),
  joinTitle: p("Join a business", "వ్యాపారంలో చేరండి"),
  enterCode: p("Business code", "వ్యాపారం కోడ్"),
  find: p("Find", "వెతకండి"),
  notFound: p("No business with that code. Check the code with the shop.", "ఆ కోడ్‌తో వ్యాపారం లేదు. షాప్‌తో కోడ్ సరిచూడండి."),
  agree: p("I agree: this business can send me bills, quotes and messages. I can leave any time.", "ఈ వ్యాపారం నాకు బిల్లులు, కోట్‌లు, సందేశాలు పంపవచ్చు. నేను ఎప్పుడైనా వదిలేయగలను."),
  join: p("Join", "చేరండి"),
  joined: p("Joined.", "చేరారు."),
  myCard: p("My name for businesses", "వ్యాపారాలకు నా పేరు"),
  yourName: p("Your name", "మీ పేరు"),
  myBusinesses: p("My businesses", "నా వ్యాపారాలు"),
  noBusinesses: p("No businesses yet. Scan a shop's QR or type its code.", "ఇంకా వ్యాపారాలు లేవు. షాప్ QR స్కాన్ చేయండి లేదా కోడ్ టైప్ చేయండి."),
  leave: p("Leave", "వదిలేయండి"),
  leaveAsk: p("Leave this business? It will stop seeing your name.", "ఈ వ్యాపారాన్ని వదిలేయాలా? మీ పేరు ఇక కనబడదు."),
  addToHome: p("📲 Add to home screen", "📲 హోమ్ స్క్రీన్‌కు చేర్చండి"),
  addHow: p("In Chrome: menu ⋮ → Add to Home screen → Add.", "Chrome లో: మెనూ ⋮ → Add to Home screen → Add."),
  switchBiz: p("Business", "వ్యాపారం"),
  newBiz: p("+ Another business", "+ మరో వ్యాపారం"),
  owner: p("owner", "యజమాని"),
};
