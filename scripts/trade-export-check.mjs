import assert from "node:assert/strict";
import { csvCell, orderCsv, orderExportName, downloadOrder } from "../src/lib/trade-export.ts";
const item = {
  product_name: 'Dolo, "650"',
  requested_qty: 10,
  confirmed_qty: 7,
  confirmed_rate: 0,
  gst_percent: 0,
  batch: "B1",
  expiry_date: "2027-03-31",
};
const order = {
  id: "order-1",
  created_at: "2026-11-02T01:00:00Z",
  status: "part_fulfilled",
  note: "Check\npacking",
  order_items: [item],
};
const csv = orderCsv(order);
assert.ok(csv.startsWith("\uFEFF"));
assert.ok(csv.includes('"Dolo, ""650"""'));
assert.ok(csv.includes('"10","7","0","0","B1"'));
assert.ok(csv.includes('"Check\npacking"'));
assert.equal(csvCell(null), '""');
for (const text of ["=1+1", "+SUM(A1:A2)", "-2+3", "@SUM(A1)", '\t=HYPERLINK("x")', " \r@SUM(A1)"])
  assert.ok(csvCell(text).startsWith("\"'"));
assert.equal(csvCell("పారాసిటమాల్"), '"పారాసిటమాల్"');
assert.equal(orderExportName("../../=bad"), "fingertip-order-bad.csv");
assert.equal(orderCsv({ ...order, order_items: [] }).split("\r\n").length, 2);
const events = [];
globalThis.document = {
  createElement: () => ({
    click() {
      events.push("click");
    },
    remove() {
      events.push("remove");
    },
  }),
  body: {
    appendChild() {
      events.push("append");
    },
  },
};
globalThis.window = {
  setTimeout(fn) {
    events.push("cleanup-scheduled");
    fn();
  },
};
const create = URL.createObjectURL,
  revoke = URL.revokeObjectURL;
URL.createObjectURL = () => "blob:test";
URL.revokeObjectURL = (u) => events.push(u);
downloadOrder(order);
assert.deepEqual(events, ["append", "click", "remove", "cleanup-scheduled", "blob:test"]);
URL.createObjectURL = create;
URL.revokeObjectURL = revoke;
console.log(
  "Trade export checks passed: CSV values, Telugu, quoting, formula protection, filename, download and cleanup.",
);
