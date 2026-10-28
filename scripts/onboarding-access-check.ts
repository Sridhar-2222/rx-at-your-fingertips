import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL!, anon = process.env.SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const ok = (n: string, c: boolean) => console.log(c ? "PASS" : "FAIL", n);
const pw = "Test-" + crypto.randomUUID();
const ids: string[] = []; const bizIds: string[] = [];
const mk = async (tag: string) => {
  const email = `rxf-test-${tag}-${Date.now()}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true }); if (error) throw error;
  ids.push(data.user.id);
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: pw }); ok(`${tag} can sign in`, !s.error);
  return { id: data.user.id, c };
};
const { data: mega } = await admin.from("businesses").select("id").eq("legal_name", "Mega Pharmacy").single();
const megaOwnersBefore = (await admin.from("business_members").select("user_id").eq("business_id", mega!.id)).data!.length;
try {
  const D = await mk("dist"), P = await mk("patient");
  ok("set own account type", !(await D.c.from("profiles").update({ account_type: "distributor" }).eq("user_id", D.id)).error);
  ok("invalid account type rejected", !!(await P.c.from("profiles").update({ account_type: "admin" }).eq("user_id", P.id)).error);
  const w = await D.c.rpc("create_my_workspace", { p_kind: "distributor", p_name: "Test Dist " + Date.now() });
  ok("create own workspace", !w.error && !!w.data); if (w.data) bizIds.push(w.data as string);
  ok("creator is owner", (await D.c.from("business_members").select("role").eq("business_id", w.data!).eq("user_id", D.id).single()).data?.role === "owner");
  ok("cannot clone Mega Pharmacy name", ((await D.c.rpc("create_my_workspace", { p_kind: "chemist", p_name: "mega pharmacy" })).error?.message ?? "").includes("name_taken"));
  ok("still cannot see Mega", ((await D.c.from("businesses").select("id").eq("id", mega!.id)).data ?? []).length === 0);
  ok("patient cannot see distributor workspace", ((await P.c.from("businesses").select("id").eq("id", w.data!)).data ?? []).length === 0);
  ok("patient cannot add self to it", !!(await P.c.rpc("add_business_member", { p_business: w.data!, p_email: "x@y.z", p_role: "staff" })).error);
  ok("patient cannot read distributor profile", ((await P.c.from("profiles").select("user_id").eq("user_id", D.id)).data ?? []).length === 0);
  ok("anonymous cannot create workspace", !!(await createClient(url, anon).rpc("create_my_workspace", { p_kind: "chemist", p_name: "Anon " + Date.now() })).error);
  ok("Mega membership unchanged", (await admin.from("business_members").select("user_id").eq("business_id", mega!.id)).data!.length === megaOwnersBefore);
} finally {
  await admin.from("audit_logs").delete().in("actor_id", ids);
  await admin.from("business_members").delete().in("user_id", ids);
  if (bizIds.length) await admin.from("businesses").delete().in("id", bizIds);
  for (const id of ids) await admin.auth.admin.deleteUser(id);
  console.log("cleaned up test accounts");
}
