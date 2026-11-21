import { expect, test } from "bun:test";
import { parsePatient } from "./patient-say";

test("name, age and sex from one sentence", () => {
  expect(parsePatient("Ravi Kumar 45 male")).toEqual({ name: "Ravi Kumar", age: "45", sex: "male" });
  expect(parsePatient("లక్ష్మి 60 స్త్రీ")).toEqual({ name: "లక్ష్మి", age: "60", sex: "female" });
  expect(parsePatient("Sita, age 8 years, girl")).toEqual({ name: "Sita", age: "8", sex: "female" });
  expect(parsePatient("Ramesh")).toEqual({ name: "Ramesh", age: "", sex: "" });
});
