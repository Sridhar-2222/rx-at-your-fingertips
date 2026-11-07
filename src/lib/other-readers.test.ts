import { expect, test } from "bun:test";
import { openaiBody, openaiError, openaiFields, visionBody, visionError, visionFields } from "./other-readers-core";
import { planForError } from "./photo-check";
import { READER_ROUTE, READ_LANES } from "./photo-check";

const img = (side: string) => ({ mime: "image/jpeg", data: "QUJD", side });

test("OpenAI request: images as data links, the shared instruction, a strict answer shape, no guessed model", () => {
  const b = openaiBody("model-from-settings", [img("front"), img("back")]);
  expect(b.model).toBe("model-from-settings");
  expect(b.response_format.json_schema.strict).toBe(true);
  expect(b.messages[0]!.content.filter((c) => c.type === "image_url").length).toBe(2);
  expect(JSON.stringify(b)).toContain("data:image/jpeg;base64,QUJD");
  expect(JSON.stringify(b)).toContain("never guess");
});

test("OpenAI answers are checked like Claude's; refusals and cut-offs fill nothing", () => {
  const ok = { choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ product_name: "Dolo", strength: "650 mg", pack: "", batch: "D1", expiry_date: "2027-08-31", mrp: "33" }) } }] };
  expect(openaiFields(ok)).toMatchObject({ product_name: "Dolo", batch: "D1", mrp: 33 });
  expect(() => openaiFields({ choices: [{ message: { refusal: "no", content: null } }] })).toThrow("blocked");
  expect(() => openaiFields({ choices: [{ finish_reason: "length", message: { content: "{" } }] })).toThrow("truncated");
  expect(() => openaiFields({})).toThrow("bad_response");
});

test("OpenAI and Vision failures: key/credit/model problems mean not set up; busy means retry", () => {
  expect(openaiError(401, undefined)).toBe("not_configured");
  expect(openaiError(404, "model_not_found")).toBe("not_configured");
  expect(openaiError(429, "insufficient_quota")).toBe("not_configured");
  expect(planForError(openaiError(429, "rate_limit_exceeded"))).toBe("retry_later");
  expect(visionError(403)).toBe("not_configured");
  expect(planForError(visionError(503))).toBe("retry_later");
});

test("Google Vision OCR text goes through the phone OCR's own label rules, front and back kept apart", () => {
  const body = visionBody([img("front"), img("back")]);
  expect(body.requests[0]!.features[0]!.type).toBe("TEXT_DETECTION");
  const f = visionFields({ responses: [
    { fullTextAnnotation: { text: "DOLO 650\nParacetamol Tablets IP 650 mg" } },
    { fullTextAnnotation: { text: "B.No. DOB3456\nEXP. 08/2027\nM.R.P. Rs. 33.60" } },
  ] }, [img("front"), img("back")]);
  expect(f.batch).toBe("DOB3456");
  expect(f.expiry_date).toBe("2027-08-31");
  expect(Number(f.mrp)).toBe(33.6);
  expect(Object.keys(f).every((k) => ["product_name", "strength", "pack", "batch", "expiry_date", "mrp"].includes(k))).toBe(true);
  expect(() => visionFields({ responses: [{}] }, [img("front"), img("back")])).toThrow("bad_response");
  expect(() => visionFields({ responses: [{ fullTextAnnotation: { text: "" } }] }, [img("front")])).toThrow("bad_response");
});

test("each comparison reader has its route and pace", () => {
  expect(READER_ROUTE.openai).toBe("/api/openai-read");
  expect(READER_ROUTE.gvision).toBe("/api/vision-read");
  expect(READ_LANES.phone_ocr).toBe(1);
});
