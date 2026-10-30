import { MessageCircle } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { waShareUrl } from "@/lib/whatsapp-share";

const label = { en: "Share on WhatsApp", te: "వాట్సాప్‌లో పంపండి" };

/** Big green button that opens WhatsApp with a prepared message (user chooses the contact). */
export function WhatsAppShare({ text, className = "" }: { text: string; className?: string }) {
  const { t } = useLang();
  return (
    <a
      href={waShareUrl(text)}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#1f7a4d] px-4 font-semibold text-white ${className}`}
    >
      <MessageCircle aria-hidden className="h-5 w-5" />
      {t(label)}
    </a>
  );
}
