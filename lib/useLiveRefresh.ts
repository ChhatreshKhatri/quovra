"use client";

import { useEffect, useRef } from "react";

/**
 * Silently refreshes data on an interval while the browser tab is visible,
 * and immediately re-syncs when the user returns to the tab.
 * Zero extra cost or server load when tabs are backgrounded.
 */
export function useLiveRefresh(callback: () => void, intervalMs = 15_000) {
  const cbRef = useRef(callback);
  useEffect(() => {
    cbRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const run = () => {
      if (document.visibilityState === "visible") {
        cbRef.current();
      }
    };

    const timer = window.setInterval(run, intervalMs);
    document.addEventListener("visibilitychange", run);
    window.addEventListener("focus", run);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("focus", run);
    };
  }, [intervalMs]);
}
