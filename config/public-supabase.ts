// Public browser configuration for this existing project; never put server secrets here.
// Verified from Supabase on 2 November 2026. Environment overrides must be complete pairs.
export const publicSupabase = {
  url: "https://fsftbvchnifshndssowe.supabase.co",
  key: "sb_publishable_JqyG8yttNL0nOLEkOiH0Zw_68xKgW7C",
} as const;

type Env = Record<string, string | undefined>;
function publicKey(key: string): boolean {
  if (key.startsWith("sb_publishable_")) return true;
  if (key.startsWith("sb_secret_")) return false;
  try {
    const payload = key.split(".")[1];
    return (
      !!payload && JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).role === "anon"
    );
  } catch {
    return false;
  }
}
export function publicSupabaseDefines(env: Env): Record<string, string> {
  const vite = [env["VITE_SUPABASE_URL"], env["VITE_SUPABASE_PUBLISHABLE_KEY"]];
  const runtime = [env["SUPABASE_URL"], env["SUPABASE_PUBLISHABLE_KEY"]];
  const pair = vite.some(Boolean)
    ? vite
    : runtime.some(Boolean)
      ? runtime
      : [publicSupabase.url, publicSupabase.key];
  const [url, key] = pair;
  if (!url || !key)
    throw new Error("Supabase public URL and publishable key must be configured together.");
  if (!publicKey(key))
    throw new Error("Supabase browser configuration requires a publishable or legacy anon key.");
  const parsed = new URL(url);
  if (
    parsed.protocol !== "https:" &&
    !(parsed.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname))
  )
    throw new Error("Supabase public URL requires HTTPS.");
  return {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(url),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(key),
  };
}
