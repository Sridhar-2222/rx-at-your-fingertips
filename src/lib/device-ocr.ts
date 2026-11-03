import { parseDisplay, type Instrument, type ParseResult } from './device-display';

export interface OcrPass { text: string; confidence: number }
export interface DisplayOcrResult extends ParseResult { rawText: string }
export interface CropRect { x: number; y: number; width: number; height: number }
export const WHOLE_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };
export function combineDisplayOcr(instrument: Instrument, normal: OcrPass, inverted: OcrPass): DisplayOcrResult {
  const rawText = [normal.text, inverted.text].join('\n');
  const a = parseDisplay(instrument, normal.text), b = parseDisplay(instrument, inverted.text);
  if (a.candidate && b.candidate) {
    const keys = ['instrument', 'primary', 'secondary', 'pulse', 'unit'] as const;
    if (keys.some(key => a.candidate?.[key] !== b.candidate?.[key]))
      return { candidate: null, rawText, issues: ['ambiguous_multiple_values'] };
  }
  const accepted = a.candidate ? a : b.candidate ? b : null;
  const confidence = (value: number) => Number.isFinite(value) ? value : -Infinity;
  const best = accepted ? Math.max(a.candidate ? confidence(normal.confidence) : -Infinity, b.candidate ? confidence(inverted.confidence) : -Infinity) : Math.max(confidence(normal.confidence), confidence(inverted.confidence));
  if (accepted) return best >= 60 ? { ...accepted, rawText } : { candidate: null, rawText, issues: ['image_unclear'] };
  return { candidate: null, rawText, issues: [...new Set([...a.issues, ...b.issues, ...(best < 60 ? ['image_unclear'] : [])])] };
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
  // Cancellation must also stop the worker while createWorker is still loading its model.
  const channelName = `vital-ocr-${crypto.randomUUID()}`, channel = new BroadcastChannel(channelName);
  let bootstrapUrl = '', cancelled = false;
  channel.onmessage = () => { if (cancelled) channel.postMessage('stop'); };
  const normal = document.createElement('canvas'), inverted = document.createElement('canvas');
  const terminate = () => {
    cancelled = true; channel.postMessage('stop');
    // The bootstrap stops an in-flight worker. Finalize the wrapper only after
    // racing promises have unwound, avoiding a null postMessage during initialization.
    normal.width = normal.height = inverted.width = inverted.height = 0;
  };
  const aborted = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(Error('cancelled')), { once: true }));
  void aborted.catch(() => {});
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
    // Same English/LSTM model as the chemist reader. A local bootstrap adds early cancellation.
    bootstrapUrl = URL.createObjectURL(new Blob([
      `const cancelChannel=new BroadcastChannel(${JSON.stringify(channelName)});cancelChannel.onmessage=e=>{if(e.data==='stop'){cancelChannel.close();self.close();}};cancelChannel.postMessage('ready');importScripts('https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/dist/worker.min.js');`,
    ], { type: 'application/javascript' }));
    const creating = createWorker('eng', 1, { workerBlobURL: false, workerPath: bootstrapUrl, errorHandler: () => {} });
    // createWorker has an internal initialization chain. Let that chain finish; the
    // bootstrap closes it on early abort. Terminating in a .then here races setParameters.
    worker = await Promise.race([creating, aborted]);
    if (signal.aborted) { terminate(); throw Error('cancelled'); }
    await Promise.race([worker.setParameters({ tessedit_char_whitelist: '0123456789.,%/:°CFcfmgdlLSsPpOoRrYyAaDdIiBbHhgGMmUu', tessedit_pageseg_mode: PSM.SINGLE_BLOCK }), aborted]);
    if (signal.aborted) throw Error('cancelled');
    const a = await Promise.race([worker.recognize(normal), aborted]);
    if (signal.aborted) throw Error('cancelled');
    const b = await Promise.race([worker.recognize(inverted), aborted]);
    if (signal.aborted) throw Error('cancelled');
    return combineDisplayOcr(instrument, { text: a.data.text, confidence: a.data.confidence }, { text: b.data.text, confidence: b.data.confidence });
  } finally {
    signal.removeEventListener('abort', terminate);
    if (worker && !terminated) { terminated = true; await worker.terminate(); }
    if (bootstrapUrl) URL.revokeObjectURL(bootstrapUrl);
    // Allow a just-starting worker's ready message to receive stop before closing the local channel.
    if (cancelled) window.setTimeout(() => channel.close(), 1000); else channel.close();
    normal.width = normal.height = inverted.width = inverted.height = 0;
  }
}