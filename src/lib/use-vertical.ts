import { useEffect, useState } from "react";
import { APP_EVENT, manifestFor, savedVertical, type Vertical } from "@/lib/verticals";

/** The separate app this phone is kept in (read after first render, so server and phone pages match). */
export function useVertical(): Vertical | null {
  const [v, setV] = useState<Vertical | null>(null);
  useEffect(() => {
    const read = () => {
      const s = savedVertical();
      setV(s);
      manifestFor(s); // points the home-screen install at this app's own name
    };
    read();
    window.addEventListener(APP_EVENT, read);
    return () => window.removeEventListener(APP_EVENT, read);
  }, []);
  return v;
}
