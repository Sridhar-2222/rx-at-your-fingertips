import { expect, test } from "bun:test";
import { cleanWord, looksLikeMedicine, rupees, rupeesToPaise, template, TEMPLATES, validWord, errorText } from "./bs-shop";

test("bs-shop templates and helpers", () => {
  expect(template("matching").sections[0]!.en).toBe("Blouse pieces");
  expect(template("nope").kind).toBe("other");
  for (const t of TEMPLATES) expect(t.sections.length > 0 && t.name.te.length > 0).toBe(true);
  expect(looksLikeMedicine("Dolo 650 tablet")).toBe(true);
  expect(looksLikeMedicine("జ్వరం మాత్ర")).toBe(true);
  expect(looksLikeMedicine("Red silk blouse piece", "Silk")).toBe(false);
  expect(cleanWord(" lak-shmi 1 ")).toBe("LAKSHMI1");
  expect(validWord("AB")).toBe(false);
  expect(validWord("LAKSHMI")).toBe(true);
  expect(rupeesToPaise("4,800")).toBe(480000);
  expect(rupeesToPaise("₹ 99.5")).toBe(9950);
  expect(rupeesToPaise("")).toBeNull();
  expect(Number.isNaN(rupeesToPaise("abc"))).toBe(true);
  expect(rupees(480000)).toBe("₹4,800");
  expect(errorText("ERROR: medicine_not_allowed", false)).toContain("Medicines");
});

import { parseCustomerSpeech, parseProductSpeech } from "./bs-shop";
test("bs-shop voice parsing", () => {
  expect(parseProductSpeech("red silk blouse piece 350 rupees")).toEqual({ name: "red silk blouse piece", price: "350" });
  expect(parseProductSpeech("Pochampally silk 4,800")).toEqual({ name: "Pochampally silk", price: "4800" });
  expect(parseProductSpeech("cotton fall")).toEqual({ name: "cotton fall", price: "" });
  expect(parseCustomerSpeech("Sridhar 55 Karimnagar 98765 43210")).toEqual({ name: "Sridhar", age: "55", place: "Karimnagar", phone: "9876543210" });
  expect(parseCustomerSpeech("Rajitha Reddy, 42 years, Huzurabad, phone 9123456789")).toEqual({ name: "Rajitha Reddy", age: "42", place: "Huzurabad", phone: "9123456789" });
  expect(parseCustomerSpeech("Lakshmi").name).toBe("Lakshmi");
});

import { detailLines, FIELD_LABEL, names, priceText, shareText } from "./bs-shop";
test("bs-shop details, names and sharing", () => {
  expect(names({ name: "Silk saree", name_te: "పట్టు చీర" }, true)).toEqual({ main: "పట్టు చీర", other: "Silk saree" });
  expect(names({ name: "Silk saree", name_te: "పట్టు చీర" }, false)).toEqual({ main: "Silk saree", other: "పట్టు చీర" });
  expect(names({ name: "Silk saree", name_te: "" }, true)).toEqual({ main: "Silk saree", other: null });
  const p = { name: "Rice", price_paise: 6000, brand: "India Gate", unit: "1 kg", note: "New stock", colour: "x" };
  expect(detailLines(p, template("kirana").fields, false)).toEqual(["Brand: India Gate", "Per 1 kg", "New stock"]);
  expect(detailLines(p, template("kirana").fields, true)[0]).toBe("బ్రాండ్: India Gate");
  expect(priceText(6000, "1 kg")).toBe("₹60 / 1 kg");
  expect(priceText(null, "kg")).toBe("");
  for (const t of TEMPLATES) for (const f of t.fields) expect(FIELD_LABEL[f].te.length > 0).toBe(true);
  const shop = { name: "Lakshmi Silks", name_te: "లక్ష్మి సిల్క్స్", area: "Kaman", word: "LAKSHMI" };
  const s = shareText(shop, "https://x/shop/LAKSHMI?p=1", false, { name: "Silk saree", name_te: "పట్టు చీర", price_paise: 480000 });
  expect(s).toContain("Lakshmi Silks (లక్ష్మి సిల్క్స్) · Kaman");
  expect(s).toContain("Silk saree (పట్టు చీర) · ₹4,800");
  expect(s).toContain("Made with Fingertip");
  const shopText = shareText(shop, "https://x/shop/LAKSHMI", true);
  expect(shopText).toContain("https://x/shop/LAKSHMI");
  expect(shopText).not.toContain("wa.me");
  expect(shopText).not.toContain("917842449808");
});
