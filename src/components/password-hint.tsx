import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { PW_SET_KEY, pwUi } from "@/lib/password-signin";

/** One line on the home screens until this phone has set a password (then hidden). */
export function PasswordHint() {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(localStorage.getItem(PW_SET_KEY) !== "yes");
    } catch {
      setShow(true);
    }
  }, []);
  if (!show) return null;
  return (
    <Link
      to="/set-password"
      className="flex min-h-12 items-center justify-center rounded-xl border-2 border-dashed border-primary px-3 font-semibold text-primary"
    >
      {t(pwUi.hint)}
    </Link>
  );
}
