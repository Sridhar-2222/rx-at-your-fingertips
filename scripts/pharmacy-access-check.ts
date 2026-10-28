import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL!, anon = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY!;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const pw = "Test-" + crypto.randomUUID();
const mk = async (tag: string) => {
  const email = `rxf-test-${tag}-${Date.now()}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true });
  if (error) throw error;
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: pw }); if (s.error) throw s.error;
  return { id: data.user.id, email, c };
};
const ok = (name: string, cond: boolean) => console.log(cond ? "PASS" : "FAIL", name);
const A = await mk("owner"), B = await mk("other");
const { data: mega } = await admin.from("businesses").select("id").eq("legal_name", "Mega Pharmacy").single();
const biz = mega!.id;
try {
  ok("profile auto-created", !!(await admin.from("profiles").select("user_id").eq("user_id", B.id).maybeSingle()).data);
  ok("outsider sees no Mega business", ((await B.c.from("businesses").select("id").eq("id", biz)).data ?? []).length === 0);
  await admin.from("business_members").insert({ business_id: biz, user_id: A.id, role: "owner" });
  ok("outsider sees no staff list", ((await B.c.rpc("list_business_staff", { p_business: biz })).data ?? []).length === 0);
  ok("outsider cannot add self", !!(await B.c.rpc("add_business_member", { p_business: biz, p_email: B.email, p_role: "admin" })).error);
  ok("outsider cannot read other profile", ((await B.c.from("profiles").select("*").eq("user_id", A.id)).data ?? []).length === 0);
  ok("owner sees Mega", ((await A.c.from("businesses").select("id").eq("id", biz)).data ?? []).length === 1);
  ok("owner adds staff", !(await A.c.rpc("add_business_member", { p_business: biz, p_email: B.email, p_role: "staff" })).error);
  ok("staff now sees Mega", ((await B.c.from("businesses").select("id").eq("id", biz)).data ?? []).length === 1);
  ok("staff cannot promote self", !!(await B.c.rpc("set_business_member_role", { p_business: biz, p_user: B.id, p_role: "admin" })).error);
  ok("staff cannot remove owner", !!(await B.c.rpc("remove_business_member", { p_business: biz, p_user: A.id })).error);
  ok("staff cannot insert member directly", !!(await B.c.from("business_members").insert({ business_id: biz, user_id: B.id, role: "owner" })).error);
  ok("audit log written", ((await admin.from("audit_logs").select("id").eq("business_id", biz).eq("entity_id", B.id)).data ?? []).length >= 1);
  ok("owner removes staff", !(await A.c.rpc("remove_business_member", { p_business: biz, p_user: B.id })).error);
} finally {
  await admin.from("audit_logs").delete().in("actor_id", [A.id, B.id]);
  await admin.from("business_members").delete().in("user_id", [A.id, B.id]);
  for (const u of [A, B]) await admin.auth.admin.deleteUser(u.id);
  console.log("cleaned up test accounts");
}
