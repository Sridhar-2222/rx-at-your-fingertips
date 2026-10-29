// Loading, offline and error text shared by every screen. Kept as {en, te} pairs like content.ts.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const netUi = {
  offline: p(
    "No internet. You can keep looking; saving will wait until you are back online.",
    "ఇంటర్నెట్ లేదు. చూస్తూ ఉండవచ్చు; సేవ్ చేయడం ఇంటర్నెట్ వచ్చే వరకు ఆగుతుంది.",
  ),
  backOnline: p("Back online.", "ఇంటర్నెట్ మళ్ళీ వచ్చింది."),
  loading: p("Loading…", "లోడ్ అవుతోంది…"),
  slow: p(
    "Still loading. The network looks slow.",
    "ఇంకా లోడ్ అవుతోంది. నెట్‌వర్క్ నెమ్మదిగా ఉంది.",
  ),
  loadFailed: p("Could not load. Check your internet.", "లోడ్ కాలేదు. ఇంటర్నెట్ చూడండి."),
  retry: p("Try again", "మళ్ళీ ప్రయత్నించండి"),
  saveFailed: p("Could not save. Check your internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి."),
  notFoundTitle: p("Page not found", "పేజీ కనబడలేదు"),
  notFoundBody: p(
    "This page does not exist or has moved.",
    "ఈ పేజీ లేదు లేదా వేరే చోటికి మారింది.",
  ),
  goHome: p("Go home", "హోమ్‌కు వెళ్ళండి"),
  errorTitle: p("This page didn't load", "ఈ పేజీ లోడ్ కాలేదు"),
  errorBody: p(
    "Something went wrong. Try again, or go back home.",
    "ఏదో తప్పు జరిగింది. మళ్ళీ ప్రయత్నించండి, లేదా హోమ్‌కు వెళ్ళండి.",
  ),
} satisfies Record<string, T>;

/** Milliseconds before a loading message adds the "network looks slow" note. */
export const SLOW_MS = 8000;
