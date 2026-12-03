import { useEffect, useRef } from "react";

// Runs `fn` now, then every `ms` while `enabled`. Pauses while the tab is hidden.
export function usePolling(fn: () => void | Promise<void>, ms: number, enabled = true) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    fnRef.current();
    if (!enabled) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") fnRef.current();
    }, ms);
    return () => clearInterval(timer);
  }, [ms, enabled]);
}
