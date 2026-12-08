// Original, lightweight inline drawings for the role screens: an auto-rickshaw and people making clear gestures
// (wave, namaste, thumbs-up, handshake, pointing). No images to download, so screens stay fast.
type P = { className?: string; label?: string };

export function AutoArt({ className, label = "Auto rickshaw", body = "#ffc812" }: P & { body?: string }) {
  return (
    <svg viewBox="0 0 120 80" className={className} role="img" aria-label={label}>
      <path d="M10 58 V30 q0 -22 26 -22 h44 q22 0 28 22 l4 28z" fill={body} />
      <path d="M10 34 h100" stroke="#1c1d20" strokeWidth="4" />
      <rect x="44" y="34" width="28" height="20" rx="3" fill="#fff" />
      <path d="M86 34 v24" stroke="#1c1d20" strokeWidth="3" />
      <circle cx="26" cy="62" r="11" fill="#1c1d20" /><circle cx="26" cy="62" r="4" fill="#fff" />
      <circle cx="96" cy="62" r="11" fill="#1c1d20" /><circle cx="96" cy="62" r="4" fill="#fff" />
      <circle cx="112" cy="44" r="4" fill="#fff6c2" />
    </svg>
  );
}

type Gesture = "wave" | "namaste" | "thumbs" | "handshake" | "point" | "phone" | "hug";

/** A friendly person (skin, shirt colours configurable) making one gesture. */
export function Person({ gesture, className, label, skin = "#c68b60", shirt = "#22a06b", hair = "#2a1f16" }: P & { gesture: Gesture; skin?: string; shirt?: string; hair?: string }) {
  const alt = label ?? { wave: "Person waving", namaste: "Person with folded hands", thumbs: "Person giving a thumbs up", handshake: "Person offering a handshake", point: "Person pointing the way", phone: "Person holding up a phone", hug: "Two people hugging" }[gesture];
  if (gesture === "hug") {
    return (
      <svg viewBox="0 0 112 104" className={className} role="img" aria-label={alt}>
        <circle cx="38" cy="26" r="16" fill={hair} /><circle cx="38" cy="30" r="13" fill={skin} />
        <circle cx="74" cy="22" r="16" fill="#1f1610" /><circle cx="74" cy="27" r="13" fill="#d9a477" />
        <path d="M33 31 q5 4 10 0 M69 28 q5 4 10 0" stroke="#3d2a20" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M10 104 q0 -50 28 -54 q20 2 26 20 v34z" fill="#f4a261" />
        <path d="M48 104 v-38 q6 -20 26 -22 q28 4 28 60z" fill={shirt} />
        <path d="M28 70 q22 12 46 -4" stroke={skin} strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M86 66 q-20 14 -44 2" stroke="#d9a477" strokeWidth="8" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 110" className={className} role="img" aria-label={alt}>
      <circle cx="44" cy="28" r="19" fill={hair} />
      <circle cx="44" cy="33" r="16" fill={skin} />
      <circle cx="38" cy="33" r="2.5" fill="#1c1d20" /><circle cx="51" cy="33" r="2.5" fill="#1c1d20" />
      <path d="M38 41 q6 5 12 0" stroke="#1c1d20" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M14 110 q0 -54 30 -58 q30 4 30 58z" fill={shirt} />
      {gesture === "wave" && (<><path d="M68 74 q18 -14 20 -46" stroke={skin} strokeWidth="9" strokeLinecap="round" fill="none" /><circle cx="88" cy="26" r="8" fill={skin} /><path d="M96 12 l4 -4 M98 26 h4 M96 40 l4 4" stroke="#1c1d20" strokeWidth="2.5" strokeLinecap="round" /></>)}
      {gesture === "namaste" && (<><path d="M44 62 c-3 0 -4 4 -4.5 8 L37 86 c-.5 4 3 6 7 6z" fill={skin} stroke="#1c1d20" strokeWidth="1.5" /><path d="M46 62 c3 0 4 4 4.5 8 L53 86 c.5 4 -3 6 -7 6z" fill={skin} stroke="#1c1d20" strokeWidth="1.5" /></>)}
      {gesture === "thumbs" && (<><path d="M68 92 q12 -6 14 -24" stroke={skin} strokeWidth="8" strokeLinecap="round" fill="none" /><rect x="74" y="56" width="16" height="14" rx="5" fill={skin} /><rect x="78" y="42" width="7" height="18" rx="3.5" fill={skin} /></>)}
      {gesture === "handshake" && (<><path d="M64 80 q14 -2 26 -10" stroke={skin} strokeWidth="8" strokeLinecap="round" fill="none" /><rect x="84" y="62" width="14" height="12" rx="5" fill={skin} /></>)}
      {gesture === "point" && (<><path d="M66 78 L 92 62" stroke={skin} strokeWidth="8" strokeLinecap="round" /><circle cx="93" cy="61" r="5" fill={skin} /></>)}
      {gesture === "phone" && (<><path d="M68 88 q18 -14 18 -46" stroke={skin} strokeWidth="8" strokeLinecap="round" fill="none" /><rect x="76" y="14" width="20" height="32" rx="4" fill="#ffffff" stroke="#1c1d20" strokeWidth="2" /></>)}
    </svg>
  );
}
