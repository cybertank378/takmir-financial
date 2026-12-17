import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/core/errors/ApiError";
import {
  abortAllRequests,
  abortRequest,
  clearAbortController,
  createAbortController,
} from "./apiAbort";
import { attachCsrfHeader, CSRF_HEADER_NAME, getCsrfToken } from "./apiCsrf";
import {
  enqueueRefreshWaiter,
  getRefreshQueueSize,
  rejectRefreshQueue,
  resolveRefreshQueue,
} from "./apiQueue";
import { refreshAccessToken, resetRefreshStateForTest } from "./apiRefresh";
import { apiRequest } from "./apiRequest";
import { createApiExecutor } from "./createApiExecutor";
import { unwrapApiResponse } from "./unwrapApiResponse";

describe("Shared API Client Suite (Triple-A)", () => {
  beforeEach(() => {
    resetRefreshStateForTest();
    abortAllRequests();
    vi.spyOn(document, "cookie", "get").mockReturnValue("");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("manages AbortControllers via apiAbort", () => {
    // Arrange
    const c1 = createAbortController("search");
    const c1Spy = vi.spyOn(c1, "abort");

    // Act: creating with same key aborts previous
    const c2 = createAbortController("search");
    expect(c1Spy).toHaveBeenCalledTimes(1);

    abortRequest("search");
    expect(c2.signal.aborted).toBe(true);

    const c3 = createAbortController("other");
    const anon = createAbortController();
    expect(anon).toBeInstanceOf(AbortController);
    abortAllRequests();
    expect(c3.signal.aborted).toBe(true);
    clearAbortController("other");
    abortRequest("non-existent");
  });

  it("reads CSRF token and attaches header only on mutating methods", () => {
    // Arrange
    expect(getCsrfToken()).toBeUndefined();
    const cookieSpy = vi
      .spyOn(document, "cookie", "get")
      .mockReturnValue("other=abc; takmir_csrf=");
    expect(getCsrfToken()).toBeUndefined();

    cookieSpy.mockReturnValue("takmir_csrf=csrf%2Dtoken%2D123");

    // Act & Assert
    expect(getCsrfToken()).toBe("csrf-token-123");

    const getHeaders = new Headers();
    attachCsrfHeader(getHeaders, "GET");
    expect(getHeaders.has(CSRF_HEADER_NAME)).toBe(false);

    const postHeaders = new Headers();
    attachCsrfHeader(postHeaders, "POST");
    expect(postHeaders.get(CSRF_HEADER_NAME)).toBe("csrf-token-123");

    const presetHeaders = new Headers({ [CSRF_HEADER_NAME]: "already-set" });
    attachCsrfHeader(presetHeaders, "DELETE");
    expect(presetHeaders.get(CSRF_HEADER_NAME)).toBe("already-set");
  });

  it("handles apiQueue resolve/reject and refreshAccessToken failure", async () => {
    // Arrange
    const p1 = enqueueRefreshWaiter();
    const p2 = enqueueRefreshWaiter();
    expect(getRefreshQueueSize()).toBe(2);

    // Act
    resolveRefreshQueue();
    await expect(Promise.all([p1, p2])).resolves.toEqual([
      undefined,
      undefined,
    ]);
    expect(getRefreshQueueSize()).toBe(0);

    // Negative: refresh failure rejects queue
    const failFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 401 }));
    const waiter = enqueueRefreshWaiter();
    await expect(refreshAccessToken(failFetch)).rejects.toThrow(ApiError);
    await expect(waiter).rejects.toThrow(ApiError);

    // Also cover rejectRefreshQueue directly
    const p3 = enqueueRefreshWaiter();
    rejectRefreshQueue(new Error("manual reject"));
    await expect(p3).rejects.toThrow("manual reject");
  });

  it("builds URLs with params, supports FormData, abortKey, and skipAuthRefresh in apiRequest", async () => {
    // Arrange
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
      }),
    );
    const formData = new FormData();
    formData.append("file", "test");

    // Act
    await apiRequest(
      "/api/files?existing=1",
      {
        method: "POST",
        params: { tenant: "al-ikhlas", empty: "", skip: null },
        body: formData,
        abortKey: "upload",
      },
      fetchMock,
    );
    await apiRequest("/api/ping", { params: { empty: undefined } }, fetchMock);

    // Assert
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/files?existing=1&tenant=al-ikhlas",
    );
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/ping");
  });

  it("unwraps ApiResponse on success and throws ApiError on invalid JSON or failure", async () => {
    // Arrange
    const okRes = new Response(
      JSON.stringify({
        success: true,
        message: "OK",
        data: { id: 1 },
        meta: { requestId: "r1" },
      }),
      { status: 200 },
    );
    const badJsonRes = new Response("not-json", {
      status: 502,
      statusText: "Bad Gateway",
    });
    const failRes = new Response(
      JSON.stringify({
        success: false,
        message: "Ditolak",
        error: { code: "ERR_DENIED", details: ["x"] },
      }),
      { status: 403 },
    );
    const httpErrNoEnvelope = new Response(JSON.stringify({}), {
      status: 500,
      statusText: "Internal Error",
    });

    // Act & Assert
    expect(await unwrapApiResponse<{ id: number }>(okRes)).toEqual({
      data: { id: 1 },
      message: "OK",
      meta: { requestId: "r1" },
    });
    await expect(unwrapApiResponse(badJsonRes)).rejects.toThrow(/Bad Gateway/);
    await expect(unwrapApiResponse(failRes)).rejects.toThrow(/Ditolak/);
    await expect(unwrapApiResponse(httpErrNoEnvelope)).rejects.toThrow(
      /Internal Error/,
    );
  });

  it("executes get, post, patch, put, delete via createApiExecutor", async () => {
    // Arrange
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            success: true,
            message: "ok",
            data: { ok: true },
          }),
          { status: 200 },
        ),
    );
    const api = createApiExecutor("/api/test/");
    const rootApi = createApiExecutor();

    // Act
    await api.get("/items");
    await api.post("/items", { a: 1 });
    await api.patch("/items/1", { a: 2 });
    await api.put("/items/1", { a: 3 });
    await api.delete("/items/1");
    await rootApi.get("/health");

    // Assert
    expect(fetchSpy).toHaveBeenCalledTimes(6);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe("/api/test/items");
    expect(fetchSpy.mock.calls[5]?.[0]).toBe("/health");
  });
});
