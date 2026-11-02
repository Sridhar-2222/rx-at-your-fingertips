import { expect, test } from "bun:test";
import { publicSupabase, publicSupabaseDefines } from "../../config/public-supabase";

test("a clean deployment has the verified existing public connection", () => {
  const values = publicSupabaseDefines({});
  expect(JSON.parse(values["import.meta.env.VITE_SUPABASE_URL"]!)).toBe(
    "https://fsftbvchnifshndssowe.supabase.co",
  );
  expect(JSON.parse(values["import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY"]!)).toBe(
    publicSupabase.key,
  );
  expect(publicSupabase.key).toStartWith("sb_publishable_");
  expect(Object.keys(values)).toHaveLength(2);
});
test("complete environment pairs override together without mixing projects", () => {
  const custom = {
    VITE_SUPABASE_URL: "https://other.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  };
  expect(JSON.parse(publicSupabaseDefines(custom)["import.meta.env.VITE_SUPABASE_URL"]!)).toBe(
    custom.VITE_SUPABASE_URL,
  );
  expect(
    JSON.parse(
      publicSupabaseDefines({
        SUPABASE_URL: "https://runtime.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_runtime",
      })["import.meta.env.VITE_SUPABASE_URL"]!,
    ),
  ).toBe("https://runtime.supabase.co");
  expect(() => publicSupabaseDefines({ VITE_SUPABASE_URL: "https://other.supabase.co" })).toThrow(
    "together",
  );
  expect(() =>
    publicSupabaseDefines({ VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test" }),
  ).toThrow("together");
});
test("server secrets are never substituted into the browser", () => {
  for (const key of [
    "sb_secret_never_public",
    "not-a-key",
    `x.${btoa(JSON.stringify({ role: "service_role" }))}.x`,
  ])
    expect(() =>
      publicSupabaseDefines({
        VITE_SUPABASE_URL: "https://test.supabase.co",
        VITE_SUPABASE_PUBLISHABLE_KEY: key,
      }),
    ).toThrow("publishable");
  expect(() =>
    publicSupabaseDefines({ SUPABASE_SERVICE_ROLE_KEY: "sb_secret_ignore" }),
  ).not.toThrow();
  const anon = `x.${btoa(JSON.stringify({ role: "anon" }))}.x`;
  expect(() =>
    publicSupabaseDefines({
      SUPABASE_URL: "https://test.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: anon,
    }),
  ).not.toThrow();
});
