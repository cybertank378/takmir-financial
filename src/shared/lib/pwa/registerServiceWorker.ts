export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  // Jangan daftarkan Service Worker caching saat Next.js dev mode agar
  // chunk JS Turbopack yang berubah tidak pernah disajikan stale dari cache.
  if (process.env.NODE_ENV === "development") {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
      await clearPwaCaches();
    } catch {
      // Abaikan error unregister di lingkungan terbatas
    }
    return null;
  }

  const isLocalhost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";
  const isSecure = window.location.protocol === "https:" || isLocalhost;

  if (!isSecure) {
    return null;
  }

  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

export async function clearPwaCaches(): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }

  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: "CLEAR_ALL_CACHES",
    });
  }

  if ("caches" in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    } catch {
      // Ignore cache API errors in restricted environments
    }
  }
}
