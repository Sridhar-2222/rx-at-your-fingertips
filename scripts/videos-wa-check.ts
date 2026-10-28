// Checks learning-video access rules and that WhatsApp bot tables are closed to app users. Temporary accounts are removed.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
const url = process.env.SUPABASE_URL!, anon = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY!;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const pw = "Test-" + crypto.randomUUID();
const users: string[] = []; const biz: string[] = []; const files: string[] = [];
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
const clip = new Blob([readFileSync(process.env.SAMPLE_CLIP ?? "/tmp/sample.mp4")], { type: "video/mp4" });
const O = await mk("vidowner"), X = await mk("vidplain");
try {
  const { data: b } = await admin.from("businesses").insert({ kind: "chemist", legal_name: `ZZ Test vid ${crypto.randomUUID().slice(0, 6)}` }).select("id").single();
  biz.push(b!.id); await admin.from("business_members").insert({ business_id: b!.id, user_id: O.id, role: "owner" });
  ok("shop owner may publish", (await O.c.rpc("can_publish_videos")).data === true);
  ok("plain user may not publish", (await X.c.rpc("can_publish_videos")).data === false);
  const id = crypto.randomUUID(), path = `${O.id}/${id}.mp4`; files.push(path);
  ok("plain user cannot upload file", !!(await X.c.storage.from("edu-videos").upload(`${X.id}/x.mp4`, clip, { contentType: "video/mp4" })).error);
  ok("anonymous cannot upload file", !!(await anonC.storage.from("edu-videos").upload(`anon/x.mp4`, clip, { contentType: "video/mp4" })).error);
  ok("owner cannot upload into someone else's folder", !!(await O.c.storage.from("edu-videos").upload(`${X.id}/y.mp4`, clip, { contentType: "video/mp4" })).error);
  ok("owner uploads file", !(await O.c.storage.from("edu-videos").upload(path, clip, { contentType: "video/mp4" })).error);
  const row = { id, title_en: "TEST clip", title_te: "పరీక్ష వీడియో", category: "chemist", file_path: path, mime_type: "video/mp4", published: false };
  ok("plain user cannot add video row", !!(await X.c.from("edu_videos").insert({ ...row, id: crypto.randomUUID(), file_path: `${X.id}/z.mp4` })).error);
  ok("bad category rejected", !!(await O.c.from("edu_videos").insert({ ...row, id: crypto.randomUUID(), category: "hospital" })).error);
  ok("owner adds draft", !(await O.c.from("edu_videos").insert(row)).error);
  ok("draft hidden from public", ((await anonC.from("edu_videos").select("id").eq("id", id)).data ?? []).length === 0);
  ok("draft file not playable by public", !!(await anonC.storage.from("edu-videos").createSignedUrl(path, 60)).error);
  ok("other user cannot publish it", ((await X.c.from("edu_videos").update({ published: true }).eq("id", id).select("id")).data ?? []).length === 0);
  ok("owner publishes", !(await O.c.from("edu_videos").update({ published: true }).eq("id", id)).error);
  ok("read-after-write: public sees published", ((await anonC.from("edu_videos").select("id, published").eq("id", id)).data ?? [])[0]?.published === true);
  const su = await anonC.storage.from("edu-videos").createSignedUrl(path, 60);
  ok("public gets playable link", !su.error && (await fetch(su.data!.signedUrl)).ok);
  ok("file path cannot be swapped after upload", ((await O.c.from("edu_videos").update({ file_path: `${O.id}/other.mp4` }).eq("id", id).select("file_path")).data ?? [])[0]?.file_path === path);
  ok("owner unpublishes", !(await O.c.from("edu_videos").update({ published: false }).eq("id", id)).error);
  ok("unpublished hidden again", ((await anonC.from("edu_videos").select("id").eq("id", id)).data ?? []).length === 0);
  ok("other user cannot delete", ((await X.c.from("edu_videos").delete().eq("id", id).select("id")).data ?? []).length === 0);
  ok("owner deletes", ((await O.c.from("edu_videos").delete().eq("id", id).select("id")).data ?? []).length === 1);
  for (const t of ["wa_contacts", "wa_events", "wa_outbound", "whatsapp_inbox"] as const) {
    ok(`signed-in user cannot read ${t}`, ((await O.c.from(t).select("*").limit(1)).data ?? []).length === 0);
    ok(`anonymous cannot read ${t}`, ((await anonC.from(t).select("*").limit(1)).data ?? []).length === 0);
  }
  ok("signed-in user cannot write wa_contacts", !!(await O.c.from("wa_contacts").insert({ wa_number: "919000000009" })).error);
} finally {
  await admin.storage.from("edu-videos").remove(files);
  await admin.from("edu_videos").delete().in("uploaded_by", users);
  await admin.from("audit_logs").delete().in("business_id", biz);
  await admin.from("business_members").delete().in("business_id", biz);
  await admin.from("businesses").delete().in("id", biz);
  for (const u of users) await admin.auth.admin.deleteUser(u);
}
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
