import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "./content";
import { installValidityMessages } from "./form-validity";

export const DEFAULT_LANG: Lang = "te";
const KEY = "rxf-lang";

const Ctx = createContext<{ lang: Lang; toggle: () => void; t: (s: { en: string; te: string }) => string }>({
  lang: DEFAULT_LANG,
  toggle: () => {},
  t: (s) => s[DEFAULT_LANG],
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "en" || saved === "te") setLang(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // Browser form messages ("Please fill in this field") in the chosen language, for every form.
  useEffect(() => installValidityMessages(() => (document.documentElement.lang === "en" ? "en" : "te")), []);
  const toggle = () =>
    setLang((l) => {
      const next = l === "en" ? "te" : "en";
      window.localStorage.setItem(KEY, next);
      return next;
    });
  return <Ctx.Provider value={{ lang, toggle, t: (s) => s[lang] }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
