// Checks shop photo privacy, review status and weekly-check isolation with temporary accounts, then cleans up.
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
  return { id: data.user.id, c };
};
let fails = 0;
const ok = (n: string, c: boolean) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", n); };
const A = await mk("shopa"), B = await mk("shopb");
const { data: a } = await admin.from("businesses").insert({ kind: "chemist", legal_name: "ZZ Photo Test A " + Date.now() }).select("id").single();
const { data: b } = await admin.from("businesses").insert({ kind: "chemist", legal_name: "ZZ Photo Test B " + Date.now() }).select("id").single();
const aId = a!.id, bId = b!.id, eid = crypto.randomUUID();
const path = `${aId}/${eid}-front.png`;
const png = new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1,8,6,0,0,0,31,21,196,137,0,0,0,10,73,68,65,84,120,156,99,0,1,0,0,5,0,1,13,10,45,180,0,0,0,0,73,69,78,68,174,66,96,130]);
try {
  await admin.from("business_members").insert([{ business_id: aId, user_id: A.id, role: "staff" }, { business_id: bId, user_id: B.id, role: "staff" }]);
  ok("shop A staff uploads photo into shop A", !(await A.c.storage.from("shop-photos").upload(path, png, { contentType: "image/png" })).error);
  ok("shop B staff cannot upload into shop A", !!(await B.c.storage.from("shop-photos").upload(`${aId}/x-front.png`, png, { contentType: "image/png" })).error);
  ok("shop B staff cannot open shop A photo", !!(await B.c.storage.from("shop-photos").download(path)).error);
  ok("shop A staff can open own photo link", !(await A.c.storage.from("shop-photos").createSignedUrl(path, 60)).error);
  const ins = await A.c.from("shop_stock_entries").insert({ id: eid, business_id: aId, product_name: "TEST Photo", quantity: 5, front_photo_path: path, expiry_date: "2026-11-05" }).select("review_status, front_photo_path").single();
  ok("new entry with photo saved as needs checking", ins.data?.review_status === "needs_review" && ins.data?.front_photo_path === path);
  ok("photo path from another shop rejected", !!(await A.c.from("shop_stock_entries").insert({ business_id: aId, product_name: "TEST bad", quantity: 1, front_photo_path: `${bId}/x.png` })).error);
  const v = await A.c.from("shop_stock_entries").update({ review_status: "verified" }).eq("id", eid).select("review_status, verified_by").single();
  ok("staff confirms entry; checker recorded", v.data?.review_status === "verified" && v.data?.verified_by === A.id);
  const c = await A.c.from("stock_checks").insert({ business_id: aId, entry_id: eid, week_start: "2026-10-28", expected_qty: 5, counted_qty: 4, result: "short" }).select("week_start, checked_by").single();
  ok("weekly count saved, week snaps to Monday", c.data?.week_start === "2026-10-26" && c.data?.checked_by === A.id);
  ok("shop B cannot read shop A counts", ((await B.c.from("stock_checks").select("id").eq("business_id", aId)).data ?? []).length === 0);
  ok("shop B cannot add count to shop A entry", !!(await B.c.from("stock_checks").insert({ business_id: bId, entry_id: eid, week_start: "2026-10-26", expected_qty: 5, counted_qty: 5, result: "matched" })).error);
  ok("bad result value rejected", !!(await A.c.from("stock_checks").insert({ business_id: aId, entry_id: eid, week_start: "2026-10-26", expected_qty: 5, counted_qty: 5, result: "ok" })).error);
} finally {
  await admin.from("stock_checks").delete().in("business_id", [aId, bId]);
  await admin.from("shop_stock_entries").delete().in("business_id", [aId, bId]);
  await admin.storage.from("shop-photos").remove([path, `${aId}/x-front.png`]);
  await admin.from("business_members").delete().in("business_id", [aId, bId]);
  await admin.from("businesses").delete().in("id", [aId, bId]);
  for (const u of [A, B]) await admin.auth.admin.deleteUser(u.id);
  console.log("cleaned up test accounts, shops, rows and photos");
}
process.exit(fails ? 1 : 0);
