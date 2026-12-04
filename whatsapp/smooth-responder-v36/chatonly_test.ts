import { assert, assertEquals } from "jsr:@std/assert@1";
import { cleanBody, hostsFrom, stripPageLinks } from "./chatonly.ts";

const H = hostsFrom("https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app");

Deno.test("chatonly: a sentence leading to our page is cut; the rest of the message stays", () => {
  const r = stripPageLinks("Joining on WhatsApp opens soon. For now join here: https://rx-fingertip.lovable.app/seva\nSend 0 for the menu.", H);
  assertEquals(r, { text: "Joining on WhatsApp opens soon.\nSend 0 for the menu.", cut: 1 });
  const r2 = stripPageLinks("🎉 Ready!\nShop page (QR poster there): https://rx-fingertip.lovable.app/shop/SAI\n— Fingertip", H);
  assertEquals(r2.text, "🎉 Ready!\n— Fingertip");
  const r3 = stripPageLinks("🔐 Tap:\nhttps://fingertip-vault.lovable.app/go/abc\nNeed it again?", H);
  assertEquals(r3.text, "🔐 Tap:\nNeed it again?");
});

Deno.test("chatonly: the link page, other sites and plain text are left alone", () => {
  for (const t of ["Open https://rx-fingertip.lovable.app/whatsapp-link and send LINK 123456.", "Share: https://wa.me/917842449808?text=SAI", "Map: https://maps.google.com/?q=1,2", "No links here."]) {
    assertEquals(stripPageLinks(t, H), { text: t, cut: 0 });
  }
});

Deno.test("chatonly: the configured app address counts too; an empty result never sends an empty message", () => {
  const r = stripPageLinks("https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app/roles/patient", H);
  assertEquals(r.cut, 1);
  assert(r.text.length > 0);
});

Deno.test("chatonly: text, interactive body and captions are all cleaned", () => {
  const b = cleanBody({ type: "interactive", interactive: { body: { text: "Hi. See https://rx-fingertip.lovable.app/today" } }, image: { caption: "x https://rx-fingertip.lovable.app/a" } }, H);
  assertEquals(b.cut, 2);
  assertEquals((b.body as any).interactive.body.text, "Hi.");
});
