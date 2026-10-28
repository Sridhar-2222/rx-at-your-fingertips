import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL!, anon = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY!;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
if (process.argv[2] === "clean") {
  const s = JSON.parse(await Bun.file("/tmp/browser/mods/state.json").text());
  const { data: os } = await admin.from("orders").select("id").in("chemist_id", s.biz);
  const oids = (os ?? []).map((x) => x.id);
  if (oids.length) { await admin.from("order_items").delete().in("order_id", oids); await admin.from("orders").delete().in("id", oids); }
  const { data: f } = await admin.storage.from("patient-vault").list(s.users[0]);
  if (f?.length) await admin.storage.from("patient-vault").remove(f.map((x) => `${s.users[0]}/${x.name}`));
  for (const t of ["patient_records", "patient_medicines"]) await admin.from(t).delete().in("user_id", s.users);
  await admin.from("shortage_items").delete().in("business_id", s.biz);
  await admin.from("distributor_stock").delete().in("distributor_id", s.biz);
  await admin.from("stock_uploads").delete().in("distributor_id", s.biz);
  await admin.from("audit_logs").delete().in("business_id", s.biz);
  await admin.from("distributor_chemist_links").delete().in("chemist_id", s.biz);
  await admin.from("business_members").delete().in("business_id", s.biz);
  await admin.from("businesses").delete().in("id", s.biz);
  for (const u of s.users) await admin.auth.admin.deleteUser(u);
  console.log("cleaned"); process.exit(0);
}
const pw = "Test-" + crypto.randomUUID(); const out: Record<string, unknown> = { users: [], biz: [], sessions: {} };
for (const tag of ["pat", "chem", "dist"]) {
  const email = `rxf-test-ui-${tag}-${Date.now()}@example.com`;
  const { data } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true });
  (out.users as string[]).push(data.user!.id);
  await admin.from("profiles").update({ account_type: tag === "pat" ? "patient" : tag === "chem" ? "chemist" : "distributor" }).eq("user_id", data.user!.id);
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: pw });
  (out.sessions as Record<string, unknown>)[tag] = s.data.session;
}
const [p, c, d] = out.users as string[];
for (const [kind, owner] of [["chemist", c], ["distributor", d]]) {
  const { data } = await admin.from("businesses").insert({ kind, legal_name: `ZZ UI ${kind} ${crypto.randomUUID().slice(0, 6)}` }).select("id").single();
  (out.biz as string[]).push(data!.id);
  await admin.from("business_members").insert({ business_id: data!.id, user_id: owner, role: "owner" });
}
const [cb, db] = out.biz as string[];
await admin.from("distributor_chemist_links").insert({ distributor_id: db, chemist_id: cb, status: "active" });
await Bun.write("/tmp/browser/mods/state.json", JSON.stringify(out));
console.log("ok");
