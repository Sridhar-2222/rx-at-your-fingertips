// Match pages: calls to the database functions of 20261127050000_match_skeleton (no direct table reads).
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { MxPage, Side } from "@/lib/mx";

const db = () => supabase as unknown as SupabaseClient;

export type MxMember = { id: string; code?: string | null; photo_path?: string | null; cert_path?: string | null; words?: string | null; experience?: string | null; qualification?: string | null; languages?: string | null; side: Side; name: string; about: string | null; category: string | null; area: string | null; phone: string; status: "waiting" | "approved" | "blocked"; paid_until: string | null; free_today?: boolean; created_at?: string };
export type MxMyPost = { id: string; title: string; details: string | null; category: string | null; area: string | null; pay: string | null; status: "open" | "closed"; created_at: string; applicants: number };
export type MxMyApp = { id: string; status: string; title: string; pay: string | null; area: string | null; by_name: string; by_about?: string | null; by_photo?: string | null; phone_shared?: boolean; phone: string | null; created_at: string };
export type MxMine = { me: MxMember | null; staff: boolean; posts: MxMyPost[]; applications: MxMyApp[] };
export type MxFeedPost = { id: string; title: string; details: string | null; category: string | null; area: string | null; pay: string | null; created_at: string; by_name: string; applied: string | null };
export type MxApplicant = { id: string; status: string; note: string | null; code: string | null; name: string; about: string | null; category: string | null; area: string | null; photo_path: string | null; words: string | null; experience: string | null; qualification: string | null; languages: string | null; cert_path: string | null; phone: string | null; phone_shared: boolean; free_today: boolean; created_at: string };
export type MxPerson = { id: string; code: string | null; name: string; about: string | null; category: string | null; area: string | null; photo_path: string | null; experience: string | null; qualification: string | null; languages: string | null; words: string | null; free_today: boolean };
export type MxAdmin = { counts: { waiting: number; a: number; b: number; open_posts: number; applications: number; hired: number }; members: MxMember[]; staff: { role: string; email: string }[] };
export type MxMyCard = { word: string; page_name: string; side: Side; side_label: string; status: string; code: string | null; name: string; photo_path: string | null; cert_path: string | null; experience: string | null; joined_at: string };
export type MxOwnerStats = { pages: number; people: number; employers: number; candidates: number; this_week: number; applications: number; hired: number };
export type MxMyPage = { id: string; word: string; name: string; frame: string; active: boolean; role: string };

/** Every call returns { data } or throws the database's message (shown with mxError). */
async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const r = await db().rpc(fn, args);
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export const mx = {
  page: (word: string) => call<MxPage | null>("mx_page", { p_word: word }),
  my: (page: string) => call<MxMine>("mx_my", { p_page: page }),
  feed: (page: string, q: string, category: string | null) => call<MxFeedPost[]>("mx_posts_open", { p_page: page, p_q: q, p_category: category }),
  join: (word: string, side: Side, f: { name: string; about: string; category: string; area: string; phone: string }) =>
    call<{ id: string; side: Side; status: string }>("mx_join", { p_word: word, p_side: side, p_name: f.name, p_about: f.about, p_category: f.category, p_area: f.area, p_phone: f.phone }),
  freeToday: (page: string, on: boolean) => call<null>("mx_free_today", { p_page: page, p_on: on }),
  post: (page: string, f: { title: string; details: string; category: string; area: string; pay: string }) =>
    call<string>("mx_post", { p_page: page, p_title: f.title, p_details: f.details, p_category: f.category, p_area: f.area, p_pay: f.pay }),
  closePost: (post: string, open: boolean) => call<null>("mx_close_post", { p_post: post, p_open: open }),
  apply: (post: string, note: string) => call<string>("mx_apply", { p_post: post, p_note: note }),
  setApplication: (app: string, status: string) => call<string>("mx_set_application", { p_app: app, p_status: status }),
  applicants: (post: string) => call<MxApplicant[]>("mx_applicants", { p_post: post }),
  people: (page: string, q: string, category: string | null) => call<MxPerson[]>("mx_people", { p_page: page, p_q: q, p_category: category }),
  admin: (page: string) => call<MxAdmin>("mx_admin", { p_page: page }),
  adminMember: (member: string, status: string | null, paidUntil: string | null) => call<null>("mx_admin_member", { p_member: member, p_status: status, p_paid_until: paidUntil }),
  settings: (page: string, s: Record<string, unknown>) => call<null>("mx_page_settings", { p_page: page, p_settings: s }),
  addStaff: (page: string, email: string, role: "operator" | "helper") => call<string>("mx_add_staff", { p_page: page, p_email: email, p_role: role }),
  myPages: () => call<MxMyPage[]>("mx_my_pages"),
  createPage: (f: { word: string; name: string; frame: string; a_label: string; b_label: string; categories: string[]; area: string }) =>
    call<string>("mx_create_page", { p_word: f.word, p_name: f.name, p_frame: f.frame, p_a_label: f.a_label, p_b_label: f.b_label, p_categories: f.categories, p_area: f.area }),
  myCards: () => call<MxMyCard[]>("mx_my_cards"),
  ownerStats: () => call<MxOwnerStats>("mx_owner_stats"),
  updateCard: (page: string, fields: Record<string, string | null>) => call<null>("mx_update_card", { p_page: page, p_fields: fields }),
  sharePhone: (app: string, on: boolean) => call<null>("mx_share_phone", { p_app: app, p_on: on }),
  /** Upload a photo (shrunk on the phone) or certificate into my own folder: mx-files/<page>/<member>/<kind>-<uuid>.<ext>. */
  uploadFile: async (page: string, member: string, kind: "photo" | "cert", file: File) => {
    const ext = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${page}/${member}/${kind}-${crypto.randomUUID()}.${ext}`;
    const r = await supabase.storage.from("mx-files").upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });
    if (r.error) throw new Error(r.error.message);
    return path;
  },
  /** A 10-minute link to a private file (photo or certificate) the database lets me see. */
  fileUrl: async (path: string) => (await supabase.storage.from("mx-files").createSignedUrl(path, 600)).data?.signedUrl ?? null,
  isOwner: async () => (await db().rpc("is_platform_owner")).data === true,
};
