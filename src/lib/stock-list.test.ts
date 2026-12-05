import { describe, expect, test } from "bun:test";
import { headerMap, parseStockText, stockRowsToLines } from "./stock-list";

describe("stock list import", () => {
  test("Excel rows with a header in any order", () => {
    const rows = [["S.No", "Product Name", "Batch", "Exp", "Qty", "MRP", "Rack", "Company"], [1, "Dolo 650", "dl12", "06/27", 10, "32.00", "A3", "Micro Labs"], ["", "Total", "", "", 10, "", "", ""]];
    expect(stockRowsToLines(rows)).toEqual([{ name: "Dolo 650", qty: 10, mrp: 32, rate: null, batch: "DL12", expiry: "2027-06-30", rack: "A3", manufacturer: "Micro Labs", distributor: null, ingredients: [] }]);
  });
  test("Meta AI reply in the default order, ? stays empty", () => {
    const l = parseStockText("Here is the list:\nDolo 650 | 10 | 32 | DL12 | 06/27 | A3 | Paracetamol 650 mg\nPan 40 | ? | 155 | ? | ? | ? | ?");
    expect(l.length).toBe(2);
    expect(l[0]).toMatchObject({ name: "Dolo 650", qty: 10, mrp: 32, rack: "A3", ingredients: [{ name: "paracetamol", strength: 650, unit: "mg" }] });
    expect(l[1]).toMatchObject({ name: "Pan 40", qty: null, mrp: 155, batch: null, expiry: null, rack: null, ingredients: [] });
  });
  test("CSV with a header and a purchase rate", () => {
    const l = parseStockText("name,qty,rate,mrp,supplier\nAzee 500,5,60.5,95,Sri Pharma");
    expect(l[0]).toMatchObject({ name: "Azee 500", qty: 5, rate: 60.5, mrp: 95, distributor: "Sri Pharma" });
  });
  test("header detection needs a name column", () => {
    expect(headerMap(["qty", "mrp"])).toBeNull();
    expect(headerMap(["Item", "Quantity"])).toEqual(["name", "qty"]);
  });
});
