// Live pilot acceptance check: runs the five roles' real workflows against the LIVE Supabase project, the same way
// the app does: as device-bound guest (anonymous) users, under the same RLS. No service key is used or needed.
// Everything it creates is labelled "TEST Pilot <run>"; the patient's own records are deleted again at the end.
// Business records (orders, bills, payments, stock history) are append-only by design and stay, labelled TEST.
//
// Run:  bun scripts/pilot-live-check.ts      (reads VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY from .env)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.VITE_SUPABASE_URL!;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY!;
if (!url || !key) throw new Error("VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY missing");
const RUN =
  new Date().toISOString().slice(5, 16).replace(/[-:T]/g, "") +
  "-" +
  crypto.randomUUID().slice(0, 4);
const tag = (s: string) => `TEST Pilot ${s} ${RUN}`;

type Result = "PASS" | "FAIL" | "NOT IMPLEMENTED";
const results: { area: string; name: string; r: Result; note?: string }[] = [];
const rec = (area: string, name: string, cond: boolean, note?: string) => {
  results.push({ area, name, r: cond ? "PASS" : "FAIL", note });
  console.log(`${cond ? "PASS" : "FAIL"}  [${area}] ${name}${note && !cond ? ` — ${note}` : ""}`);
};
const notImpl = (area: string, name: string, note: string) => {
  results.push({ area, name, r: "NOT IMPLEMENTED", note });
  console.log(`N/I   [${area}] ${name} — ${note}`);
};
const msg = (e: unknown) => (e as { message?: string } | null)?.message ?? String(e);

async function guest(): Promise<{ c: SupabaseClient; id: string }> {
  const c = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await c.auth.signInAnonymously();
  if (error || !data.user) throw new Error("anonymous sign-in failed: " + msg(error));
  return { c, id: data.user.id };
}
async function workspace(
  g: { c: SupabaseClient; id: string },
  accountType: string,
  kind: string | null,
  name: string,
) {
  const p = await g.c.from("profiles").update({ account_type: accountType }).eq("user_id", g.id);
  if (p.error) throw new Error("profile: " + msg(p.error));
  if (!kind) return null;
  const w = await g.c.rpc("create_my_workspace", { p_kind: kind, p_name: name });
  if (w.error) throw new Error("workspace: " + msg(w.error));
  const m = await g.c.from("business_members").select("business_id").limit(1).single();
  if (m.error) throw new Error("membership: " + msg(m.error));
  return m.data.business_id as string;
}
const pdf = () => new Blob([`%PDF-1.4\n% ${RUN} test bill\n`], { type: "application/pdf" });

