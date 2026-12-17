import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRefreshStateForTest } from "./apiRefresh";
import { apiRequest } from "./apiRequest";

describe("apiRequest", () => {
  beforeEach(() => {
    resetRefreshStateForTest();
  });

  it("automatically attaches Idempotency-Key and credentials: include for POST requests", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 201,
      }),
    );

    await apiRequest(
      "/api/journals",
      {
        method: "POST",
        body: { title: "Infaq Jumat" },
      },
      fetchMock,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(init?.credentials).toBe("include");
    const headers = new Headers(init?.headers);
    expect(headers.get("Idempotency-Key")).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it("does not overwrite a caller-supplied Idempotency-Key", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
      }),
    );

    await apiRequest(
      "/api/donations",
      {
        method: "POST",
        idempotencyKey: "custom-key-123",
        body: { amount: 50000 },
      },
      fetchMock,
    );

    const [, init] = fetchMock.mock.calls[0] ?? [];
    const headers = new Headers(init?.headers);
    expect(headers.get("Idempotency-Key")).toBe("custom-key-123");
  });

  it("queues concurrent 401 requests and calls refresh-token only once", async () => {
    let journalCalls = 0;
    let fundCalls = 0;
    let refreshCalls = 0;

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input) => {
        const url = String(input);

        if (url === "/api/auth/refresh-token") {
          refreshCalls += 1;
          await new Promise((resolve) => setTimeout(resolve, 20));
          return new Response(JSON.stringify({ success: true }), {
            status: 200,
          });
        }

        if (url === "/api/journals") {
          journalCalls += 1;
          if (journalCalls === 1) {
            return new Response(JSON.stringify({ success: false }), {
              status: 401,
            });
          }
          return new Response(JSON.stringify({ success: true, data: ["j1"] }), {
            status: 200,
          });
        }

        if (url === "/api/funds") {
          fundCalls += 1;
          if (fundCalls === 1) {
            return new Response(JSON.stringify({ success: false }), {
              status: 401,
            });
          }
          return new Response(JSON.stringify({ success: true, data: ["f1"] }), {
            status: 200,
          });
        }

        return new Response(null, { status: 404 });
      });

    const [res1, res2] = await Promise.all([
      apiRequest("/api/journals", { method: "GET" }, fetchMock),
      apiRequest("/api/funds", { method: "GET" }, fetchMock),
    ]);

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(refreshCalls).toBe(1);
    expect(journalCalls).toBe(2);
    expect(fundCalls).toBe(2);
  });
});
