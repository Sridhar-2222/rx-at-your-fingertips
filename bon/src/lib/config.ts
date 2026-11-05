// BON deliberately has no fallback to the healthcare app's configuration.
export function getConfig() {
  const url = process.env.BON_SUPABASE_URL;
  const key = process.env.BON_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const parsed = new URL(url);
  if (!["https:", "http:"].includes(parsed.protocol))
    throw new Error("Invalid BON database URL");
  // Known healthcare projects must never be used by this application.
  if (
    [
      "fsftbvchnifshndssowe",
      "togyancjchczxkqmjcxa",
      "bnfwlrwodxpyrcmcqopt",
    ].some((ref) => parsed.hostname.includes(ref))
  )
    throw new Error("BON requires a separate database");
  if (key.startsWith("sb_secret_"))
    throw new Error("Use a publishable key, never a secret key");
  if (!key.startsWith("sb_publishable_")) {
    try {
      if (
        JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString())
          .role !== "anon"
      )
        throw new Error();
    } catch {
      throw new Error("Use a publishable or legacy anon key");
    }
  }
  return { url, key };
}