let fatal: string | null = null;
try {
  // ---------- 0. Guest sign-in ----------
  const chem = await guest(),
    dist = await guest(),
    pat = await guest(),
    doc = await guest(),
    hosp = await guest(),
    outsider = await guest();
  rec(
    "Access",
    "guest (anonymous) sign-in works for 6 separate users",
    new Set([chem.id, dist.id, pat.id, doc.id, hosp.id, outsider.id]).size === 6,
  );

  const C = await workspace(chem, "chemist", "chemist", tag("Medicals"));
  const D = await workspace(dist, "distributor", "distributor", tag("Pharma"));
  await workspace(pat, "patient", null, "");
  await workspace(doc, "doctor", "clinic", tag("Clinic"));
  await workspace(hosp, "hospital", "hospital", tag("Hospital"));
  rec("Access", "each business guest gets its own workspace", !!C && !!D && C !== D);

  // ---------- 1. Chemist ----------
  const exp60 = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
  const st = await chem.c
    .from("shop_stock_entries")
    .insert({
      business_id: C,
      product_name: "TEST Dolo 650",
      batch: "B1",
      expiry_date: exp60,
      mrp: 30,
      quantity: 3,
      review_status: "verified",
    })
    .select("id, quantity")
    .single();
  rec("Chemist", "stock entry saved", !st.error && st.data?.quantity === 3, msg(st.error));
  const dolo = st.data?.id as string;
  const expList = await chem.c
    .from("shop_stock_entries")
    .select("id")
    .eq("business_id", C)
    .lte("expiry_date", new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10));
  rec(
    "Chemist",
    "expiry list (≤90 days) finds the item",
    (expList.data ?? []).some((r) => r.id === dolo),
    msg(expList.error),
  );
  const sh = await chem.c
    .from("shortage_items")
    .insert({ business_id: C, product_name: "TEST Azee 500", qty: 4, created_by: chem.id })
    .select("id")
    .single();
  rec("Chemist", "shortage noted", !sh.error, msg(sh.error));
  const mv = await chem.c.rpc("record_stock_movement", {
    p_entry: dolo,
    p_kind: "sale",
    p_qty: 1,
    p_rate: 30,
    p_invoice: "",
    p_party: "",
    p_on: new Date().toISOString().slice(0, 10),
  });
  rec("Chemist", "daily sale recorded (3 → 2)", !mv.error && Number(mv.data) === 2, msg(mv.error));

  // ---------- 2. Distributor ↔ chemist link ----------
  const inv = await dist.c.rpc("create_trade_invite", { p_distributor: D });
  rec(
    "Distributor",
    "invite code created",
    !inv.error && typeof inv.data === "string",
    msg(inv.error),
  );
  const acc = await chem.c.rpc("accept_trade_invite", { p_chemist: C, p_code: inv.data });
  rec("Chemist", "chemist links to distributor with the code", !acc.error, msg(acc.error));
  const links = await chem.c.rpc("list_trade_links", { p_business: C });
  rec(
    "Chemist",
    "distributor shows as an active partner",
    (links.data ?? []).some((l: { status: string }) => l.status === "active"),
    msg(links.error),
  );
  const imp = await dist.c.rpc("import_distributor_stock", {
    p_distributor: D,
    p_file_name: `${RUN}.csv`,
    p_sha: crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, ""),
    p_rows: [
      {
        name: "TEST Dolo 650",
        batch: "D1",
        expiry: "2028-03-31",
        qty: 500,
        mrp: 30,
        rate: 22,
        gst: 12,
      },
    ],
  });
  rec("Distributor", "stock/catalogue file published", !imp.error, msg(imp.error));
  const rawLook = await chem.c
    .from("distributor_stock")
    .select("source_product_name")
    .eq("distributor_id", D);
  rec(
    "Chemist",
    "chemist cannot read the raw distributor_stock table",
    !!rawLook.error,
    msg(rawLook.error),
  );
  const distLinks = await dist.c.rpc("list_trade_links", { p_business: D });
  const testLink = (distLinks.data ?? []).find((l: { partner_id?: string; link_id?: string }) => l.partner_id === C);
  const hiddenLook = await chem.c.rpc("list_distributor_stock_for_chemist", {
    p_chemist: C,
    p_distributor: D,
    p_search: "TEST Dolo 650",
  });
  rec(
    "Chemist",
    "default-hidden link returns no stock from the allowlisted RPC",
    !hiddenLook.error && (hiddenLook.data ?? []).length === 0,
    msg(hiddenLook.error),
  );
  const exact = await dist.c.rpc("set_distributor_stock_visibility", {
    p_link: testLink?.link_id ?? "",
    p_mode: "exact",
  });
  rec("Distributor", "exact stock is shared only after an explicit per-link choice", !!testLink && !exact.error, msg(exact.error));
  const look = await chem.c.rpc("list_distributor_stock_for_chemist", {
    p_chemist: C,
    p_distributor: D,
    p_search: "TEST Dolo 650",
  });
  const stockRow = (look.data ?? []).find((r: { product_name: string }) => r.product_name === "TEST Dolo 650");
  const rowKeys = Object.keys(stockRow ?? {});
  const privateFields = ["mrp", "distributor_rate", "batch", "expiry_date", "source_product_name", "warehouse_id"];
  const safe = stockRow as { available_qty: number | null; has_stock: boolean; visibility_mode: string } | undefined;
  rec(
    "Chemist",
    "opted-in stock comes only from the allowlisted RPC without commercial or warehouse fields",
    !look.error && safe?.has_stock === true && safe.visibility_mode === "exact" && safe.available_qty === 500 &&
      !privateFields.some((field) => rowKeys.includes(field)),
    msg(look.error),
  );

  // ---------- 3. Order → confirm → price → bill → receive → pay → ledger ----------
  const req = crypto.randomUUID();
  const items = [
    { product_name: "TEST Dolo 650", qty: 10 },
    { product_name: "TEST Azee 500", qty: 4 },
  ];
  const o = await chem.c.rpc("submit_order", {
    p_chemist: C,
    p_distributor: D,
    p_request: req,
    p_note: tag("order"),
    p_items: items,
  });
  rec("Chemist", "order sent to distributor", !o.error && !!o.data, msg(o.error));
  const again = await chem.c.rpc("submit_order", {
    p_chemist: C,
    p_distributor: D,
    p_request: req,
    p_note: tag("order"),
    p_items: items,
  });
  rec(
    "Chemist",
    "double tap does not create a second order",
    again.data === o.data,
    msg(again.error),
  );
  const order = o.data as string;
  const its = await dist.c.from("order_items").select("id, product_name").eq("order_id", order);
  rec(
    "Distributor",
    "distributor receives the order lines",
    (its.data ?? []).length === 2,
    msg(its.error),
  );
  const id = (n: string) => (its.data ?? []).find((i) => i.product_name === n)!.id;
  const conf = await dist.c.rpc("respond_order", {
    p_order: order,
    p_reject: false,
    p_items: [
      { id: id("TEST Dolo 650"), confirmed_qty: 7 },
      { id: id("TEST Azee 500"), confirmed_qty: 4 },
    ],
  });
  rec(
    "Distributor",
    "confirms with short supply (7 of 10)",
    !conf.error && conf.data === "part_fulfilled",
    msg(conf.error) || String(conf.data),
  );
  const rates = await dist.c.rpc("set_order_item_rates", {
    p_order: order,
    p_items: [
      {
        id: id("TEST Dolo 650"),
        rate: 25.5,
        gst_percent: 12,
        batch: "B7",
        expiry_date: "2028-03-31",
      },
      { id: id("TEST Azee 500"), rate: 80, gst_percent: 12 },
    ],
  });
  rec("Distributor", "prices + GST set on confirmed lines", !rates.error, msg(rates.error));
  const path = `${D}/${order}/${crypto.randomUUID()}.pdf`;
  const up = await dist.c.storage
    .from("bill-files")
    .upload(path, pdf(), { contentType: "application/pdf" });
  rec("Distributor", "bill file uploaded (private bucket)", !up.error, msg(up.error));
  const bill = await dist.c.rpc("record_bill_from_order", {
    p_order: order,
    p_bill_number: `TEST-${RUN}`,
    p_file_path: path,
  });
  rec("Distributor", "invoice created from computed totals", !bill.error, msg(bill.error));
  const tot = await dist.c.from("bills").select("grand_total").eq("order_id", order).single();
  rec(
    "Distributor",
    "invoice total = 7×25.50 + 4×80 + 12% GST = ₹558.32",
    Number(tot.data?.grand_total) === 558.32,
    String(tot.data?.grand_total ?? msg(tot.error)),
  );
  const signed = await chem.c.storage.from("bill-files").createSignedUrl(path, 60);
  rec(
    "Chemist",
    "chemist can open the bill file",
    !signed.error && !!signed.data?.signedUrl,
    msg(signed.error),
  );
  const rcv = await chem.c.rpc("receive_order", {
    p_order: order,
    p_lines: [
      { item_id: id("TEST Dolo 650"), qty: 7, entry_id: dolo },
      { item_id: id("TEST Azee 500"), qty: 4 },
    ],
    p_note: "TEST received",
  });
  rec("Chemist", "goods received into stock", !rcv.error && Number(rcv.data) === 2, msg(rcv.error));
  const after = await chem.c.from("shop_stock_entries").select("quantity").eq("id", dolo).single();
  rec(
    "Chemist",
    "stock updated (2 + 7 = 9)",
    Number(after.data?.quantity) === 9,
    String(after.data?.quantity ?? msg(after.error)),
  );
  const pay = await dist.c.rpc("record_payment", {
    p_distributor: D,
    p_chemist: C,
    p_amount: 300,
    p_paid_on: new Date().toISOString().slice(0, 10),
    p_method: "upi",
    p_reference: `TEST-${RUN}`,
    p_note: null,
  });
  rec("Distributor", "payment recorded", !pay.error, msg(pay.error));
  const led = await dist.c.rpc("party_ledger_summary", { p_distributor: D, p_chemist: C });
  const row = Array.isArray(led.data) ? led.data[0] : led.data;
  rec(
    "Distributor",
    "outstanding balance = 558.32 − 300 = ₹258.32",
    Number(row?.outstanding) === 258.32,
    JSON.stringify(row ?? msg(led.error)),
  );
  const ledC = await chem.c.rpc("party_ledger_summary", { p_distributor: D, p_chemist: C });
  const rowC = Array.isArray(ledC.data) ? ledC.data[0] : ledC.data;
  rec(
    "Chemist",
    "chemist sees the same balance (ledger)",
    Number(rowC?.outstanding) === 258.32,
    JSON.stringify(rowC ?? msg(ledC.error)),
  );

  // ---------- 4. Patient ----------
  const med = await pat.c
    .from("patient_medicines")
    .insert({
      user_id: pat.id,
      name: "TEST Metformin 500",
      dose: "1-0-1",
      every_days: 30,
      last_refill: new Date().toISOString().slice(0, 10),
    })
    .select("id")
    .single();
  rec("Patient", "refill reminder medicine saved", !med.error, msg(med.error));
  const vpath = `${pat.id}/${crypto.randomUUID()}.pdf`;
  const vup = await pat.c.storage
    .from("patient-vault")
    .upload(vpath, pdf(), { contentType: "application/pdf" });
  const vrec = vup.error
    ? vup
    : await pat.c
        .from("patient_records")
        .insert({
          user_id: pat.id,
          title: "TEST prescription",
          kind: "prescription",
          file_path: vpath,
          consent_at: new Date().toISOString(),
        })
        .select("id")
        .single();
  rec(
    "Patient",
    "secure document saved to private vault",
    !vup.error && !vrec.error,
    msg(vup.error ?? vrec.error),
  );
  const code = await chem.c.rpc("shop_join_code", { p_business: C });
  rec("Chemist", "shop QR join code available", !code.error && !!code.data, msg(code.error));
  const join = await pat.c.rpc("join_shop", { p_code: code.data, p_consent: true });
  rec(
    "Patient",
    "patient joins the shop with the QR code",
    !join.error && join.data === C,
    msg(join.error),
  );
  const pre = await pat.c.rpc("submit_preorder", {
    p_business: C,
    p_request: crypto.randomUUID(),
    p_note: "TEST pickup",
    p_items: [{ name: "TEST Metformin 500", qty: 2 }],
  });
  rec("Patient", "pre-order sent to the joined shop", !pre.error, msg(pre.error));
  const seen = await chem.c.rpc("list_shop_preorders", { p_business: C });
  rec(
    "Chemist",
    "shop sees the patient's pre-order",
    (seen.data ?? []).length > 0,
    msg(seen.error),
  );
  notImpl(
    "Patient",
    "medicine search",
    "needs a verified medicine catalogue (master_products is empty)",
  );

  // ---------- 5. Doctor / hospital ----------
  const dp = await doc.c
    .from("care_profiles")
    .insert({
      owner_id: doc.id,
      kind: "doctor",
      name: tag("Dr"),
      specialty: "General Medicine",
      town: "Testpur",
      district: "Hyderabad",
      phone: "9000000000",
      timings: "10am-1pm",
      published: true,
    })
    .select("id")
    .single();
  rec("Doctor", "doctor profile published", !dp.error, msg(dp.error));
  const hp = await hosp.c
    .from("care_profiles")
    .insert({
      owner_id: hosp.id,
      kind: "hospital",
      name: tag("Hospital"),
      specialty: "Cardiology, Ortho",
      town: "Testpur",
      district: "Hyderabad",
      phone: "9000000001",
      emergency: true,
      insurance_desk: "Aarogyasri",
      published: true,
    })
    .select("id")
    .single();
  rec("Hospital", "hospital profile published (emergency, insurance)", !hp.error, msg(hp.error));
  const visitor = createClient(url, key, { auth: { persistSession: false } });
  const pub = await visitor
    .from("care_profiles")
    .select("id, phone, emergency")
    .in("id", [dp.data?.id, hp.data?.id].filter(Boolean) as string[]);
  rec(
    "Doctor/Hospital",
    "public (no login) search shows both profiles with phone",
    (pub.data ?? []).length === 2 && (pub.data ?? []).every((r) => !!r.phone),
    msg(pub.error),
  );
  const dir = await visitor
    .from("telangana_healthcare_directory")
    .select("*", { count: "exact", head: true });
  rec(
    "Doctor/Hospital",
    "hospital directory readable without login",
    !dir.error && (dir.count ?? 0) > 0,
    `${dir.count ?? msg(dir.error)}`,
  );

  // ---------- 6. Security: an unrelated guest sees nothing private ----------
  const X = outsider.c;
  const zero = async (t: string) =>
    ((await X.from(t).select("*").limit(5)).data ?? []).length === 0;
  rec("Security", "outsider sees no shop stock", await zero("shop_stock_entries"));
  rec(
    "Security",
    "outsider sees no orders or order lines (prices)",
    (await zero("orders")) && (await zero("order_items")),
  );
  rec(
    "Security",
    "outsider sees no bills or payments",
    (await zero("bills")) && (await zero("party_payments")),
  );
  rec("Security", "outsider sees no distributor stock/prices", await zero("distributor_stock"));
  rec(
    "Security",
    "outsider sees no patient medicines or records",
    (await zero("patient_medicines")) && (await zero("patient_records")),
  );
  rec(
    "Security",
    "outsider cannot open the bill file",
    !!(await X.storage.from("bill-files").createSignedUrl(path, 60)).error ||
      !(await X.storage.from("bill-files").createSignedUrl(path, 60)).data?.signedUrl,
  );
  rec(
    "Security",
    "outsider cannot open the patient's vault file",
    !!(await X.storage.from("patient-vault").createSignedUrl(vpath, 60)).error,
  );
  rec(
    "Security",
    "outsider cannot order as the chemist",
    !!(
      await X.rpc("submit_order", {
        p_chemist: C,
        p_distributor: D,
        p_request: crypto.randomUUID(),
        p_note: "",
        p_items: [{ product_name: "x", qty: 1 }],
      })
    ).error,
  );
  rec(
    "Security",
    "outsider cannot record a payment",
    !!(
      await X.rpc("record_payment", {
        p_distributor: D,
        p_chemist: C,
        p_amount: 1,
        p_paid_on: new Date().toISOString().slice(0, 10),
        p_method: "cash",
        p_reference: "",
        p_note: null,
      })
    ).error,
  );
  rec(
    "Security",
    "doctor guest cannot see the shop's stock or the patient's data",
    ((await doc.c.from("shop_stock_entries").select("id").limit(1)).data ?? []).length === 0 &&
      ((await doc.c.from("patient_records").select("id").limit(1)).data ?? []).length === 0,
  );
  rec(
    "Security",
    "shop cannot read the patient's private vault",
    ((await chem.c.from("patient_records").select("id").limit(1)).data ?? []).length === 0,
  );

  // ---------- cleanup of the patient's own private data ----------
  await pat.c.from("patient_records").delete().eq("user_id", pat.id);
  await pat.c.storage.from("patient-vault").remove([vpath]);
  await pat.c.from("patient_medicines").delete().eq("user_id", pat.id);
} catch (e) {
  fatal = msg(e);
  console.log("STOPPED:", fatal);
}

const n = (r: Result) => results.filter((x) => x.r === r).length;
console.log(
  `\nRun ${RUN}: ${n("PASS")} PASS, ${n("FAIL")} FAIL, ${n("NOT IMPLEMENTED")} NOT IMPLEMENTED${fatal ? `, stopped early: ${fatal}` : ""}`,
);
await Bun.write(`pilot-check-${RUN}.json`, JSON.stringify({ run: RUN, fatal, results }, null, 2));
process.exit(fatal || n("FAIL") ? 1 : 0);
