import type { ApiResponseMeta } from "@/core/types/ApiResponse";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiRequestOptions<TBody = unknown> {
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: TBody;
  params?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  abortKey?: string;
  skipAuthRefresh?: boolean;
  idempotencyKey?: string;
}

export interface UnwrappedResponse<T> {
  data: T;
  message: string;
  meta?: ApiResponseMeta;
}
