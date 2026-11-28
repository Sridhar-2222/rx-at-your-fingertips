import { assertEquals } from "jsr:@std/assert@1";
import { isHeldStatus, signalsOf } from "./guard.ts";

Deno.test("v18 guard: scam-like words are found", () => {
  assertEquals(signalsOf("click https://bit.ly/xyz to claim"), ["link"]);
  assertEquals(signalsOf("visit www.free-gift.in now"), ["link"]);
  assertEquals(signalsOf("sbi-kyc-update.com"), ["link", "bank"]);
  assertEquals(signalsOf("please share the OTP you got"), ["otp"]);
  assertEquals(signalsOf("మీకు వచ్చిన ఓటీపీ చెప్పండి"), ["otp"]);
  assertEquals(signalsOf("send money on gpay, refund pending"), ["money"]);
  assertEquals(signalsOf("you won a lottery prize"), ["money"]);
  assertEquals(signalsOf("give your account number and IFSC"), ["bank"]);
  assertEquals(signalsOf("బ్యాంక్ వివరాలు పంపండి"), ["bank"]);
  assertEquals(signalsOf("Your KYC expired, share card number and CVV"), ["bank"]);
});

Deno.test("v18 guard: ordinary bot messages pass", () => {
  for (const t of ["AUTO", "ఆటో", "బస్ స్టాండ్ ఆటో", "SBI bank daggara", "bank", "red silk saree 350", "silk saree rs 450",
    "SHOP", "MYSHOP", "SEVA", "2", "hi", "నేను కింద ఉన్నాను", "Lakshmi Silks Karimnagar", "my PIN is 4821", "₹200 fare ok", "LATER",
    "Dr. Rao clinic", "Vol. 2", "e.g. kaman"]) {
    assertEquals(signalsOf(t), [], t);
  }
});

Deno.test("v18 guard: held statuses", () => {
  assertEquals([isHeldStatus("flagged"), isHeldStatus("blocked"), isHeldStatus("cleared"), isHeldStatus("ok"), isHeldStatus(null)], [true, true, false, false, false]);
});
