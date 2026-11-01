import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";

/** Opt-in, component-scoped guidance; callers cancel it before opening any microphone. */
export function usePatientGuidance() {
  const { lang } = useLang();
  const [enabled, setEnabled] = useState(false);
  const enabledRef = useRef(false);
  function cancel() { window.speechSynthesis?.cancel(); }
  function say(text: string) {
    if (!enabledRef.current || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return;
    cancel(); const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "te" ? "te-IN" : "en-IN";
    window.speechSynthesis.speak(utterance);
  }
  function start(text: string) {
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return false;
    enabledRef.current = true; setEnabled(true); say(text); return true;
  }
  function stop() { enabledRef.current = false; setEnabled(false); cancel(); }
  useEffect(() => { enabledRef.current = false; setEnabled(false); cancel(); return () => { enabledRef.current = false; cancel(); }; }, [lang]);
  return { enabled, start, stop, say, cancel };
}