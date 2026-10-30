import { useEffect, useState } from "react";

// "Save mobile data" preference, remembered on this phone. On by default: most pilot users are on prepaid data.
const KEY = "rxf-low-data";

export function readLowData(stored: string | null): boolean {
  return stored !== "off";
}

export function useLowData(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => {
    try {
      setOn(readLowData(window.localStorage.getItem(KEY)));
    } catch {
      // private mode or blocked storage: keep the safe default
    }
  }, []);
  const set = (v: boolean) => {
    setOn(v);
    try {
      window.localStorage.setItem(KEY, v ? "on" : "off");
    } catch {
      // ignore
    }
  };
  return [on, set];
}
