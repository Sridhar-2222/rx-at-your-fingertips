import { assertEquals } from "jsr:@std/assert@1";
import { parsePayload } from "./bot.ts";

// Meta's December pricing-policy notice arrives as an account_update change (same envelope as VOLUME_BASED_PRICING_TIER_UPDATE).
// The exact body is NOT confirmed from Meta docs, so these pin the safe behaviour for any shape: accepted, no messages, no crash.
const wrap = (value: unknown, field = "account_update") => ({ object: "whatsapp_business_account", entry: [{ id: "1", changes: [{ field, value }] }] });

Deno.test("meta pricing-policy update (new field) is accepted and ignored safely", () => {
  const p = wrap({ event: "SERVICE_PRICING_POLICY_UPDATE", service_pricing_policy_info: { covered: true, effective_date: "2026-12-02" } });
  assertEquals(parsePayload(p), { messages: [], statuses: [] });
});
Deno.test("meta pricing-policy update with only the deprecated field, or both, is also safe", () => {
  assertEquals(parsePayload(wrap({ event: "SERVICE_PRICING_POLICY_UPDATE", service_pricing_policy: { covered: true } })), { messages: [], statuses: [] });
  assertEquals(parsePayload(wrap({ event: "SERVICE_PRICING_POLICY_UPDATE", service_pricing_policy: "x", service_pricing_policy_info: null })), { messages: [], statuses: [] });
});
Deno.test("a real message in the same delivery as a pricing event still gets through", () => {
  const p = { object: "whatsapp_business_account", entry: [{ id: "1", changes: [
    { field: "account_update", value: { event: "SERVICE_PRICING_POLICY_UPDATE", service_pricing_policy_info: {} } },
    { field: "messages", value: { metadata: { phone_number_id: "9" }, messages: [{ id: "m1", from: "919876543210", type: "text", text: { body: "hi" } }] } },
  ] }] };
  assertEquals(parsePayload(p).messages.map((m) => m.id), ["m1"]);
});
