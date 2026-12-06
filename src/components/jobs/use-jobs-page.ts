// Loads the signed-in person's jobs data once (hj_web_me) and reloads on demand.
import { useCallback, useEffect, useState } from "react";
import { hj, type Me } from "@/lib/hj-web";

export function useJobsPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const reload = useCallback(() => {
    setFailed(false);
    hj.me().then(setMe).catch(() => setFailed(true));
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { me, failed, reload };
}
