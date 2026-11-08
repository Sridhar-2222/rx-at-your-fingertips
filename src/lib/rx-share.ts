// Save a prescription photo/PDF in the patient's private records and share it with one joined shop for 1/3/7 days.
// Used by "Say it" and the medicine request form. Same rules as My Records: the patient's own folder (RLS), a
// content-derived record id (a repeat send reuses the record), and share_record with explicit consent.
import { supabase } from "@/integrations/supabase/client";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { normalizeUpload } from "@/lib/document-upload";
import { automaticTitle, uploadVault, vaultIdentity } from "@/lib/patient-vault";

export async function savePrescriptionAndShare(
  file: File,
  shopId: string,
  days: number,
  title: string,
): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user?.id;
  if (!user) throw new Error("signed_out");
  const now = Date.now();
  await uploadVault(
    {
      user,
      file,
      consent: true,
      kind: "prescription",
      title: automaticTitle(title, now),
      date: "",
      now,
    },
    {
      active: () => true,
      authorize: async () => (await supabase.auth.getUser()).data.user?.id ?? null,
      prepare: (f) => compressImage(f, DOCUMENT),
      find: async (id) => {
        const { data, error } = await supabase
          .from("patient_records")
          .select("id,title,kind,record_date,file_path,created_at")
          .eq("user_id", user)
          .eq("id", id)
          .maybeSingle();
        if (error) throw error;
        return data;
      },
      upload: async (path, small) => {
        const { error } = await supabase.storage
          .from("patient-vault")
          .upload(path, small, { contentType: small.type, upsert: false });
        if (error && !/already exists|duplicate/i.test(error.message)) throw error;
      },
      insert: async (row) => {
        const { error } = await supabase.from("patient_records").insert(row);
        if (error) throw error;
      },
      remove: async (path) => {
        await supabase.storage.from("patient-vault").remove([path]);
      },
      stage: () => {},
    },
  );
  const record = await vaultIdentity(user, await normalizeUpload(file).arrayBuffer());
  const { error } = await supabase.rpc("share_record", {
    p_record: record,
    p_business: shopId,
    p_days: days,
    p_consent: true,
  });
  if (error) throw error;
}
