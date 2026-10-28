/// <reference types="bun" />
import { expect, test } from "bun:test";
import { checklist, integrations, shops, STOCK_SHOPS, statusLabel, stockFeatures, stockUi } from "./stock-content";

test("only Shop 33 and Mega", () => {
  expect([...STOCK_SHOPS]).toEqual(["shop33", "mega"]);
});

test("source data, OCR and AI are never shown as connected", () => {
  for (const i of integrations) expect(i.status).not.toBe("planned");
  const src = integrations.find((i) => i.name.en.startsWith("Sai Stock database"))!;
  expect(src.status).toBe("not_connected");
  for (const f of stockFeatures.filter((f) => /OCR|AI/.test(f.title.en))) expect(f.status).toBe("not_built");
});

test("AppSheet is not paused and only stage 1 is done", () => {
  expect(integrations.find((i) => i.name.en === "AppSheet")!.status).toBe("running_elsewhere");
  expect(checklist.filter((c) => c.done).length).toBe(1);
});

test("every stock string has a Telugu translation", () => {
  const all = [
    ...Object.values(stockUi), ...Object.values(statusLabel),
    ...STOCK_SHOPS.flatMap((s) => [shops[s].name, shops[s].desc]),
    ...stockFeatures.flatMap((f) => [f.title, f.desc]),
    ...integrations.flatMap((i) => [i.name, i.detail]),
    ...checklist.map((c) => c.title),
  ];
  for (const s of all) expect(s.te.trim().length).toBeGreaterThan(0);
});
