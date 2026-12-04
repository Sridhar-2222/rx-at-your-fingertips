// Phone speech recognition inside the Android apps (Capacitor plugin @capacitor-community/speech-recognition).
// Android's in-app web view has no browser speech API, so without this the mic button would do nothing in the APK.
// In a normal browser this finds nothing and the browser's own speech recognition is used unchanged.
type SpeechPlugin = {
  available?: () => Promise<{ available?: boolean }>;
  requestPermissions?: () => Promise<{ speechRecognition?: string }>;
  start?: (o: { language: string; maxResults: number; partialResults: boolean; popup: boolean; prompt?: string }) => Promise<{ matches?: string[] }>;
  stop?: () => Promise<void>;
};
type CapacitorBridge = { isNativePlatform?: () => boolean; Plugins?: Record<string, SpeechPlugin> };

function plugin(): SpeechPlugin | null {
  const cap = (globalThis as { Capacitor?: CapacitorBridge }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  const p = cap.Plugins?.["SpeechRecognition"];
  return p?.start ? p : null;
}

export const hasNativeSpeech = () => !!plugin();

/** The words heard by the phone's own recogniser (Telugu or English), "" when nothing was heard, null when unavailable. */
export async function nativeListen(lang: "en" | "te"): Promise<string | null> {
  const p = plugin();
  if (!p?.start) return null;
  try {
    if (p.available && !(await p.available()).available) return null;
    const perm = await p.requestPermissions?.();
    if (perm && perm.speechRecognition && perm.speechRecognition !== "granted") return null;
    const r = await p.start({ language: lang === "te" ? "te-IN" : "en-IN", maxResults: 1, partialResults: false, popup: true });
    return (r.matches?.[0] ?? "").trim();
  } catch {
    return null;
  }
}
export async function nativeStop() { try { await plugin()?.stop?.(); } catch { /* already stopped */ } }
