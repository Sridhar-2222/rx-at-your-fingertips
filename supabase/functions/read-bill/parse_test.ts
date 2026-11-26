import { assertEquals, assertThrows } from "jsr:@std/assert@1";
import { parseBill } from "./parse.ts";

Deno.test("reads a clean reply", () => {
  const b = parseBill('{"bill_no":"123","bill_date":"2026-11-20","items":[{"name":"Dolo 650","qty":2,"amount":30}],"total":30,"unclear":[]}');
  assertEquals(b.bill_no, "123");
  assertEquals(b.bill_date, "2026-11-20");
  assertEquals(b.total, 30);
  assertEquals(b.items, [{ name: "Dolo 650", qty: 2, amount: 30 }]);
});

Deno.test("drops a bad date and non-numeric amounts", () => {
  const b = parseBill('{"bill_date":"20/11/26","items":[{"name":"x","qty":"two","amount":"30"}],"total":"abc"}');
  assertEquals(b.bill_date, null);
  assertEquals(b.total, null);
  assertEquals(b.items, [{ name: "x", qty: null, amount: null }]);
});

Deno.test("accepts text around the JSON", () => {
  const b = parseBill('Here: {"bill_no":"9","bill_date":null,"items":[],"total":5,"unclear":["bill_date"]} done');
  assertEquals(b.bill_no, "9");
  assertEquals(b.unclear, ["bill_date"]);
});

Deno.test("no JSON is a read failure", () => {
  assertThrows(() => parseBill("sorry, I cannot read this"));
});

Deno.test("keeps the kind: sale or purchase", () => {
  assertEquals(parseBill('{"kind":"purchase","supplier":"Sri Medico Agencies","items":[],"total":10}').kind, "purchase");
  assertEquals(parseBill('{"kind":"sale","items":[],"total":10}').kind, "sale");
});

Deno.test("product label, prescription or anything unknown is not_a_bill", () => {
  assertEquals(parseBill('{"kind":"not_a_bill","total":null}').kind, "not_a_bill");
  assertEquals(parseBill('{"kind":"prescription","total":500}').kind, "not_a_bill");
  assertEquals(parseBill('{"total":500}').kind, "not_a_bill");
});

Deno.test("keeps the supplier name", () => {
  assertEquals(parseBill('{"kind":"purchase","supplier":"  Sri Medico  ","items":[],"total":1}').supplier, "Sri Medico");
});
