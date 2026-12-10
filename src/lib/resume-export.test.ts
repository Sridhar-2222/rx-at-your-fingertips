import { expect, test } from "bun:test";
import { resumeDocBlob, resumeFileName, resumeHtml, resumeText } from "./resume-export";
const r = { name: "Ravi <b>K</b>", headline: "Driver", experience: "5 years\nCity & highway", skills: ["Auto", "", "Goods"] };
test("html escapes markup and keeps line breaks; empty fields are omitted", () => {
  const h = resumeHtml(r);
  expect(h).toContain("Ravi &lt;b&gt;K&lt;/b&gt;"); expect(h).not.toContain("<b>K</b>");
  expect(h).toContain("5 years<br>City &amp; highway"); expect(h).toContain("Auto, Goods"); expect(h).not.toContain("Qualification");
});
test("text and file names are safe and Telugu names survive", () => {
  expect(resumeText(r)).toContain("Skills: Auto, Goods");
  expect(resumeFileName({ name: "రవి కుమార్" }, "doc")).toBe("రవి_కుమార్.doc");
  expect(resumeFileName({ name: "///" }, "html")).toBe("resume.html");
});
test("word-compatible blob has the msword type and the content", async () => {
  const b = resumeDocBlob(r); expect(b.type).toBe("application/msword"); expect(await b.text()).toContain("Driver");
});
