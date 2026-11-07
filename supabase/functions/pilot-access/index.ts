// pilot-access: RETIRED 7 Nov 2026 (owner: "replace pilot codes with proper sign-in", "For pilot, OTP only").
// The short pilot codes (101/102), shared shop accounts ("33", "mega") and phone-only test accounts could be guessed,
// so this function no longer signs anyone in. People sign in with a one-time code sent to their email (/auth), and
// shop owners add staff by email (My pharmacy → Staff). Phones already signed in keep their session; shop records
// belong to the shop and are unchanged. The previous version is kept in supabase/backups/20261107-pilot-access-before-retirement.ts.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  return new Response(JSON.stringify({ error: "codes_retired", message: "Pilot codes are no longer used. Sign in with your email." }), {
    status: 410,
    headers: { ...cors, "content-type": "application/json" },
  });
});
