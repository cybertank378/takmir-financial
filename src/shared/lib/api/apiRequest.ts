import type { ApiRequestOptions } from "./api.types";
import { clearAbortController, createAbortController } from "./apiAbort";
import { attachCsrfHeader } from "./apiCsrf";
import { REFRESH_ENDPOINT, refreshAccessToken } from "./apiRefresh";

function buildUrl(
  url: string,
  params?: Record<string, string | number | boolean | undefined | null>,
): string {
  if (!params) {
    return url;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();
  if (!query) {
    return url;
  }

  return url.includes("?") ? `${url}&${query}` : `${url}?${query}`;
}

export async function apiRequest<TBody = unknown>(
  url: string,
  options: ApiRequestOptions<TBody> = {},
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  const method = (options.method ?? "GET").toUpperCase();
  const targetUrl = buildUrl(url, options.params);

  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (
    options.body !== undefined &&
    !isFormData &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (method === "POST" && !headers.has("Idempotency-Key")) {
    headers.set(
      "Idempotency-Key",
      options.idempotencyKey ?? crypto.randomUUID(),
    );
  }

  attachCsrfHeader(headers, method);

  const controller = options.abortKey
    ? createAbortController(options.abortKey)
    : undefined;
  const signal = options.signal ?? controller?.signal;

  const requestInit: RequestInit = {
    method,
    headers,
    credentials: "include",
    signal,
    ...(options.body !== undefined
      ? {
          body: isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body),
        }
      : {}),
  };

  try {
    const response = await fetchFn(targetUrl, requestInit);

    const isAuthEndpoint =
      targetUrl.includes(REFRESH_ENDPOINT) ||
      targetUrl.includes("/api/auth/login");

    if (
      response.status === 401 &&
      !options.skipAuthRefresh &&
      !isAuthEndpoint
    ) {
      await refreshAccessToken(fetchFn);
      return fetchFn(targetUrl, requestInit);
    }

    return response;
  } finally {
    clearAbortController(options.abortKey);
  }
}
