const CSRF_COOKIE_NAMES = ["takmir_csrf", "csrf_token", "XSRF-TOKEN"];
export const CSRF_HEADER_NAME = "X-CSRF-Token";

export function getCsrfToken(): string | undefined {
  if (typeof document === "undefined" || !document.cookie) {
    return undefined;
  }

  const cookies = document.cookie.split(";");
  for (const rawCookie of cookies) {
    const [rawName, ...rest] = rawCookie.split("=");
    const name = rawName?.trim();
    if (name && CSRF_COOKIE_NAMES.includes(name)) {
      const value = rest.join("=").trim();
      if (value) {
        return decodeURIComponent(value);
      }
    }
  }

  return undefined;
}

export function attachCsrfHeader(headers: Headers, method: string): void {
  const normalized = method.toUpperCase();
  if (
    normalized === "GET" ||
    normalized === "HEAD" ||
    normalized === "OPTIONS"
  ) {
    return;
  }

  if (!headers.has(CSRF_HEADER_NAME)) {
    const token = getCsrfToken();
    if (token) {
      headers.set(CSRF_HEADER_NAME, token);
    }
  }
}
