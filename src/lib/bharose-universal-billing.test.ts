import { describe, expect, test } from "bun:test";
import { newDraft, repeatBill, estimateDraft, type PreviousBill, type CatalogLine } from "./bharose-universal-billing";

const scope = { businessId: "shop-a", customerId: "customer-a" };
const bill: PreviousBill = { ...scope, id: "bill-1", status: "final", lines: [{productId:"item-1",quantity:2}] };
const item: CatalogLine = {businessId:"shop-a", productId:"item-1", active:true, available:true, unitPricePaise:12550};

describe("Bharose universal billing", () => {
  test("a new customer requirement remains a draft", () => {
    expect(newDraft(scope,bill.lines)).toEqual({...scope,status:"draft",lines:bill.lines});
  });
  test("previous final bill can be reused with explicit consent; original not mutated", () => {
    const result=repeatBill(scope,bill,true);
    expect(result.sourceBillId).toBe("bill-1");
    expect(result.status).toBe("draft");
    result.lines[0]!.quantity=3;
    expect(bill.lines[0]!.quantity).toBe(2);
  });
  test("no consent means no reuse", () => {
    expect(()=>repeatBill(scope,bill,false)).toThrow("consent_required");
  });
  test("reject another customer's or another shop's bill", () => {
    expect(()=>repeatBill({...scope,customerId:"customer-b"},bill,true)).toThrow("bill_not_accessible");
    expect(()=>repeatBill({...scope,businessId:"shop-b"},bill,true)).toThrow("bill_not_accessible");
  });
  test("reject void bill", () => {
    expect(()=>repeatBill(scope,{...bill,status:"void"},true)).toThrow("bill_not_final");
  });
  test("reject empty, negative, fractional, unsafe and duplicate quantity inputs", () => {
    expect(()=>newDraft(scope,[])).toThrow("invalid_line_count");
    for (const quantity of [0,-1,1.5,Infinity,100001]) {
      expect(()=>newDraft(scope,[{productId:"item-1",quantity}])).toThrow("invalid_quantity");
    }
    expect(()=>newDraft(scope,[...bill.lines,...bill.lines])).toThrow("duplicate_product");
  });
  test("estimate using current catalog price and integer paise", () => {
    const result=estimateDraft(repeatBill(scope,bill,true),[item]);
    expect(result.subtotalPaise).toBe(25100);
    expect(result.complete).toBe(true);
  });
  test("unavailable, inactive or missing item remains visible and unresolved", () => {
    for (const catalog of [[],[{...item,available:false}],[{...item,active:false}],[{...item,businessId:"shop-b"}]]) {
      const result=estimateDraft(newDraft(scope,bill.lines),catalog);
      expect(result.lines[0]!.status).toBe("needs_review");
      expect(result.lines[0]!.amountPaise).toBeNull();
      expect(result.complete).toBe(false);
    }
  });
  test("invalid price or overflow cannot produce a quote", () => {
    const draft=newDraft(scope,bill.lines);
    for (const unitPricePaise of [-1,0.5,Infinity]) {
      expect(()=>estimateDraft(draft,[{...item,unitPricePaise}])).toThrow("invalid_price");
    }
    expect(()=>estimateDraft(draft,[{...item,unitPricePaise:Number.MAX_SAFE_INTEGER}])).toThrow("amount_overflow");
  });
  test("ambiguous duplicate catalogue rows rejected", () => {
    expect(()=>estimateDraft(newDraft(scope,bill.lines),[item,item])).toThrow("duplicate_catalog_product");
  });
});
