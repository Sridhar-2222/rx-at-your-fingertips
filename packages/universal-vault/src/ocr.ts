// On-phone OCR for the generic vault (browser only): reads a photo with Tesseract.js, loaded on first use, so the
// photo never leaves the device. PDFs and HEIC photos are stored without reading (Chrome on Android cannot decode HEIC).
// Rx Fingertip uses its own reader with glare correction (src/lib/chemist-photo-ocr.ts); this is the plain version.
export const readableOnPhone = (type: string) => /^image\/(jpeg|png|webp)$/.test(type);

export type OcrResult = { text: string; confidence: number };

export async function readPhotoText(file: Blob & { type: string }, lang = "eng"): Promise<OcrResult> {
  if (!readableOnPhone(file.type)) return { text: "", confidence: 0 };
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker(lang);
  try {
    const { data } = await worker.recognize(file);
    return { text: data.text ?? "", confidence: data.confidence ?? 0 };
  } finally {
    await worker.terminate();
  }
}
