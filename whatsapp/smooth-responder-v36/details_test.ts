import { assertEquals } from "jsr:@std/assert@1";
import { personFrom, placeFrom } from "./details.ts";
Deno.test("details: worker one line, typed with commas", () => {
  assertEquals(personFrom("రమేష్, 32, కరీంనగర్ మంకమ్మతోట"), { name: "రమేష్", age: 32, village: "కరీంనగర్", area: "మంకమ్మతోట" });
});
Deno.test("details: worker one line, spoken", () => {
  assertEquals(personFrom("నా పేరు రమేష్ వయసు 32 కరీంనగర్ మంకమ్మతోట లో ఉంటాను"), { name: "రమేష్", age: 32, village: "కరీంనగర్", area: "మంకమ్మతోట" });
  assertEquals(personFrom("Ramesh 28 years Manakondur"), { name: "Ramesh", age: 28, village: "Manakondur", area: undefined });
});
Deno.test("details: only a place, or name + place", () => {
  assertEquals(personFrom("మానకొండూర్"), { village: "మానకొండూర్", area: undefined });
  assertEquals(personFrom("Ravi Karimnagar"), { name: "Ravi", village: "Karimnagar", area: undefined });
});
Deno.test("details: employer place", () => {
  assertEquals(placeFrom("కరీంనగర్, మంకమ్మతోట"), { village: "కరీంనగర్", area: "మంకమ్మతోట" });
  assertEquals(placeFrom("ఊరు కరీంనగర్ ఏరియా జ్యోతినగర్"), { village: "కరీంనగర్", area: "జ్యోతినగర్" });
  assertEquals(placeFrom("Karimnagar"), { village: "Karimnagar", area: undefined });
});
