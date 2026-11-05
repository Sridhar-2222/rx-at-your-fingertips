import { z } from "zod";
import { randomUUID } from "node:crypto";
import { tenant, checkOrigin, failure, HttpError } from "@/lib/access";
import { boundedBody } from "@/lib/http";
import { detectFile } from "@/lib/files";
type Context = { params: Promise<{ id: string }> };
export async function POST(request: Request, context: Context) {
  try {
    checkOrigin(request);
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success)
      throw new HttpError(400, "Invalid business.");
    const { client } = await tenant(id, "crm");
    const raw = await boundedBody(request, 10485760 + 16384);
    const form = await new Response(raw, {
      headers: { "Content-Type": request.headers.get("content-type") || "" },
    }).formData();
    const file = form.get("file");
    const kind = z
      .enum(["invoice", "receipt", "warranty", "other"])
      .safeParse(form.get("kind"));
    const contact = form.get("contact_id") || null;
    if (
      !(file instanceof File) ||
      !kind.success ||
      (contact && !z.uuid().safeParse(contact).success)
    )
      throw new HttpError(
        400,
        "Choose a file, document type and valid customer.",
      );
    if (file.size < 1 || file.size > 10485760 || file.name.length > 180)
      throw new HttpError(
        400,
        "Choose a file up to 10 MB with a short filename.",
      );
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = detectFile(bytes);
    if (!mime || mime !== file.type)
      throw new HttpError(
        415,
        "Use a PDF, JPEG or PNG file with matching contents.",
      );
    const docId = randomUUID();
    const path = `${id}/${docId}`;
    const { error: uploadError } = await client.storage
      .from("bon-vault")
      .upload(path, bytes, { contentType: mime, upsert: false });
    if (uploadError) throw new HttpError(503, "Upload failed. Please retry.");
    const { error } = await client.from("bon_documents").insert({
      id: docId,
      business_id: id,
      contact_id: contact,
      name: file.name,
      kind: kind.data,
      object_path: path,
      mime_type: mime,
      size_bytes: file.size,
    });
    if (error) {
      // A failed HTTP response may follow a committed insert. Never delete blindly.
      const { data } = await client
        .from("bon_documents")
        .select("id")
        .eq("id", docId)
        .maybeSingle();
      if (!data)
        throw new HttpError(
          503,
          "File uploaded but registration could not be confirmed. Please retry; an administrator can reconcile protected orphan files.",
        );
    }
    return Response.json({ saved: true }, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}
export async function GET(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const docId = new URL(request.url).searchParams.get("document");
    if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(docId).success)
      throw new HttpError(400, "Invalid document.");
    const { client } = await tenant(id);
    const { data, error } = await client
      .from("bon_documents")
      .select("object_path")
      .eq("business_id", id)
      .eq("id", docId)
      .maybeSingle();
    if (error || !data) throw new HttpError(404, "Document unavailable.");
    const result = await client.storage
      .from("bon-vault")
      .createSignedUrl(data.object_path, 60, { download: true });
    if (result.error)
      throw new HttpError(503, "Could not open file. Please retry.");
    return Response.redirect(result.data.signedUrl);
  } catch (error) {
    return failure(error);
  }
}
