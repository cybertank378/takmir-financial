// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/security/AuthContext";

const { getAuthContextMock } = vi.hoisted(() => ({
  getAuthContextMock: vi.fn<() => Promise<SessionUser | null>>(),
}));

vi.mock("@/security/AuthContext", () => ({
  getAuthContext: getAuthContextMock,
}));

import { GET as getHealth } from "@/app/api/monitoring/health/route";
import { POST as controlService } from "@/app/api/monitoring/services/[serviceId]/[action]/route";

function makeSession(role: SessionUser["role"]): SessionUser {
  return {
    userId: "01950000-0000-7000-8000-000000000010",
    role,
    tenantId:
      role === "SUPER_ADMIN" || role === "ADMIN_LTMNU"
        ? undefined
        : "01950000-0000-7000-8000-000000000001",
    tenantSlug:
      role === "SUPER_ADMIN" || role === "ADMIN_LTMNU"
        ? undefined
        : "al-ikhlas",
    email: `${role.toLowerCase()}@takmiramanah.id`,
    name: `User ${role}`,
    accessToken: "mock-token",
  };
}

describe("Monitoring BFF Routes — RBAC & Normalization (Triple-A)", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("rejects ADMIN_LTMNU and OWNER with 403 Forbidden on container control route (negative)", async () => {
    // Arrange
    getAuthContextMock
      .mockResolvedValueOnce(makeSession("ADMIN_LTMNU"))
      .mockResolvedValueOnce(makeSession("OWNER"));

    // Act
    const ltmnuRes = await controlService(
      new Request(
        "http://localhost/api/monitoring/services/ledger-service/restart",
        {
          method: "POST",
        },
      ),
      {
        params: Promise.resolve({
          serviceId: "ledger-service",
          action: "restart",
        }),
      },
    );
    const ownerRes = await controlService(
      new Request(
        "http://localhost/api/monitoring/services/ledger-service/stop",
        {
          method: "POST",
        },
      ),
      {
        params: Promise.resolve({
          serviceId: "ledger-service",
          action: "stop",
        }),
      },
    );

    // Assert
    expect(ltmnuRes.status).toBe(403);
    expect(ownerRes.status).toBe(403);
  });

  it("rejects invalid container action with 400 and forwards valid SUPER_ADMIN action to Gateway", async () => {
    // Arrange
    getAuthContextMock.mockResolvedValue(makeSession("SUPER_ADMIN"));
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            success: true,
            message: "Ledger service restarted",
            data: { service: "ledger-service", action: "restart" },
          }),
          { status: 200 },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    // Act
    const invalidRes = await controlService(
      new Request(
        "http://localhost/api/monitoring/services/ledger-service/destroy",
        {
          method: "POST",
        },
      ),
      {
        params: Promise.resolve({
          serviceId: "ledger-service",
          action: "destroy",
        }),
      },
    );
    const validRes = await controlService(
      new Request(
        "http://localhost/api/monitoring/services/ledger-service/restart",
        {
          method: "POST",
        },
      ),
      {
        params: Promise.resolve({
          serviceId: "ledger-service",
          action: "restart",
        }),
      },
    );

    // Assert
    expect(invalidRes.status).toBe(400);
    expect(validRes.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/system/services/ledger-service/restart"),
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("normalizes Golang /api/v1/system/health payload cleanly for SUPER_ADMIN and blocks OWNER", async () => {
    // Arrange
    getAuthContextMock
      .mockResolvedValueOnce(makeSession("OWNER"))
      .mockResolvedValueOnce(makeSession("SUPER_ADMIN"));

    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              success: true,
              data: {
                average_latency_ms: 12,
                checked_at: "2026-12-18T18:53:36Z",
                docker_connected: true,
                healthy_count: 2,
                total_count: 2,
                rls_status: "ACTIVE",
                services: [
                  {
                    id: "api-gateway",
                    name: "API Gateway",
                    container_name: "masjid-financial-api-gateway-1",
                    port: 2000,
                    status: "HEALTHY",
                    container_state: "running",
                    uptime: "Up 6 minutes (healthy)",
                    latency_ms: 2,
                    controllable: false,
                    protected_reason: "Protected",
                  },
                  {
                    id: "ledger-service",
                    name: "Ledger ISAK 35 Service",
                    container_name: "masjid-financial-ledger-api-1",
                    port: 2002,
                    status: "HEALTHY",
                    container_state: "running",
                    uptime: "Up 6 minutes (healthy)",
                    latency_ms: 18,
                    controllable: true,
                  },
                ],
              },
            }),
            { status: 200 },
          ),
      ),
    );

    // Act
    const forbiddenRes = await getHealth(
      new Request("http://localhost/api/monitoring/health"),
    );
    const okRes = await getHealth(
      new Request("http://localhost/api/monitoring/health"),
    );

    // Assert
    expect(forbiddenRes.status).toBe(403);
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as {
      data: {
        healthyCount: number;
        totalCount: number;
        dockerConnected: boolean;
        services: Array<{ name: string; containerName: string; port: string }>;
      };
    };
    expect(body.data.healthyCount).toBe(2);
    expect(body.data.totalCount).toBe(2);
    expect(body.data.dockerConnected).toBe(true);
    expect(body.data.services[0]?.name).toBe("API Gateway");
    expect(body.data.services[0]?.port).toBe(":2000");
    expect(body.data.services[1]?.containerName).toBe(
      "masjid-financial-ledger-api-1",
    );
  });
});
