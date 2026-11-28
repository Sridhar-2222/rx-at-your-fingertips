import { assertEquals } from "jsr:@std/assert";
import { parseReg, regReply } from "./hospital.ts";
Deno.test("reg full line", () => assertEquals(parseReg("REG Sridhar 55 Karimnagar 98765 43210"), { name: "Sridhar", age: 55, place: "Karimnagar", phone: "9876543210" }));
Deno.test("reg two names +91", () => assertEquals(parseReg("reg Rajitha Renukunta 48 Karimnagar +91 9876543210"), { name: "Rajitha Renukunta", age: 48, place: "Karimnagar", phone: "9876543210" }));
Deno.test("not reg", () => assertEquals(parseReg("REGISTER"), null));
Deno.test("reply has code", () => assertEquals(regReply({ name: "A", age: null, place: "", phone: "" }, "PA A", "H").includes("PA A"), true));
