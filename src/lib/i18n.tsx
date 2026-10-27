import { createContext, useContext, useState, type ReactNode } from "react";
import type { Lang } from "./content";

const Ctx = createContext<{ lang: Lang; toggle: () => void; t: (s: { en: string; te: string }) => string }>({
  lang: "en",
  toggle: () => {},
  t: (s) => s.en,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  return (
    <Ctx.Provider value={{ lang, toggle: () => setLang((l) => (l === "en" ? "te" : "en")), t: (s) => s[lang] }}>
      {children}
    </Ctx.Provider>
  );
}

export const useLang = () => useContext(Ctx);
