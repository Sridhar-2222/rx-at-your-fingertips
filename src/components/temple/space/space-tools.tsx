// Small helpers for the Temple screens (16 Dec 2026, owner "Yes"): 🔊 Listen (phone's own voice, Telugu), 🎤 speak to search,
// A+ bigger text (remembered on this phone), and Share on WhatsApp (opens WhatsApp with the text; nothing is sent by us).
import { useEffect, useState } from "react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { waLink } from "@/lib/temple-kb";
import { FIELD, SOFT } from "./space-ui";

const BIG_KEY = "rxf-temple-big";
export function useBigText() {
  const [big, setBig] = useState(false);
  useEffect(() => {
    try {
      setBig(localStorage.getItem(BIG_KEY) === "1");
    } catch {
      /* private mode */
    }
  }, []);
  const toggle = () =>
    setBig((b) => {
      try {
        localStorage.setItem(BIG_KEY, b ? "0" : "1");
      } catch {
        /* private mode */
      }
      return !b;
    });
  return { big, toggle, style: big ? ({ zoom: 1.3 } as const) : undefined };
}
export function BigButton({ big, onClick }: { big: boolean; onClick: () => void }) {
  return (
    <button type="button" className={SOFT} aria-pressed={big} onClick={onClick}>
      {big ? "A−" : "A+"}
    </button>
  );
}

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
export function ListenButton({ text, className = SOFT }: { text: string; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(
    () => () => {
      if (canSpeak()) window.speechSynthesis.cancel();
    },
    [],
  );
  if (!canSpeak()) return null;
  const go = () => {
    window.speechSynthesis.cancel();
    if (on) {
      setOn(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "te-IN";
    u.rate = 0.9;
    u.onend = () => setOn(false);
    u.onerror = () => setOn(false);
    setOn(true);
    window.speechSynthesis.speak(u);
  };
  return (
    <button type="button" className={className} onClick={go}>
      {on ? "⏹ ఆపు" : "🔊 వినండి"}
    </button>
  );
}

export function ShareButton({ text }: { text: string }) {
  return (
    <a className={SOFT} href={waLink(text)} target="_blank" rel="noreferrer">
      📤 WhatsApp లో పంపండి
    </a>
  );
}

/** Search box with a 🎤 button: speak a temple or god name in Telugu instead of typing. */
export function SearchBox({
  value,
  onChange,
  placeholder,
  onEnter,
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder: string;
  onEnter?: (() => void) | undefined;
}) {
  const v = useListen("te", onChange);
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          className={`${FIELD} flex-1`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
          enterKeyHint="search"
          placeholder={placeholder}
          aria-label="వెతకండి"
        />
        <button
          type="button"
          className={SOFT}
          aria-label="మాట్లాడి వెతకండి"
          onClick={() => (v.listening ? v.stop() : v.listen())}
        >
          {v.listening ? "⏹" : "🎤"}
        </button>
      </div>
      <OnlineAsk v={v} />
    </div>
  );
}
