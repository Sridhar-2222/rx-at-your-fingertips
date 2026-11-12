// On-phone Google ML Kit text reading inside the Rx Fingertip Android app (android-shell, Capacitor).
// In a normal browser this finds nothing and the existing Tesseract path is used unchanged.
// ML Kit is fast and light, so it also runs on low-memory phones where Tesseract is skipped.
type NativePlugin = { detectText?: (o: { base64Image: string; rotation?: number }) => Promise<{ text?: string }> };
type CapacitorBridge = {
  isNativePlatform?: () => boolean;
  Plugins?: Record<string, NativePlugin>;
  PluginHeaders?: { name: string }[];
  nativePromise?: (plugin: string, method: string, options: unknown) => Promise<unknown>;
};
const NAME = /textrecognition/i;

function bridge(): CapacitorBridge | null {
  const cap = (globalThis as { Capacitor?: CapacitorBridge }).Capacitor;
  return cap?.isNativePlatform?.() ? cap : null;
}

function pluginName(cap: CapacitorBridge): string | null {
  const names = [...Object.keys(cap.Plugins ?? {}), ...(cap.PluginHeaders ?? []).map((h) => h.name)];
  return names.find((n) => NAME.test(n)) ?? null;
}

export function hasNativeOcr(): boolean {
  const cap = bridge();
  return !!cap && !!pluginName(cap);
}

async function base64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Text on the photo read by ML Kit, or null when not inside the Android app (or the plugin fails). */
export async function nativeOcrText(blob: Blob): Promise<string | null> {
  const cap = bridge();
  const name = cap && pluginName(cap);
  if (!cap || !name) return null;
  try {
    const options = { base64Image: await base64(blob), rotation: 0 };
    const direct = cap.Plugins?.[name]?.detectText;
    const out = direct ? await direct(options) : ((await cap.nativePromise?.(name, "detectText", options)) as { text?: string } | undefined);
    return typeof out?.text === "string" ? out.text : null;
  } catch {
    return null;
  }
}
