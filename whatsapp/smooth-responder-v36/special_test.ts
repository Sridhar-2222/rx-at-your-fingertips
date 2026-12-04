import { assertEquals } from "jsr:@std/assert@1";
import { specialNoticeBody } from "./special.ts";
Deno.test("weekly special notice carries only a count", () => {
  const b = specialNoticeBody({ phone: "919876543210", open_count: 3, lang: "en" }) as { template: { name: string; components: { parameters: { text: string }[] }[] } };
  assertEquals(b.template.name, "app_notice");
  assertEquals(b.template.components[0]!.parameters[0]!.text, "SD 3");
});
Deno.test("bad number or zero count sends nothing", () => {
  assertEquals(specialNoticeBody({ phone: "12", open_count: 3 }), null);
  assertEquals(specialNoticeBody({ phone: "919876543210", open_count: 0 }), null);
});
