// Archived 13 Nov 2026 from the deployed Edge Function `google-places-search` v15
// (project fsftbvchnifshndssowe) before removal, so the function can be redeployed if ever needed.
// Verified unused: 0 references in the repository, absent from the published app bundle, no scheduled job calls it.
// Deploy again with: supabase functions deploy google-places-search (secret GOOGLE_PLACES_API_KEY required).

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const key = Deno.env.get("GOOGLE_PLACES_API_KEY");
  if (!key) return json({ error: "GOOGLE_PLACES_API_KEY is not set" }, 500);

  let body: { query?: unknown; district?: unknown; kind?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const query = String(body.query ?? "").trim().slice(0, 100);
  if (query.length < 2) return json({ error: "Query too short" }, 400);

  let district = String(body.district ?? "").trim().slice(0, 60);
  if (district === "అన్నీ" || district.toLowerCase() === "all") district = "";

  const kind = body.kind === "lab" ? "diagnostic lab" : "hospital";
  const textQuery = [query, kind, district].filter(Boolean).join(" ");

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": [
        "places.id",
        "places.displayName",
        "places.formattedAddress",
        "places.nationalPhoneNumber",
        "places.rating",
        "places.userRatingCount",
        "places.googleMapsUri",
        "places.currentOpeningHours.openNow",
      ].join(","),
    },
    body: JSON.stringify({ textQuery, languageCode: "te", regionCode: "IN", pageSize: 10 }),
  });

  if (!res.ok) return json({ error: "Google lookup failed", status: res.status }, 502);

  const data = await res.json();
  const results = (data.places ?? []).map((p: any) => ({
    id: p.id,
    name: p.displayName?.text ?? "",
    address: p.formattedAddress ?? "",
    phone: p.nationalPhoneNumber ?? null,
    rating: p.rating ?? null,
    ratingCount: p.userRatingCount ?? null,
    openNow: p.currentOpeningHours?.openNow ?? null,
    mapsUrl: p.googleMapsUri ?? null,
  }));

  return json({ results });
});
