import type { ApiRequestOptions, UnwrappedResponse } from "./api.types";
import { apiRequest } from "./apiRequest";
import { unwrapApiResponse } from "./unwrapApiResponse";

export function createApiExecutor(basePath = "") {
  const resolveUrl = (path: string) =>
    basePath ? `${basePath.replace(/\/$/, "")}${path}` : path;

  return {
    async request<TResponse, TBody = unknown>(
      path: string,
      options: ApiRequestOptions<TBody> = {},
    ): Promise<UnwrappedResponse<TResponse>> {
      const response = await apiRequest<TBody>(resolveUrl(path), options);
      return unwrapApiResponse<TResponse>(response);
    },

    async get<TResponse>(
      path: string,
      options?: Omit<ApiRequestOptions<never>, "method" | "body">,
    ): Promise<UnwrappedResponse<TResponse>> {
      return this.request<TResponse>(path, { ...options, method: "GET" });
    },

    async post<TResponse, TBody = unknown>(
      path: string,
      body?: TBody,
      options?: Omit<ApiRequestOptions<TBody>, "method" | "body">,
    ): Promise<UnwrappedResponse<TResponse>> {
      return this.request<TResponse, TBody>(path, {
        ...options,
        method: "POST",
        body,
      });
    },

    async patch<TResponse, TBody = unknown>(
      path: string,
      body?: TBody,
      options?: Omit<ApiRequestOptions<TBody>, "method" | "body">,
    ): Promise<UnwrappedResponse<TResponse>> {
      return this.request<TResponse, TBody>(path, {
        ...options,
        method: "PATCH",
        body,
      });
    },

    async put<TResponse, TBody = unknown>(
      path: string,
      body?: TBody,
      options?: Omit<ApiRequestOptions<TBody>, "method" | "body">,
    ): Promise<UnwrappedResponse<TResponse>> {
      return this.request<TResponse, TBody>(path, {
        ...options,
        method: "PUT",
        body,
      });
    },

    async delete<TResponse>(
      path: string,
      options?: Omit<ApiRequestOptions<never>, "method" | "body">,
    ): Promise<UnwrappedResponse<TResponse>> {
      return this.request<TResponse>(path, { ...options, method: "DELETE" });
    },
  };
}
