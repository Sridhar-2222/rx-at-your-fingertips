import { assertEquals, assertThrows } from "jsr:@std/assert@1";
import { parseBill } from "./parse.ts";

Deno.test("reads a clean reply", () => {
  const b = parseBill('{"kind":"sale","bill_no":"123","bill_date":"2026-11-20","items":[{"name":"Dolo 650","qty":2,"amount":30}],"total":30,"unclear":[]}');
  assertEquals(b.bill_no, "123");
  assertEquals(b.bill_date, "2026-11-20");
  assertEquals(b.total, 30);
  assertEquals(b.items, [{ name: "Dolo 650", qty: 2, amount: 30 }]);
});

Deno.test("drops a bad date and non-numeric amounts", () => {
  const b = parseBill('{"kind":"sale","bill_date":"20/11/26","items":[{"name":"x","qty":"two","amount":"30"}],"total":"abc"}');
  assertEquals(b.bill_date, null);
  assertEquals(b.total, null);
  assertEquals(b.items, [{ name: "x", qty: null, amount: null }]);
});

Deno.test("accepts text around the JSON", () => {
  const b = parseBill('Here: {"kind":"sale","bill_no":"9","bill_date":null,"items":[],"total":5,"unclear":["bill_date"]} done');
  assertEquals(b.bill_no, "9");
  assertEquals(b.unclear, ["bill_date"]);
});

Deno.test("no JSON is a read failure", () => {
  assertThrows(() => parseBill("sorry, I cannot read this"));
});

Deno.test("kind: sale and purchase are kept, supplier only for purchase", () => {
  const s = parseBill('{"kind":"sale","bill_no":"1","bill_date":"2026-11-03","items":[],"total":10,"unclear":[]}');
  assertEquals(s.kind, "sale");
  assertEquals(s.supplier, null);
  const p = parseBill('{"kind":"purchase","supplier":"Sri Medicals","bill_no":"P9","bill_date":null,"items":[],"total":500,"unclear":[]}');
  assertEquals(p.kind, "purchase");
  assertEquals(p.supplier, "Sri Medicals");
});

Deno.test("product label, shelf or anything else is not_a_bill and carries no totals", () => {
  const label = parseBill('{"kind":"not_a_bill","bill_no":null,"items":[{"name":"Dolo 650","qty":1,"amount":30}],"total":30,"unclear":[]}');
  assertEquals(label.kind, "not_a_bill");
  assertEquals(label.total, null);
  assertEquals(label.items, []);
});

Deno.test("a missing or unknown kind counts as not_a_bill, never as a bill", () => {
  assertEquals(parseBill('{"total":99,"items":[]}').kind, "not_a_bill");
  assertEquals(parseBill('{"kind":"receipt","total":99}').kind, "not_a_bill");
});
