import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { industries } from "../src/lib/domain";
const db = new PGlite();
const users = Array.from(
  { length: 6 },
  (_, i) => `00000000-0000-4000-8000-00000000000${i + 1}`,
);
let b1: string,
  b2: string,
  p1: string,
  w1: string,
  w2: string,
  c1: string,
  c2: string;
async function as(user: string, anonymous = false) {
  await db.exec(`reset role; set role authenticated;`);
  await db.query(
    "select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",
    [user, JSON.stringify({ sub: user, is_anonymous: anonymous })],
  );
}
async function q<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string,
  values: unknown[] = [],
) {
  return (await db.query<T>(sql, values)).rows;
}
async function scalar(sql: string, values: unknown[] = []) {
  return Object.values((await q(sql, values))[0])[0];
}
beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
 create table auth.users(id uuid primary key,is_anonymous boolean default false);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 grant usage on schema public,auth,storage to authenticated,anon;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text references storage.buckets,name text,unique(bucket_id,name));
 alter table storage.objects enable row level security;
 grant select,insert,update,delete on storage.objects to authenticated;
 alter default privileges in schema public grant all on tables to authenticated,anon;`);
  for (const id of users)
    await db.query("insert into auth.users(id) values($1)", [id]);
  for (const file of readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  await as(users[0]);
  b1 = String(
    await scalar(
      "select public.bon_register_business('Sample Alpha','Trading','')",
    ),
  );
  await as(users[1]);
  b2 = String(
    await scalar(
      "select public.bon_register_business('Sample Beta','Hotels','')",
    ),
  );
  c2 = String(
    await scalar(
      "insert into bon_contacts(business_id,name,kind) values($1,'Beta Customer','customer') returning id",
      [b2],
    ),
  );
  w2 = String(
    await scalar(
      "insert into bon_warehouses(business_id,name) values($1,'Beta Warehouse') returning id",
      [b2],
    ),
  );
  await as(users[0]);
  for (const [i, role] of [
    [2, "staff"],
    [3, "viewer"],
    [4, "accountant"],
  ] as const)
    await db.query("select bon_set_member($1,$2,$3)", [b1, users[i], role]);
  c1 = String(
    await scalar(
      "insert into bon_contacts(business_id,name,kind) values($1,'Alpha Customer','customer') returning id",
      [b1],
    ),
  );
  p1 = String(
    await scalar(
      "insert into bon_products(business_id,name,sku,unit,price_paise) values($1,'Sample cartons','CTN','unit',2500) returning id",
      [b1],
    ),
  );
  w1 = String(
    await scalar(
      "insert into bon_warehouses(business_id,name) values($1,'Alpha Warehouse') returning id",
      [b1],
    ),
  );
}, 30000);
afterAll(async () => {
  await db.close();
});
describe("tenant isolation and membership", () => {
  it("owners see only their business", async () => {
    await as(users[0]);
    expect(await scalar("select count(*) from bon_businesses")).toBe(1);
    expect(
      await scalar("select count(*) from bon_contacts where business_id=$1", [
        b2,
      ]),
    ).toBe(0);
  });
  it("rejects forged tenant inserts", async () => {
    await as(users[0]);
    await expect(
      q(
        "insert into bon_contacts(business_id,name,kind) values($1,'Forged','customer')",
        [b2],
      ),
    ).rejects.toThrow();
  });
  it("prevents cross-tenant contact references in orders", async () => {
    await as(users[0]);
    await expect(
      q(
        "insert into bon_orders(business_id,contact_id,kind,reference,total_paise) values($1,$2,'sale','bad',100)",
        [b1, c2],
      ),
    ).rejects.toThrow();
  });
  it("prevents cross-tenant department references in memberships", async () => {
    await as(users[1]);
    const d = await scalar(
      "insert into bon_departments(business_id,name) values($1,'Beta Team') returning id",
      [b2],
    );
    await as(users[0]);
    await expect(
      q("select bon_set_member($1,$2,'staff',$3)", [b1, users[5], d]),
    ).rejects.toThrow();
  });
  it("does not allow direct member insertion", async () => {
    await as(users[2]);
    await expect(
      q("insert into bon_members values($1,$2,'owner',null,now())", [
        b1,
        users[5],
      ]),
    ).rejects.toThrow();
  });
  it("staff cannot escalate own role", async () => {
    await as(users[2]);
    await expect(
      q("select bon_set_member($1,$2,'admin')", [b1, users[2]]),
    ).rejects.toThrow();
  });
  it("owner cannot be demoted or removed", async () => {
    await as(users[0]);
    await expect(
      q("select bon_set_member($1,$2,'viewer')", [b1, users[0]]),
    ).rejects.toThrow();
    await expect(
      q("select bon_remove_member($1,$2)", [b1, users[0]]),
    ).rejects.toThrow();
  });
  it("admins cannot create or remove peer administrators", async () => {
    await as(users[0]);
    await q("select bon_set_member($1,$2,'admin')", [b1, users[5]]);
    await as(users[5]);
    await expect(
      q("select bon_set_member($1,$2,'admin')", [b1, users[2]]),
    ).rejects.toThrow();
    await expect(
      q("select bon_remove_member($1,$2)", [b1, users[5]]),
    ).rejects.toThrow();
  });
  it("membership removal immediately revokes reads and writes", async () => {
    await as(users[0]);
    await q("select bon_remove_member($1,$2)", [b1, users[5]]);
    await as(users[5]);
    expect(await scalar("select count(*) from bon_contacts")).toBe(0);
    await expect(
      q(
        "insert into bon_contacts(business_id,name,kind) values($1,'Removed','customer')",
        [b1],
      ),
    ).rejects.toThrow();
  });
  it("rejects anonymous accounts despite authenticated database role", async () => {
    await as(users[0], true);
    expect(await scalar("select count(*) from bon_businesses")).toBe(0);
    await expect(
      q("select bon_register_business('Bad anonymous','Trading')"),
    ).rejects.toThrow();
  });
  it("ignores forged user metadata authorization", async () => {
    await as(users[3]);
    await q("select set_config('request.jwt.claims',$1,false)", [
      JSON.stringify({
        sub: users[3],
        user_metadata: { role: "owner", business_id: b1 },
      }),
    ]);
    await expect(
      q(
        "insert into bon_products(business_id,name,sku,unit,price_paise) values($1,'Fake owner','X','unit',1)",
        [b1],
      ),
    ).rejects.toThrow();
  });
  it("viewer can read but cannot write customers", async () => {
    await as(users[3]);
    expect(
      await scalar("select count(*) from bon_contacts where business_id=$1", [
        b1,
      ]),
    ).toBe(1);
    await expect(
      q(
        "insert into bon_contacts(business_id,name,kind) values($1,'Viewer insert','customer')",
        [b1],
      ),
    ).rejects.toThrow();
  });
  it("staff can record draft orders but cannot edit stock or expenses", async () => {
    await as(users[2]);
    await q(
      "insert into bon_orders(business_id,contact_id,kind,reference,total_paise) values($1,$2,'sale','STAFF-1',100)",
      [b1, c1],
    );
    await expect(
      q(
        "insert into bon_expenses(business_id,description,category,amount_paise,incurred_on) values($1,'Fake expense','Other',100,current_date)",
        [b1],
      ),
    ).rejects.toThrow();
  });
  it("accountant can record expenses but cannot manage staff", async () => {
    await as(users[4]);
    await q(
      "insert into bon_expenses(business_id,description,category,amount_paise,incurred_on) values($1,'Sample rent','Rent',10000,current_date)",
      [b1],
    );
    await expect(
      q("select bon_set_member($1,$2,'staff')", [b1, users[5]]),
    ).rejects.toThrow();
  });
  it("finance totals remain hidden from staff and exposed to accountants", async () => {
    await as(users[2]);
    expect(await scalar("select count(*) from bon_expenses")).toBe(0);
    const s = (await scalar("select bon_dashboard($1)", [b1])) as Record<
      string,
      unknown
    >;
    expect(s.expenses_paise).toBeNull();
    await as(users[4]);
    expect(
      (
        (await scalar("select bon_dashboard($1)", [b1])) as Record<
          string,
          unknown
        >
      ).expenses_paise,
    ).toBe(10000);
  });
  it("all approved industries can register", async () => {
    await as(users[0]);
    for (const industry of industries) {
      expect(
        await scalar("select bon_register_business($1,$2)", [
          `Sample ${industry}`,
          industry,
        ]),
      ).toBeTruthy();
    }
  });
});
describe("transactional inventory and immutable history", () => {
  const request = crypto.randomUUID();
  it("records receipt once and reconciles identical retries", async () => {
    await as(users[0]);
    const a = await scalar("select bon_move_stock($1,$2,$3,10,$4,$5)", [
      b1,
      p1,
      w1,
      "Sample opening count",
      request,
    ]);
    const b = await scalar("select bon_move_stock($1,$2,$3,10,$4,$5)", [
      b1,
      p1,
      w1,
      "Sample opening count",
      request,
    ]);
    expect(a).toBe(b);
    expect(
      Number(
        await scalar(
          "select quantity from bon_stock_balances where business_id=$1",
          [b1],
        ),
      ),
    ).toBe(10);
    expect(
      await scalar(
        "select count(*) from bon_stock_movements where business_id=$1",
        [b1],
      ),
    ).toBe(1);
  });
  it("refuses replay with changed quantity", async () => {
    await as(users[0]);
    await expect(
      q("select bon_move_stock($1,$2,$3,11,$4,$5)", [
        b1,
        p1,
        w1,
        "Sample opening count",
        request,
      ]),
    ).rejects.toThrow();
  });
  it("rolls back negative balance and its movement together", async () => {
    await as(users[0]);
    await expect(
      q("select bon_move_stock($1,$2,$3,-11,$4,$5)", [
        b1,
        p1,
        w1,
        "Excess issue",
        crypto.randomUUID(),
      ]),
    ).rejects.toThrow();
    expect(
      Number(
        await scalar(
          "select quantity from bon_stock_balances where business_id=$1",
          [b1],
        ),
      ),
    ).toBe(10);
    expect(
      await scalar(
        "select count(*) from bon_stock_movements where business_id=$1",
        [b1],
      ),
    ).toBe(1);
  });
  it("supports fractional issues up to 3 decimals", async () => {
    await as(users[0]);
    await q("select bon_move_stock($1,$2,$3,-1.125,$4,$5)", [
      b1,
      p1,
      w1,
      "Sample issue",
      crypto.randomUUID(),
    ]);
    expect(
      Number(
        await scalar(
          "select quantity from bon_stock_balances where business_id=$1",
          [b1],
        ),
      ),
    ).toBe(8.875);
    await expect(
      q("select bon_move_stock($1,$2,$3,0.0001,$4,$5)", [
        b1,
        p1,
        w1,
        "Too precise",
        crypto.randomUUID(),
      ]),
    ).rejects.toThrow();
  });
  it("rejects cross-tenant warehouse combinations", async () => {
    await as(users[0]);
    await expect(
      q("select bon_move_stock($1,$2,$3,1,$4,$5)", [
        b1,
        p1,
        w2,
        "Wrong warehouse",
        crypto.randomUUID(),
      ]),
    ).rejects.toThrow();
  });
  it("prevents unauthorized and direct balance changes", async () => {
    await as(users[2]);
    await expect(
      q("select bon_move_stock($1,$2,$3,1,$4,$5)", [
        b1,
        p1,
        w1,
        "Staff adjustment",
        crypto.randomUUID(),
      ]),
    ).rejects.toThrow();
    await as(users[0]);
    await expect(
      q("update bon_stock_balances set quantity=999 where business_id=$1", [
        b1,
      ]),
    ).rejects.toThrow();
    await expect(
      q("delete from bon_stock_movements where business_id=$1", [b1]),
    ).rejects.toThrow();
  });
  it("logs mutations without copying customer or document content", async () => {
    await as(users[0]);
    const events = await q(
      "select * from bon_audit_events where business_id=$1",
      [b1],
    );
    expect(events.length).toBeGreaterThan(5);
    expect(JSON.stringify(events)).not.toContain("Alpha Customer");
    await expect(q("delete from bon_audit_events")).rejects.toThrow();
  });
});
describe("private Vault and database security advisors", () => {
  const doc = crypto.randomUUID();
  it("files stay unreadable until registered by the business", async () => {
    await as(users[0]);
    await q(
      "insert into storage.objects(bucket_id,name) values('bon-vault',$1)",
      [`${b1}/${doc}`],
    );
    expect(await scalar("select count(*) from storage.objects")).toBe(0);
    await q(
      "insert into bon_documents(id,business_id,name,kind,object_path,mime_type,size_bytes) values($1,$2,'Sample.pdf','invoice',$3,'application/pdf',100)",
      [doc, b1, `${b1}/${doc}`],
    );
    expect(await scalar("select count(*) from storage.objects")).toBe(1);
  });
  it("other businesses cannot read or upload into this tenant folder", async () => {
    await as(users[1]);
    expect(await scalar("select count(*) from storage.objects")).toBe(0);
    expect(await scalar("select count(*) from bon_documents")).toBe(0);
    await expect(
      q("insert into storage.objects(bucket_id,name) values('bon-vault',$1)", [
        `${b1}/${crypto.randomUUID()}`,
      ]),
    ).rejects.toThrow();
  });
  it("rejects malformed paths and metadata path substitution", async () => {
    await as(users[0]);
    await expect(
      q(
        "insert into storage.objects(bucket_id,name) values('bon-vault','invalid/path')",
      ),
    ).rejects.toThrow();
    await expect(
      q(
        "insert into bon_documents(id,business_id,name,kind,object_path,mime_type,size_bytes) values($1,$2,'Bad.pdf','invoice',$3,'application/pdf',10)",
        [crypto.randomUUID(), b1, `${b2}/${doc}`],
      ),
    ).rejects.toThrow();
  });
  it("has no anonymously accessible BON tables or functions", async () => {
    await db.exec("reset role");
    const tables = await q(
      "select tablename from pg_tables where schemaname='public' and tablename like 'bon_%'",
    );
    for (const { tablename } of tables)
      expect(
        await scalar("select has_table_privilege('anon',$1,'select')", [
          `public.${tablename}`,
        ]),
      ).toBe(false);
    expect(
      await scalar(
        "select has_function_privilege('anon','public.bon_register_business(text,text,text)','execute')",
      ),
    ).toBe(false);
    await db.exec("set role anon");
    await expect(
      q("select bon_register_business('Anonymous','Trading')"),
    ).rejects.toThrow();
  });
  it("enables RLS on every BON table", async () => {
    await db.exec("reset role");
    expect(
      await scalar(
        "select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname like 'bon_%' and c.relkind='r' and not c.relrowsecurity",
      ),
    ).toBe(0);
  });
  it("keeps all elevated functions private with fixed search paths and no PUBLIC execution", async () => {
    await db.exec("reset role");
    const functions = await q(
      "select n.nspname,p.proname,p.proconfig,p.proacl::text acl from pg_proc p join pg_namespace n on n.oid=p.pronamespace where p.prosecdef and (n.nspname='bon_private' or p.proname like 'bon_%')",
    );
    expect(functions.length).toBeGreaterThan(0);
    for (const f of functions) {
      expect(f.nspname).toBe("bon_private");
      expect(String(f.proconfig)).toContain("search_path=");
      expect(String(f.acl)).not.toMatch(/(?:^|,)\=X/);
    }
  });
});

describe("record editing security and conflicts", () => {
  it("allows CRM staff to correct contacts and audits the update", async () => {
    await as(users[2]);
    await q(
      "update bon_contacts set phone='+91 9000000000',version=version+1 where id=$1",
      [c1],
    );
    expect(
      await scalar("select version from bon_contacts where id=$1", [c1]),
    ).toBe(2);
    await as(users[0]);
    expect(
      await scalar(
        "select count(*) from bon_audit_events where entity_id=$1 and action='bon_contacts:UPDATE'",
        [c1],
      ),
    ).toBe(1);
  });
  it("rejects stale record edits without losing newer changes", async () => {
    await as(users[0]);
    expect(
      await q(
        "update bon_contacts set phone='Stale',version=2 where id=$1 and version=1 returning id",
        [c1],
      ),
    ).toHaveLength(0);
    expect(
      await scalar("select phone from bon_contacts where id=$1", [c1]),
    ).toBe("+91 9000000000");
    await expect(
      q("update bon_contacts set phone='Bad version' where id=$1", [c1]),
    ).rejects.toThrow();
  });
  it("cannot move an edited contact into another tenant", async () => {
    await as(users[0]);
    await expect(
      q(
        "update bon_contacts set business_id=$1,version=version+1 where id=$2",
        [b2, c1],
      ),
    ).rejects.toThrow();
  });
  it("viewer edits affect no rows", async () => {
    await as(users[3]);
    expect(
      await q(
        "update bon_contacts set name='Viewer overwrite',version=version+1 where id=$1 returning id",
        [c1],
      ),
    ).toHaveLength(0);
  });
  it("other tenant edits affect no rows", async () => {
    await as(users[1]);
    expect(
      await q(
        "update bon_contacts set name='Foreign overwrite',version=version+1 where id=$1 returning id",
        [c1],
      ),
    ).toHaveLength(0);
  });
  it("product corrections require inventory permission", async () => {
    await as(users[2]);
    expect(
      await q(
        "update bon_products set price_paise=100,version=version+1 where id=$1 returning id",
        [p1],
      ),
    ).toHaveLength(0);
    await as(users[0]);
    await q(
      "update bon_products set price_paise=2700,version=version+1 where id=$1",
      [p1],
    );
    expect(
      await scalar("select price_paise from bon_products where id=$1", [p1]),
    ).toBe(2700);
  });
});

describe("private business pages and catalogues", () => {
  it("lets owners save profile drafts and product or service catalogue entries", async () => {
    await as(users[0]);
    await q("insert into bon_profiles(id,business_id,name) values($1,$1,'Draft Alpha')", [b1]);
    await q("update bon_profiles set location='Karimnagar', opening_hours='9am to 7pm' where business_id=$1", [b1]);
    await q("insert into bon_catalogue(business_id,name,kind,price_paise) values($1,'Installation','service',12500)", [b1]);
    expect(await scalar("select location from bon_profiles where business_id=$1", [b1])).toBe('Karimnagar');
  });
  it("hides another business's drafts and rejects forged writes", async () => {
    await as(users[1]);
    expect(await scalar("select count(*) from bon_profiles where business_id=$1", [b1])).toBe(0);
    expect(await scalar("select count(*) from bon_catalogue where business_id=$1", [b1])).toBe(0);
    await expect(q("insert into bon_catalogue(business_id,name,kind,price_paise) values($1,'Forged','product',1)", [b1])).rejects.toThrow();
    await q("update bon_profiles set name='Forged' where business_id=$1", [b1]);
    await as(users[0]);
    expect(await scalar("select name from bon_profiles where business_id=$1", [b1])).toBe('Draft Alpha');
  });
  it("allows staff to read drafts but prevents staff changes", async () => {
    await as(users[2]);
    expect(await scalar("select count(*) from bon_catalogue where business_id=$1", [b1])).toBe(1);
    await expect(q("insert into bon_catalogue(business_id,name,kind,price_paise) values($1,'Staff item','product',1)", [b1])).rejects.toThrow();
    await q("update bon_profiles set name='Staff edit' where business_id=$1", [b1]);
    await as(users[0]);
    expect(await scalar("select name from bon_profiles where business_id=$1", [b1])).toBe('Draft Alpha');
    await expect(q("update bon_profiles set business_id=$1 where business_id=$2", [b2,b1])).rejects.toThrow();
  });
  it("does not expose drafts to anonymous visitors", async () => {
    await db.exec("reset role; set role anon");
    await expect(q("select * from bon_profiles")).rejects.toThrow();
    await expect(q("select * from bon_catalogue")).rejects.toThrow();
  });
});
