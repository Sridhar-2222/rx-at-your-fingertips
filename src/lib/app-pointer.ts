// A short WhatsApp/share message that only points to the app. It never names a medicine, dose, price or bill.
// Medicine and sales details are shown only inside the app (Rule 00, owner 26 Nov 2026).
export function appPointerText(lang: "te" | "en", title: string, ref: string | null, base: string, path: string): string {
  const b = base.replace(/\/$/, "");
  const head = ref ? `${title} · ${ref}` : title;
  return lang === "te"
    ? `${head}\nFingertip యాప్‌లో చూడండి: ${b}${path}`
    : `${head}\nOpen it in the Fingertip app: ${b}${path}`;
}
