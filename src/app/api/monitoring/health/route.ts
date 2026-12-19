import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { REQUEST_ID_HEADER } from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import { getAuthContext } from "@/security/AuthContext";
import { assertPlatformAccess } from "@/security/scopeGuard";

export type MonitoringServiceStatus =
  | "HEALTHY"
  | "STOPPED"
  | "DEGRADED"
  | "DOWN";

export interface MonitoringServiceMetric {
  readonly id: string;
  readonly name: string;
  readonly containerName: string | null;
  readonly port: string;
  readonly status: MonitoringServiceStatus;
  readonly containerState: string;
  readonly uptime: string;
  readonly latencyMs: number;
  readonly controllable: boolean;
  readonly protectedReason: string | null;
}

export interface SystemHealthSnapshot {
  readonly overallStatus: "HEALTHY" | "DEGRADED" | "DOWN";
  readonly checkedAt: string;
  readonly healthyCount: number;
  readonly totalCount: number;
  readonly averageLatencyMs: number;
  readonly dockerConnected: boolean;
  readonly rlsStatus: string;
  readonly services: readonly MonitoringServiceMetric[];
}

interface BackendServiceRaw {
  id?: string;
  service?: string;
  name?: string;
  container_name?: string;
  containerName?: string;
  port?: string | number;
  status?: string;
  container_state?: string;
  containerState?: string;
  lifecycle_state?: string;
  uptime?: string;
  uptime_percent?: string;
  latency_ms?: number;
  latencyMs?: number;
  controllable?: boolean;
  protected_reason?: string;
  protectedReason?: string;
}

export function normalizeServiceStatus(
  status?: string,
  containerState?: string,
): MonitoringServiceStatus {
  const s = (status ?? "").trim().toUpperCase();
  const c = (containerState ?? "").trim().toLowerCase();

  if (s === "HEALTHY" || s === "OK" || s === "UP") {
    return "HEALTHY";
  }
  if (s === "STOPPED" || c === "exited" || c === "stopped" || c === "created") {
    return "STOPPED";
  }
  if (s === "DEGRADED" || c === "restarting" || c === "paused") {
    return "DEGRADED";
  }
  if (s === "DOWN" || s === "UNHEALTHY" || c === "dead") {
    return "DOWN";
  }
  return "DEGRADED";
}

