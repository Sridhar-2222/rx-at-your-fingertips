import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Lang } from "./content";
import { installValidityMessages } from "./form-validity";
import { DEFAULT_LOCALE, isLocale, loadCatalog, translate, type Catalog, type Locale } from "./i18n/locales";

export const DEFAULT_LANG: Lang = "te";
const KEY = "rxf-lang";
type Pair = { en: string; te: string };

/** lang stays "en" | "te" for older code that picks text itself (Tamil / Kannada read the English side there);
 *  locale is the language the person chose; t() gives the text in that language. */
const Ctx = createContext<{ lang: Lang; locale: Locale; setLocale: (l: Locale) => void; toggle: () => void; t: (s: Pair) => string }>({
  lang: DEFAULT_LANG,
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  toggle: () => {},
  t: (s) => s[DEFAULT_LANG],
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [catalog, setCatalog] = useState<{ locale: Locale; texts: Catalog } | null>(null);
  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (isLocale(saved)) setLocaleState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    if (locale === "te" || locale === "en") return;
    let live = true;
    void loadCatalog(locale).then((texts) => { if (live) setCatalog({ locale, texts }); }).catch(() => {});
    return () => { live = false; };
  }, [locale]);
  const t = (s: Pair) => translate(s, locale, catalog?.locale === locale ? catalog.texts : null);
  // Browser form messages ("Please fill in this field") in the chosen language, for every form.
  const tRef = useRef(t);
  tRef.current = t;
  useEffect(() => installValidityMessages(() => (document.documentElement.lang === "te" ? "te" : "en"), (s) => tRef.current(s)), []);
  const setLocale = (l: Locale) => {
    window.localStorage.setItem(KEY, l);
    setLocaleState(l);
  };
  const lang: Lang = locale === "te" ? "te" : "en";
  const toggle = () => setLocale(locale === "te" ? "en" : "te");
  return <Ctx.Provider value={{ lang, locale, setLocale, toggle, t }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
