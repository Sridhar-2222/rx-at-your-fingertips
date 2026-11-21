import { describe, expect, it } from "vitest";
import { parseSpokenList } from "./spoken-list";

const p = (s: string) => parseSpokenList(s).map((l) => `${l.name} × ${l.qty}`);

describe("medicine list said in one go", () => {
  it("with units, no commas (as speech comes)", () => {
    expect(p("Dolo 650 10 strips Pan 40 5 strips Telma 40 2 strips")).toEqual(["dolo 650 × 10", "pan 40 × 5", "telma 40 × 2"]);
  });
  it("commas and 'and'", () => {
    expect(p("Shortage: Dolo 650 10 strips, Pan 40 5 strips and Azithral 500")).toEqual(["dolo 650 × 10", "pan 40 × 5", "azithral 500 × 1"]);
  });
  it("two numbers without a unit: the last is the quantity", () => {
    expect(p("Pan 40 5 Telma 40 3")).toEqual(["pan 40 × 5", "telma 40 × 3"]);
  });
  it("number words and quantity first", () => {
    expect(p("order dolo 650 ten strips, two boxes ORS")).toEqual(["dolo 650 × 10", "ors × 2"]);
    expect(p("10 x Crocin, Pan 40 x 3")).toEqual(["crocin × 10", "pan 40 × 3"]);
  });
  it("Telugu", () => {
    expect(p("డోలో 650 పది స్ట్రిప్స్ పాన్ 40 ఐదు స్ట్రిప్స్ మరియు టెల్మా 40")).toEqual(["డోలో 650 × 10", "పాన్ 40 × 5", "టెల్మా 40 × 1"]);
  });
  it("nothing useful", () => {
    expect(p("")).toEqual([]);
    expect(p("10 strips")).toEqual([]);
  });
});
