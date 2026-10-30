// Checks chemist→distributor ordering with temporary accounts and shops, then removes them.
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
const C = await mk("chem"), D = await mk("dist"), D2 = await mk("dist2"), X = await mk("outsider");
const biz: string[] = [];
const shop = async (kind: string, owner: string) => {
  const { data } = await admin.from("businesses").insert({ kind, legal_name: `ZZ Test ${kind} ${crypto.randomUUID().slice(0, 6)}` }).select("id").single();
  biz.push(data!.id);
  await admin.from("business_members").insert({ business_id: data!.id, user_id: owner, role: "owner" });
  return data!.id as string;
};
try {
  const chem = await shop("chemist", C.id), dist = await shop("distributor", D.id), dist2 = await shop("distributor", D2.id);
  const req = crypto.randomUUID();
  ok("cannot order before link is accepted", !!(await C.c.rpc("submit_order", { p_chemist: chem, p_distributor: dist, p_request: req, p_note: "", p_items: [{ product_name: "Dolo", qty: 1 }] })).error);
  ok("chemist sends link request", !(await C.c.rpc("request_trade_link", { p_chemist: chem, p_distributor: dist })).error);
  ok("cannot link to a non-distributor", !!(await C.c.rpc("request_trade_link", { p_chemist: chem, p_distributor: chem })).error);
  const links = (await D.c.rpc("list_trade_links", { p_business: dist })).data ?? [];
  ok("distributor sees pending request with chemist name", links.length === 1 && links[0].status === "pending" && !!links[0].partner_name);
  ok("chemist cannot accept own request", !!(await C.c.rpc("respond_trade_link", { p_link: links[0].link_id, p_accept: true })).error);
  ok("other distributor cannot accept", !!(await D2.c.rpc("respond_trade_link", { p_link: links[0].link_id, p_accept: true })).error);
  ok("distributor accepts", !(await D.c.rpc("respond_trade_link", { p_link: links[0].link_id, p_accept: true })).error);
  ok("direct trade-link insert is denied", !!(await D.c.from("distributor_chemist_links").insert({ distributor_id: dist, chemist_id: dist2, status: "active" })).error);
  ok("empty item rejected", !!(await C.c.rpc("submit_order", { p_chemist: chem, p_distributor: dist, p_request: crypto.randomUUID(), p_note: "", p_items: [{ product_name: " ", qty: 1 }] })).error);
  ok("zero qty rejected", !!(await C.c.rpc("submit_order", { p_chemist: chem, p_distributor: dist, p_request: crypto.randomUUID(), p_note: "", p_items: [{ product_name: "x", qty: 0 }] })).error);
  ok("cannot order from unlinked distributor", !!(await C.c.rpc("submit_order", { p_chemist: chem, p_distributor: dist2, p_request: crypto.randomUUID(), p_note: "", p_items: [{ product_name: "x", qty: 1 }] })).error);
  const items = [{ product_name: "TEST Dolo 650", qty: 10 }, { product_name: "TEST Pan 40", qty: 5 }];
  ok("direct order insert is denied", !!(await C.c.from("orders").insert({ chemist_id: chem, distributor_id: dist, status: "submitted", client_request_id: crypto.randomUUID() })).error);
  const o = await C.c.rpc("submit_order", { p_chemist: chem, p_distributor: dist, p_request: req, p_note: "urgent", p_items: items });
  ok("chemist submits order", !o.error && !!o.data);
  ok("direct order-item insert is denied", !!(await C.c.from("order_items").insert({ order_id: o.data!, product_name: "TEST bypass", requested_qty: 1 })).error);
  const again = await C.c.rpc("submit_order", { p_chemist: chem, p_distributor: dist, p_request: req, p_note: "urgent", p_items: items });
  ok("double-tap does not create a second order", again.data === o.data && ((await admin.from("orders").select("id").eq("chemist_id", chem)).data ?? []).length === 1);
  const read = await C.c.from("orders").select("status, note, order_items(product_name, requested_qty)").eq("id", o.data!).single();
  ok("read-after-write: chemist sees saved order", read.data?.status === "submitted" && read.data?.note === "urgent" && read.data.order_items.length === 2);
  const dItems = (await D.c.from("order_items").select("id, product_name, requested_qty").eq("order_id", o.data!)).data ?? [];
  ok("addressed distributor sees order items", dItems.length === 2);
  ok("other distributor sees no orders", ((await D2.c.from("orders").select("id")).data ?? []).length === 0);
  ok("outsider sees no orders or items", ((await X.c.from("orders").select("id")).data ?? []).length === 0 && ((await X.c.from("order_items").select("id")).data ?? []).length === 0);
  const ans = dItems.map((i) => ({ id: i.id, confirmed_qty: i.product_name.includes("Dolo") ? 6 : 5 }));
  ok("other distributor cannot respond", !!(await D2.c.rpc("respond_order", { p_order: o.data!, p_reject: false, p_items: ans })).error);
  ok("chemist cannot confirm own order", !!(await C.c.rpc("respond_order", { p_order: o.data!, p_reject: false, p_items: ans })).error);
  ok("cannot confirm more than requested", !!(await D.c.rpc("respond_order", { p_order: o.data!, p_reject: false, p_items: ans.map((a) => ({ ...a, confirmed_qty: 99 })) })).error);
  const r = await D.c.rpc("respond_order", { p_order: o.data!, p_reject: false, p_items: ans });
  ok("distributor marks short supply → part_fulfilled", r.data === "part_fulfilled");
  const after = await C.c.from("orders").select("status, order_items(product_name, confirmed_qty)").eq("id", o.data!).single();
  ok("chemist sees updated result", after.data?.status === "part_fulfilled" && after.data.order_items.some((i) => Number(i.confirmed_qty) === 6));
  ok("cannot answer twice", !!(await D.c.rpc("respond_order", { p_order: o.data!, p_reject: true, p_items: [] })).error);
  ok("chemist cannot edit order directly", ((await C.c.from("orders").update({ status: "accepted" }).eq("id", o.data!).select("id")).data ?? []).length === 0);
} finally {
  const { data: os } = await admin.from("orders").select("id").in("chemist_id", biz);
  const oids = (os ?? []).map((x) => x.id);
  if (oids.length) { await admin.from("order_items").delete().in("order_id", oids); await admin.from("orders").delete().in("id", oids); }
  await admin.from("audit_logs").delete().in("business_id", biz);
  await admin.from("distributor_chemist_links").delete().in("chemist_id", biz);
  await admin.from("business_members").delete().in("business_id", biz);
  await admin.from("businesses").delete().in("id", biz);
  for (const u of users) await admin.auth.admin.deleteUser(u);
}
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