async function fetchGatewayHealth(): Promise<SystemHealthSnapshot> {
  const baseUrl = env.BACKEND_API_URL.replace(/\/$/, "");
  const ctx = getRequestContext();
  const session = await getAuthContext();
  const startedAt = Date.now();

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
    ...(session?.accessToken
      ? {
          Authorization: `Bearer ${session.accessToken}`,
          Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${session.accessToken}`,
        }
      : {}),
  };

  try {
    const res = await fetch(`${baseUrl}/api/v1/system/health`, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    if (res.ok) {
      const json = (await res.json()) as {
        data?: {
          status?: string;
          overall_status?: string;
          overallStatus?: string;
          checked_at?: string;
          checkedAt?: string;
          healthy_count?: number;
          healthyCount?: number;
          total_count?: number;
          totalCount?: number;
          average_latency_ms?: number;
          averageLatencyMs?: number;
          docker_connected?: boolean;
          dockerConnected?: boolean;
          rls_status?: string;
          rlsStatus?: string;
          services?: BackendServiceRaw[];
        };
      };
      const payload = json?.data;
      if (payload?.services && payload.services.length > 0) {
        const services: MonitoringServiceMetric[] = payload.services.map(
          (svc, idx) => {
            const resolvedName =
              svc.name?.trim() ||
              svc.service?.trim() ||
              svc.id?.trim() ||
              `Layanan #${idx + 1}`;
            const resolvedId =
              svc.id?.trim() ||
              svc.service?.trim() ||
              `${resolvedName.toLowerCase().replace(/\s+/g, "-")}-${idx}`;
            const resolvedPort =
              typeof svc.port === "number"
                ? `:${svc.port}`
                : svc.port?.trim() || "-";
            const containerState =
              svc.container_state ??
              svc.containerState ??
              svc.lifecycle_state ??
              "unknown";
            const status = normalizeServiceStatus(svc.status, containerState);

            return {
              id: resolvedId,
              name: resolvedName,
              containerName: svc.container_name ?? svc.containerName ?? null,
              port: resolvedPort,
              status,
              containerState,
              uptime: svc.uptime ?? svc.uptime_percent ?? "-",
              latencyMs: Math.max(
                0,
                Math.round(svc.latency_ms ?? svc.latencyMs ?? 0),
              ),
              controllable: Boolean(svc.controllable),
              protectedReason:
                svc.protected_reason ?? svc.protectedReason ?? null,
            };
          },
        );

        const computedHealthy = services.filter(
          (s) => s.status === "HEALTHY",
        ).length;
        const healthyCount =
          payload.healthy_count ?? payload.healthyCount ?? computedHealthy;
        const totalCount =
          payload.total_count ?? payload.totalCount ?? services.length;
        const computedAvgLatency =
          services.length > 0
            ? Math.round(
                services.reduce((sum, s) => sum + s.latencyMs, 0) /
                  services.length,
              )
            : 0;
        const averageLatencyMs = Math.max(
          0,
          Math.round(
            payload.average_latency_ms ??
              payload.averageLatencyMs ??
              computedAvgLatency,
          ),
        );

        const overallStatus: "HEALTHY" | "DEGRADED" | "DOWN" =
          healthyCount === 0
            ? "DOWN"
            : healthyCount < totalCount
              ? "DEGRADED"
              : "HEALTHY";

        return {
          overallStatus,
          checkedAt:
            payload.checked_at ?? payload.checkedAt ?? new Date().toISOString(),
          healthyCount,
          totalCount,
          averageLatencyMs,
          dockerConnected: Boolean(
            payload.docker_connected ?? payload.dockerConnected ?? false,
          ),
          rlsStatus: payload.rls_status ?? payload.rlsStatus ?? "ACTIVE",
          services,
        };
      }
    }

    // Probe langsung /health pada API Gateway bila /api/v1/system/health tidak tersedia
    const probeStart = Date.now();
    const probeRes = await fetch(`${baseUrl}/health`, {
      method: "GET",
      cache: "no-store",
    });
    const probeLatency = Math.max(1, Date.now() - probeStart);
    const gatewayHealthy = probeRes.ok;

    return {
      overallStatus: gatewayHealthy ? "HEALTHY" : "DOWN",
      checkedAt: new Date().toISOString(),
      healthyCount: gatewayHealthy ? 1 : 0,
      totalCount: 1,
      averageLatencyMs: probeLatency,
      dockerConnected: false,
      rlsStatus: "UNKNOWN",
      services: [
        {
          id: "api-gateway",
          name: "API Gateway",
          containerName: null,
          port: ":2000",
          status: gatewayHealthy ? "HEALTHY" : "DOWN",
          containerState: gatewayHealthy ? "running" : "exited",
          uptime: gatewayHealthy ? "Live Probe OK" : "Offline",
          latencyMs: probeLatency,
          controllable: false,
          protectedReason:
            "Gateway utama tidak dapat dihentikan dari dashboard",
        },
      ],
    };
  } catch {
    const elapsed = Math.max(1, Date.now() - startedAt);
    return {
      overallStatus: "DOWN",
      checkedAt: new Date().toISOString(),
      healthyCount: 0,
      totalCount: 1,
      averageLatencyMs: elapsed,
      dockerConnected: false,
      rlsStatus: "UNKNOWN",
      services: [
        {
          id: "api-gateway",
          name: "API Gateway",
          containerName: "takmir-api-gateway",
          port: ":2000",
          status: "DOWN",
          containerState: "exited",
          uptime: "0.00%",
          latencyMs: elapsed,
          controllable: false,
          protectedReason:
            "Gateway utama tidak dapat dihentikan dari dashboard",
        },
      ],
    };
  }
}

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, async () => {
    const context = await getAuthContext();
    const guard = assertPlatformAccess(context, ["SUPER_ADMIN"]);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }

    const snapshot = await fetchGatewayHealth();
    return HttpResultHandler.fromResult(Result.ok(snapshot), {
      message: "Status kesehatan microservices berhasil diambil",
    });
  });
}
