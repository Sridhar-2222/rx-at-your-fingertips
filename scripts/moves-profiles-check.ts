// Checks stock movements (purchase/sale/correction) and doctor/hospital profiles with temporary accounts, then removes them.
import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL!, anon = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY!;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const pw = "Test-" + crypto.randomUUID();
const users: string[] = []; const biz: string[] = [];
const mk = async (tag: string) => {
  const email = `rxf-test-${tag}-${Date.now()}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true });
  if (error) throw error;
  users.push(data.user.id);
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: pw }); if (s.error) throw s.error;
  return { id: data.user.id, c };
};
let fails = 0;
const ok = (name: string, cond: boolean) => { if (!cond) fails++; console.log(cond ? "PASS" : "FAIL", name); };
const anonC = createClient(url, anon, { auth: { persistSession: false } });
const A = await mk("movA"), B = await mk("movB");
const today = new Date().toISOString().slice(0, 10);
try {
  const shop = async (owner: string) => { const { data } = await admin.from("businesses").insert({ kind: "chemist", legal_name: `ZZ Test mv ${crypto.randomUUID().slice(0, 6)}` }).select("id").single(); biz.push(data!.id); await admin.from("business_members").insert({ business_id: data!.id, user_id: owner, role: "owner" }); return data!.id as string; };
  const sa = await shop(A.id); await shop(B.id);
  const { data: e } = await A.c.from("shop_stock_entries").insert({ business_id: sa, product_name: "TEST Dolo 650", quantity: 10, entered_by: A.id }).select("id").single();
  const mv = (c: typeof A.c, kind: string, qty: number, inv: string | null = null) => c.rpc("record_stock_movement", { p_entry: e!.id, p_kind: kind, p_qty: qty, p_rate: 20, p_invoice: inv as string, p_party: "", p_on: today });
  ok("purchase adds 5 → 15", (await mv(A.c, "purchase", 5, "INV-1")).data === 15);
  ok("sale of 4 → 11", (await mv(A.c, "sale", 4)).data === 11);
  ok("sale above stock rejected", !!(await mv(A.c, "sale", 50)).error);
  ok("negative sale rejected", !!(await mv(A.c, "sale", -1)).error);
  ok("correction −1 → 10", (await mv(A.c, "adjust", -1)).data === 10);
  ok("future date rejected", !!(await A.c.rpc("record_stock_movement", { p_entry: e!.id, p_kind: "sale", p_qty: 1, p_rate: 1, p_invoice: "", p_party: "", p_on: "2099-01-01" })).error);
  ok("read-after-write: stock item shows 10", ((await A.c.from("shop_stock_entries").select("quantity").eq("id", e!.id).single()).data?.quantity) === 10);
  const h = (await A.c.from("stock_movements").select("kind, qty_after").eq("entry_id", e!.id)).data ?? [];
  ok("history has 3 entries", h.length === 3);
  ok("other shop cannot record movement", !!(await mv(B.c, "sale", 1)).error);
  ok("other shop sees no history", ((await B.c.from("stock_movements").select("id")).data ?? []).length === 0);
  ok("anonymous sees no history", ((await anonC.from("stock_movements").select("id")).data ?? []).length === 0);
  ok("anonymous cannot record", !!(await anonC.rpc("record_stock_movement", { p_entry: e!.id, p_kind: "sale", p_qty: 1, p_rate: 1, p_invoice: "", p_party: "", p_on: today })).error);
  ok("history cannot be deleted", ((await A.c.from("stock_movements").delete().eq("entry_id", e!.id).select("id")).data ?? []).length === 0);
  ok("history cannot be edited", !!(await A.c.from("stock_movements").update({ qty: 999 }).eq("entry_id", e!.id)).error || ((await A.c.from("stock_movements").select("qty").eq("qty", 999)).data ?? []).length === 0);
  ok("audit log written", ((await admin.from("audit_logs").select("id").eq("business_id", sa).eq("entity_type", "stock_movement")).data ?? []).length === 3);

  // Profiles
  const p = { kind: "doctor", name: "TEST Dr Example", town: "Warangal", district: "Hanamkonda", phone: "+91 90000 00000", published: false };
  ok("user creates own draft profile", !(await A.c.from("care_profiles").insert({ ...p, owner_id: A.id })).error);
  ok("cannot create profile for someone else", !!(await A.c.from("care_profiles").insert({ ...p, kind: "hospital", owner_id: B.id })).error);
  ok("bad phone rejected", !!(await B.c.from("care_profiles").insert({ ...p, owner_id: B.id, phone: "call me" })).error);
  ok("cannot self-verify on create", ((await B.c.from("care_profiles").insert({ ...p, owner_id: B.id, verification_status: "verified" }).select("verification_status").single()).data?.verification_status) === "unverified");
  ok("draft hidden from public", ((await anonC.from("care_profiles").select("id").eq("owner_id", A.id)).data ?? []).length === 0);
  ok("cannot self-verify on edit", ((await A.c.from("care_profiles").update({ verification_status: "verified", published: true }).eq("owner_id", A.id).select("verification_status, published").single()).data?.verification_status) === "unverified");
  ok("read-after-write: published visible to public", ((await anonC.from("care_profiles").select("name").eq("owner_id", A.id)).data ?? [])[0]?.name === p.name);
  ok("other user cannot edit it", ((await B.c.from("care_profiles").update({ name: "Hacked" }).eq("owner_id", A.id).select("id")).data ?? []).length === 0);
  ok("other user cannot delete it", ((await B.c.from("care_profiles").delete().eq("owner_id", A.id).select("id")).data ?? []).length === 0);
  ok("anonymous cannot create", !!(await anonC.from("care_profiles").insert({ ...p, owner_id: A.id })).error);
} finally {
  await admin.from("care_profiles").delete().in("owner_id", users);
  await admin.from("stock_movements").delete().in("business_id", biz);
  await admin.from("shop_stock_entries").delete().in("business_id", biz);
  await admin.from("audit_logs").delete().in("business_id", biz);
  await admin.from("business_members").delete().in("business_id", biz);
  await admin.from("businesses").delete().in("id", biz);
  for (const u of users) await admin.auth.admin.deleteUser(u);
}
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
