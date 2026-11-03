import { parseDisplay, type Instrument, type ParseResult } from './device-display';

export interface OcrPass { text: string; confidence: number }
export interface DisplayOcrResult extends ParseResult { rawText: string }
export interface CropRect { x: number; y: number; width: number; height: number }
export const WHOLE_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };
export function combineDisplayOcr(instrument: Instrument, normal: OcrPass, inverted: OcrPass): DisplayOcrResult {
  const rawText = [normal.text, inverted.text].join('\n');
  const a = parseDisplay(instrument, normal.text), b = parseDisplay(instrument, inverted.text);
  if (!Number.isFinite(normal.confidence) || !Number.isFinite(inverted.confidence) || (normal.confidence + inverted.confidence) / 2 < 60)
    return { candidate: null, rawText, issues: ['image_unclear'] };
  if (a.candidate && b.candidate) {
    const keys = ['instrument', 'primary', 'secondary', 'pulse', 'unit'] as const;
    if (keys.some(key => a.candidate?.[key] !== b.candidate?.[key]))
      return { candidate: null, rawText, issues: ['ambiguous_multiple_values'] };
  }
  const accepted = a.candidate ? a : b.candidate ? b : null;
  return accepted ? { ...accepted, rawText } : { candidate: null, rawText, issues: [...new Set([...a.issues, ...b.issues])] };
}

// Normalised crop coordinates; extreme portrait crops must respect the 1600px ceiling.
export function displaySize(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw Error('image_unclear');
  const scale = Math.min(1600 / Math.max(width, height), Math.max(1, 900 / width));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
export function validateDisplayFile(file: Pick<File, 'type' | 'size'>): boolean {
  return file.type.startsWith('image/') && file.size > 0 && file.size <= 20 * 1024 * 1024;
}
export function clampCrop(crop: CropRect): CropRect {
  const width = Math.min(1, Math.max(0.02, crop.width)), height = Math.min(1, Math.max(0.02, crop.height));
  return { width, height, x: Math.max(0, Math.min(1 - width, crop.x)), y: Math.max(0, Math.min(1 - height, crop.y)) };
}
export function cropDisplay(image: HTMLCanvasElement, crop: CropRect): HTMLCanvasElement {
  const c = clampCrop(crop), size = displaySize(image.width * c.width, image.height * c.height);
  const canvas = document.createElement('canvas'); canvas.width = size.width; canvas.height = size.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw Error('image_unclear');
  ctx.drawImage(image, c.x * image.width, c.y * image.height, c.width * image.width, c.height * image.height, 0, 0, canvas.width, canvas.height);
  return canvas;
}
// Decode transiently and redraw immediately: no original file/EXIF or original object URL survives.
export async function decodeDisplay(file: File, signal: AbortSignal): Promise<HTMLCanvasElement> {
  if (!validateDisplayFile(file)) throw Error('file_invalid');
  const url = URL.createObjectURL(file), image = new Image();
  let rejectDecode: ((error: Error) => void) | undefined;
  const abort = () => { image.src = ''; rejectDecode?.(Error('cancelled')); };
  signal.addEventListener('abort', abort, { once: true });
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve(); image.onerror = () => reject(Error('image_unclear'));
      rejectDecode = reject;
      if (signal.aborted) { reject(Error('cancelled')); return; }
      image.src = url;
    });
    if (signal.aborted) throw Error('cancelled');
    const size = displaySize(image.naturalWidth, image.naturalHeight), canvas = document.createElement('canvas');
    canvas.width = size.width; canvas.height = size.height;
    const ctx = canvas.getContext('2d'); if (!ctx) throw Error('image_unclear');
    ctx.drawImage(image, 0, 0, size.width, size.height);
    return canvas;
  } finally { URL.revokeObjectURL(url); image.src = ''; signal.removeEventListener('abort', abort); }
}
export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('image_unclear')), 'image/png'));
}
export async function readDeviceDisplay(image: HTMLCanvasElement, instrument: Instrument, signal: AbortSignal): Promise<DisplayOcrResult> {
  let worker: Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>> | undefined;
  let terminated = false;
  const normal = document.createElement('canvas'), inverted = document.createElement('canvas');
  const terminate = () => {
    if (worker && !terminated) { terminated = true; void worker.terminate().catch(() => {}); }
    normal.width = normal.height = inverted.width = inverted.height = 0;
  };
  signal.addEventListener('abort', terminate, { once: true });
  try {
    if (signal.aborted) throw Error('cancelled');
    normal.width = inverted.width = image.width; normal.height = inverted.height = image.height;
    const ctx = normal.getContext('2d', { willReadFrequently: true }), inv = inverted.getContext('2d');
    if (!ctx || !inv) throw Error('image_unclear');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, normal.width, normal.height); let min = 255, max = 0;
    for (let i = 0; i < pixels.data.length; i += 4) {
      const gray = Math.round(0.299 * (pixels.data[i] ?? 0) + 0.587 * (pixels.data[i + 1] ?? 0) + 0.114 * (pixels.data[i + 2] ?? 0));
      pixels.data[i] = gray; min = Math.min(min, gray); max = Math.max(max, gray);
    }
    for (let i = 0; i < pixels.data.length; i += 4) {
      const gray = max > min ? Math.round(((pixels.data[i] ?? 0) - min) * 255 / (max - min)) : (pixels.data[i] ?? 0);
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray; pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    for (let i = 0; i < pixels.data.length; i += 4) pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 255 - (pixels.data[i] ?? 0);
    inv.putImageData(pixels, 0, 0);
    const { createWorker, PSM } = await import('tesseract.js');
    if (signal.aborted) throw Error('cancelled');
    // Same English/LSTM/browser worker configuration as the existing local chemist reader.
    worker = await createWorker('eng', 1, { workerBlobURL: true });
    if (signal.aborted) { terminate(); throw Error('cancelled'); }
    await worker.setParameters({ tessedit_char_whitelist: '0123456789.,%/:°CFcfmgdlLSsPpOoRrYyAaDdIiBbHhgGMmUu', tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    if (signal.aborted) throw Error('cancelled');
    const a = await worker.recognize(normal);
    if (signal.aborted) throw Error('cancelled');
    const b = await worker.recognize(inverted);
    if (signal.aborted) throw Error('cancelled');
    return combineDisplayOcr(instrument, { text: a.data.text, confidence: a.data.confidence }, { text: b.data.text, confidence: b.data.confidence });
  } finally { signal.removeEventListener('abort', terminate); if (worker && !terminated) { terminated = true; await worker.terminate(); } normal.width = normal.height = inverted.width = inverted.height = 0; }
}