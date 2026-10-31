// Checks shortages, distributor stock import, patient space and public directory with temporary accounts, then removes them.
import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL!, anon = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY!;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const pw = "Test-" + crypto.randomUUID();
const users: string[] = [];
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
const C = await mk("chem"), C2 = await mk("chem2"), D = await mk("dist"), S = await mk("diststaff"), P = await mk("pat"), P2 = await mk("pat2");
const biz: string[] = []; const files: string[] = [];
const shop = async (kind: string, owner: string) => {
  const { data } = await admin.from("businesses").insert({ kind, legal_name: `ZZ Test ${kind} ${crypto.randomUUID().slice(0, 6)}` }).select("id").single();
  biz.push(data!.id);
  await admin.from("business_members").insert({ business_id: data!.id, user_id: owner, role: "owner" });
  return data!.id as string;
};
const hex = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
try {
  // Directory
  const dir = await anonC.from("telangana_healthcare_directory").select("id, hospital_name").limit(5);
  ok("anonymous visitor can read hospital directory", !dir.error && (dir.data ?? []).length > 0);
  ok("anonymous visitor cannot change directory", ((await anonC.from("telangana_healthcare_directory").update({ hospital_name: "x" }).eq("id", dir.data![0]!.id).select("id")).data ?? []).length === 0);

  // Shortages
  const chem = await shop("chemist", C.id), chem2 = await shop("chemist", C2.id), dist = await shop("distributor", D.id);
  await admin.from("business_members").insert({ business_id: dist, user_id: S.id, role: "staff" });
  ok("chemist adds shortage", !(await C.c.from("shortage_items").insert({ business_id: chem, product_name: "TEST Dolo", qty: 5, created_by: C.id })).error);
  ok("zero qty shortage rejected", !!(await C.c.from("shortage_items").insert({ business_id: chem, product_name: "x", qty: 0, created_by: C.id })).error);
  ok("cannot add shortage to another shop", !!(await C2.c.from("shortage_items").insert({ business_id: chem, product_name: "x", qty: 1, created_by: C2.id })).error);
  const mine = (await C.c.from("shortage_items").select("id, status")).data ?? [];
  ok("read-after-write: chemist sees own shortage", mine.length === 1 && mine[0]!.status === "open");
  ok("other shop sees no shortages", ((await C2.c.from("shortage_items").select("id")).data ?? []).length === 0);
  ok("anonymous sees no shortages", ((await anonC.from("shortage_items").select("id")).data ?? []).length === 0);
  ok("bad status rejected", !!(await C.c.from("shortage_items").update({ status: "lost" }).eq("id", mine[0]!.id)).error);
  ok("mark ordered", !(await C.c.from("shortage_items").update({ status: "ordered" }).eq("id", mine[0]!.id)).error);
  ok("shortages cannot be deleted", ((await C.c.from("shortage_items").delete().eq("id", mine[0]!.id).select("id")).data ?? []).length === 0);

  // Distributor import
  const rows = [{ name: "TEST Dolo 650", batch: "B1", expiry: "2027-05-31", qty: 10, mrp: 30, rate: 20, gst: 12 }];
  const sha = hex();
  ok("staff (not admin) cannot import", !!(await S.c.rpc("import_distributor_stock", { p_distributor: dist, p_file_name: "s.csv", p_sha: sha, p_rows: rows })).error);
  ok("chemist cannot import into distributor", !!(await C.c.rpc("import_distributor_stock", { p_distributor: dist, p_file_name: "s.csv", p_sha: sha, p_rows: rows })).error);
  ok("cannot import into a chemist shop", !!(await C.c.rpc("import_distributor_stock", { p_distributor: chem, p_file_name: "s.csv", p_sha: sha, p_rows: rows })).error);
  ok("bad row (negative qty) rejected", !!(await D.c.rpc("import_distributor_stock", { p_distributor: dist, p_file_name: "s.csv", p_sha: hex(), p_rows: [{ ...rows[0], qty: -1 }] })).error);
  ok("distributor owner imports", !(await D.c.rpc("import_distributor_stock", { p_distributor: dist, p_file_name: "s.csv", p_sha: sha, p_rows: rows })).error);
  ok("same file twice rejected", !!(await D.c.rpc("import_distributor_stock", { p_distributor: dist, p_file_name: "s.csv", p_sha: sha, p_rows: rows })).error);
  ok("chemists cannot directly read raw imported stock", !!(await C.c.from("distributor_stock").select("id")).error);
  ok("unlinked chemist receives no shared catalogue rows", ((await C.c.rpc("list_distributor_stock_for_chemist", { p_chemist: chem, p_distributor: dist, p_search: "Dolo" })).data ?? []).length === 0);
  const link = await admin.from("distributor_chemist_links").insert({ distributor_id: dist, chemist_id: chem, status: "active" }).select("id").single();
  ok("new chemist link is hidden by default", ((await C.c.rpc("list_distributor_stock_for_chemist", { p_chemist: chem, p_distributor: dist, p_search: "Dolo" })).data ?? []).length === 0);
  ok("distributor owner opts this chemist into exact quantities", !(await D.c.rpc("set_distributor_stock_visibility", { p_link: link.data!.id, p_mode: "exact" })).error);
  const seen = (await C.c.rpc("list_distributor_stock_for_chemist", { p_chemist: chem, p_distributor: dist, p_search: "Dolo" })).data ?? [];
  ok("linked chemist finds exact reported quantity without commercial prices", seen.length === 1 && Number(seen[0]!.available_qty) === 10 && !("distributor_rate" in seen[0]!));
  ok("other chemist still sees no catalogue rows", ((await C2.c.rpc("list_distributor_stock_for_chemist", { p_chemist: chem2, p_distributor: null, p_search: "Dolo" })).data ?? []).length === 0);
  ok("import is audited", ((await admin.from("audit_logs").select("id").eq("business_id", dist).eq("action", "import")).data ?? []).length === 1);

  // Patient
  ok("patient adds medicine", !(await P.c.from("patient_medicines").insert({ user_id: P.id, name: "TEST Metformin", every_days: 30 })).error);
  ok("bad refill days rejected", !!(await P.c.from("patient_medicines").insert({ user_id: P.id, name: "x", every_days: 0 })).error);
  ok("cannot add medicine for someone else", !!(await P2.c.from("patient_medicines").insert({ user_id: P.id, name: "x", every_days: 30 })).error);
  ok("other patient sees no medicines", ((await P2.c.from("patient_medicines").select("id")).data ?? []).length === 0);
  const path = `${P.id}/${crypto.randomUUID()}.pdf`; files.push(path);
  const blob = new Blob(["%PDF-1.4 test"], { type: "application/pdf" });
  ok("patient uploads own file", !(await P.c.storage.from("patient-vault").upload(path, blob, { contentType: "application/pdf" })).error);
  const p2path = `${P.id}/${crypto.randomUUID()}.pdf`; files.push(p2path);
  ok("other patient cannot upload into someone's folder", !!(await P2.c.storage.from("patient-vault").upload(p2path, blob, { contentType: "application/pdf" })).error);
  ok("record without consent rejected", !!(await P.c.from("patient_records").insert({ user_id: P.id, title: "Rx", file_path: path, consent_at: null as unknown as string })).error);
  ok("patient saves record with consent", !(await P.c.from("patient_records").insert({ user_id: P.id, title: "TEST Rx", file_path: path, consent_at: new Date().toISOString() })).error);
  ok("cannot point record at another person's folder", !!(await P2.c.from("patient_records").insert({ user_id: P2.id, title: "x", file_path: path, consent_at: new Date().toISOString() })).error);
  ok("other patient sees no records", ((await P2.c.from("patient_records").select("id")).data ?? []).length === 0);
  ok("other patient cannot open the file", !!(await P2.c.storage.from("patient-vault").createSignedUrl(path, 60)).error);
  ok("chemist cannot see patient records", ((await C.c.from("patient_records").select("id")).data ?? []).length === 0);
  ok("anonymous cannot see patient records", ((await anonC.from("patient_records").select("id")).data ?? []).length === 0);
  const su = await P.c.storage.from("patient-vault").createSignedUrl(path, 60);
  ok("owner gets a signed link", !su.error && (await fetch(su.data!.signedUrl)).ok);
  const rec = (await P.c.from("patient_records").select("id")).data ?? [];
  ok("patient deletes own record and file", !(await P.c.from("patient_records").delete().eq("id", rec[0]!.id)).error && !(await P.c.storage.from("patient-vault").remove([path])).error && ((await P.c.from("patient_records").select("id")).data ?? []).length === 0);
} finally {
  await admin.storage.from("patient-vault").remove(files);
  await admin.from("patient_records").delete().in("user_id", users);
  await admin.from("patient_medicines").delete().in("user_id", users);
  await admin.from("shortage_items").delete().in("business_id", biz);
  await admin.from("distributor_stock").delete().in("distributor_id", biz);
  await admin.from("distributor_inventory").delete().in("distributor_id", biz);
  await admin.from("stock_uploads").delete().in("distributor_id", biz);
  await admin.from("audit_logs").delete().in("business_id", biz);
  await admin.from("distributor_chemist_links").delete().in("chemist_id", biz);
  await admin.from("business_members").delete().in("business_id", biz);
  await admin.from("businesses").delete().in("id", biz);
  for (const u of users) await admin.auth.admin.deleteUser(u);
}
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
