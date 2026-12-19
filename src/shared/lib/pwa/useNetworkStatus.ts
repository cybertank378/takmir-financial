"use client";

import { useEffect, useState } from "react";

export function useNetworkStatus(): { readonly isOnline: boolean } {
  // Always initialize to `true` so SSR (Node 24 has `navigator` with `onLine === undefined`)
  // and initial client hydration render identical HTML.
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.onLine === "boolean"
    ) {
      setIsOnline(navigator.onLine);
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline };
}
