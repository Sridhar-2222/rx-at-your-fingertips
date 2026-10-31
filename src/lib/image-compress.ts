// Shrink phone-camera photos before upload: saves the user's mobile data and our storage bill.
// Sizes are chosen so text stays sharp enough for a pharmacist or a future label/prescription reader.
// PDFs, HEIC (Chrome on Android cannot decode it), videos and anything that fails to decode are uploaded unchanged.

export type CompressPreset = { maxSide: number; quality: number };
/** Stock photos: labels must stay legible. */
export const PHOTO: CompressPreset = { maxSide: 1600, quality: 0.82 };
/** Prescriptions, bills, reports: small handwriting and print, so keep more detail. */
export const DOCUMENT: CompressPreset = { maxSide: 2200, quality: 0.85 };

/** Files smaller than this that already fit are left alone (re-encoding would only lose quality). */
export const SMALL_BYTES = 350 * 1024;

const DECODABLE = /^image\/(jpeg|png|webp)$/;

/** New width/height that keep the aspect ratio and fit inside maxSide. Never enlarges. */
export function fitWithin(
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxSide || longest <= 0) return { width, height };
  const k = maxSide / longest;
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

/** Whether a file is worth trying to compress at all. */
export function shouldCompress(
  type: string,
  size: number,
  width: number,
  height: number,
  preset: CompressPreset,
): boolean {
  if (!DECODABLE.test(type)) return false;
  return Math.max(width, height) > preset.maxSide || size > SMALL_BYTES;
}

function jpegName(name: string): string {
  const base = name.replace(/\.[^.]+$/, "") || "photo";
  return `${base}.jpg`;
}

/** Returns a smaller JPEG when that helps; otherwise the original file. Never throws. */
export async function compressImage(file: File, preset: CompressPreset): Promise<File> {
  if (
    typeof window === "undefined" ||
    !DECODABLE.test(file.type) ||
    typeof createImageBitmap !== "function"
  )
    return file;
  try {
    // Decode straight to reading size when the file is big: a 50 MP camera photo decoded at full size needs
    // ~200 MB, enough for Android to close the browser. The long side may still exceed maxSide (portrait),
    // which fitWithin handles below. Older browsers ignore the resize options and decode at full size.
    const big = file.size > SMALL_BYTES;
    const bmp = await createImageBitmap(
      file,
      big ? { imageOrientation: "from-image", resizeWidth: preset.maxSide, resizeQuality: "high" } : { imageOrientation: "from-image" },
    );
    try {
      if (!shouldCompress(file.type, file.size, bmp.width, bmp.height, preset)) return file;
      const { width, height } = fitWithin(bmp.width, bmp.height, preset.maxSide);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.fillStyle = "#ffffff"; // transparent PNG areas become white, not black
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bmp, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((ok) =>
        canvas.toBlob(ok, "image/jpeg", preset.quality),
      );
      canvas.width = 0; // release the canvas memory at once
      canvas.height = 0;
      if (!blob || blob.size >= file.size) return file;
      return new File([blob], jpegName(file.name), {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
    } finally {
      bmp.close();
    }
  } catch {
    return file;
  }
}
