import { test, expect } from "bun:test";
import { purchaseSignals, type PurchaseLine } from "./purchase-advisor";
const line: PurchaseLine = {invoiceId:"a",lineId:"1",productKey:"sku-pack",date:"2026-09-01",quantity:10,freeQuantity:2,netCost:120};
test("old purchase prompts verification, never claims actual stock",()=>{
 const [r]=purchaseSignals([line],"2026-12-01");
 expect(r.flags).toContain("older_purchase_check"); expect(r.actualStock).toBeNull(); expect(r.units).toBe(12);
});
test("duplicate invoice lines are rejected",()=>expect(()=>purchaseSignals([line,line],"2026-12-01")).toThrow());
test("unit cost includes free quantity",()=>{
 const [r]=purchaseSignals([line,{...line,invoiceId:"b",date:"2026-10-01",netCost:144}],"2026-12-01");
 expect(r.rateChangePct).toBeCloseTo(20); expect(r.flags).toContain("unit_cost_increase");
});
test("future records rejected",()=>expect(()=>purchaseSignals([line],"2026-08-01")).toThrow());
