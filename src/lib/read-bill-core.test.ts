import { describe, expect, test } from "bun:test";
import { parseReadBill } from "./read-bill-core";

describe("reading one bill photo", () => {
  test("keeps sale and purchase kinds; anything else is not a bill", () => {
    expect(parseReadBill('{"kind":"purchase","supplier":"Sri Medico","items":[],"total":10}').kind).toBe("purchase");
    expect(parseReadBill('{"kind":"sale","items":[],"total":10}').kind).toBe("sale");
    expect(parseReadBill('{"kind":"prescription","total":500}').kind).toBe("not_a_bill");
    expect(parseReadBill('{"total":500}').kind).toBe("not_a_bill");
  });
  test("drops a bad date, keeps trimmed supplier, flags unclear fields", () => {
    const r = parseReadBill('x {"kind":"purchase","supplier":"  Sri Medico  ","bill_date":"20/11/26","unclear":["bill_date"],"items":[],"total":1} y');
    expect(r.supplier).toBe("Sri Medico");
    expect(r.bill_date).toBeNull();
    expect(r.unsure).toBe(true);
  });
  test("no JSON is a read failure", () => {
    expect(() => parseReadBill("sorry, cannot read")).toThrow();
  });
});
