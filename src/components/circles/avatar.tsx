// Expressive round avatar: a face-style initial on one of the Circles colours (purple, electric blue, emerald, coral,
// magenta). The colour comes from the name, so a person looks the same everywhere. No photos, nothing uploaded.
export const AVATAR_COLORS = ["#7c3aed", "#2563ff", "#10b981", "#ff6b57", "#d946ef"] as const;
export function avatarColor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length]!;
}
export function initialOf(name: string): string {
  const t = name.trim();
  return t ? Array.from(t)[0]!.toUpperCase() : "?";
}
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm"
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size * 0.45 }}>{initialOf(name)}</span>
  );
}
