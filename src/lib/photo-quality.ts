export type PhotoQualityIssue =
  | "low_resolution"
  | "dark"
  | "bright"
  | "blurry"
  | "cropped";

export type PhotoQualityMetrics = {
  width: number;
  height: number;
  meanLuma: number;
  clippedRatio: number;
  blurScore: number;
  edgeInkRatio: number;
};

export type PhotoQualityReport = {
  checked: boolean;
  issues: PhotoQualityIssue[];
};

export const photoQualityUi = {
  title: { en: "Photo quality check", te: "ఫోటో నాణ్యత తనిఖీ" },
  usable: { en: "Photo looks usable. Please still check the label yourself.", te: "ఫోటో ఉపయోగించదగినదిగా కనిపిస్తోంది. అయినా లేబుల్‌ను మీరే తనిఖీ చేయండి." },
  review: { en: "Please review this photo before uploading:", te: "అప్‌లోడ్ చేయడానికి ముందు ఈ ఫోటోను తనిఖీ చేయండి:" },
  continue: { en: "Continue anyway", te: "అయినా కొనసాగండి" },
  low_resolution: { en: "Resolution is low", te: "రిజల్యూషన్ తక్కువగా ఉంది" },
  dark: { en: "Photo may be too dark", te: "ఫోటో చాలా చీకటిగా ఉండవచ్చు" },
  bright: { en: "Photo may be overexposed", te: "ఫోటోలో వెలుతురు చాలా ఎక్కువగా ఉండవచ్చు" },
  blurry: { en: "Photo may be blurry", te: "ఫోటో మసకగా ఉండవచ్చు" },
  cropped: { en: "Label may be cut off at the edge", te: "లేబుల్ అంచున కత్తిరించబడి ఉండవచ్చు" },
} as const;

const MIN_SIDE = 700;
const DARK_LUMA = 52;
const BRIGHT_LUMA = 226;
const CLIPPED_RATIO = 0.18;
const BLUR_SCORE = 18;
const EDGE_INK_RATIO = 0.2;

/** Pure threshold rules so the upload warning is deterministic and easy to test. */
export function assessPhotoQuality(metrics: PhotoQualityMetrics): PhotoQualityReport {
  const issues: PhotoQualityIssue[] = [];
  if (Math.min(metrics.width, metrics.height) < MIN_SIDE) issues.push("low_resolution");
  if (metrics.meanLuma < DARK_LUMA) issues.push("dark");
  if (metrics.meanLuma > BRIGHT_LUMA || metrics.clippedRatio > CLIPPED_RATIO) issues.push("bright");
  if (metrics.blurScore < BLUR_SCORE) issues.push("blurry");
  if (metrics.edgeInkRatio > EDGE_INK_RATIO) issues.push("cropped");
  return { checked: true, issues };
}

/**
 * Samples a decodable image locally. The blur score is a sampled luminance edge-strength score;
 * edgeInkRatio is only a warning heuristic for content touching the image boundary, not a crop proof.
 */
export async function checkPhotoQuality(file: Blob): Promise<PhotoQualityReport> {
  if (typeof createImageBitmap !== "function") return { checked: false, issues: [] };
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    try {
      const maxSide = 320;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return { checked: false, issues: [] };
      context.drawImage(bitmap, 0, 0, width, height);
      const pixels = context.getImageData(0, 0, width, height).data;
      let luma = 0;
      let clipped = 0;
      let edgeInk = 0;
      let edgeStrength = 0;
      let samples = 0;
      const lumaAt = (x: number, y: number) => {
        const i = (y * width + x) * 4;
        return 0.2126 * pixels[i]! + 0.7152 * pixels[i + 1]! + 0.0722 * pixels[i + 2]!;
      };
      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
          const value = lumaAt(x, y);
          luma += value;
          if (value < 8 || value > 247) clipped++;
          if (x < 8 || y < 8 || x >= width - 8 || y >= height - 8) {
            if (value < 90) edgeInk++;
          }
          if (x > 0 && y > 0) {
            edgeStrength += Math.abs(value - lumaAt(x - 1, y)) + Math.abs(value - lumaAt(x, y - 1));
          }
          samples++;
        }
      }
      if (!samples) return { checked: false, issues: [] };
      const edgeSamples = Math.max(1, Math.ceil(width / 2) * 8 * 2 + Math.ceil(height / 2) * 8 * 2);
      const report = assessPhotoQuality({
        width: bitmap.width,
        height: bitmap.height,
        meanLuma: luma / samples,
        clippedRatio: clipped / samples,
        blurScore: edgeStrength / samples,
        edgeInkRatio: edgeInk / edgeSamples,
      });
      canvas.width = 0;
      canvas.height = 0;
      return report;
    } finally {
      bitmap.close();
    }
  } catch {
    return { checked: false, issues: [] };
  }
}
