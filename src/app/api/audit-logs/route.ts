import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { CONSTANTS_API } from "@/libs/constants/api";
import {
  REQUEST_ID_HEADER,
  TENANT_ID_HEADER,
  TENANT_SLUG_HEADER,
} from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import { getAuthContext } from "@/security/AuthContext";
import { assertPlatformAccess } from "@/security/scopeGuard";

export interface AuditLogEntryDTO {
  readonly id: string;
  readonly date: string;
  readonly timestamp: string;
  readonly actor: string;
  readonly actionType: string;
  readonly targetTenant: string;
  readonly summary: string;
}

interface BackendAuditLogRaw {
  id?: string;
  created_at?: string;
  createdAt?: string;
  timestamp?: string;
  actor_name?: string;
  actorName?: string;
  actor_email?: string;
  actor?: string;
  user_id?: string;
  action?: string;
  action_type?: string;
  actionType?: string;
  event_type?: string;
  tenant_name?: string;
  tenantName?: string;
  target_tenant?: string;
  entity_type?: string;
  resource_type?: string;
  description?: string;
  summary?: string;
  message?: string;
}

function formatTimestamp(iso: string): { date: string; formatted: string } {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return { date: "", formatted: iso || "-" };
  }
  const d = new Date(parsed);
  return {
    date: d.toISOString().slice(0, 10),
    formatted: new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(d),
  };
}

function normalizeAuditLog(
  raw: BackendAuditLogRaw,
  index: number,
): AuditLogEntryDTO {
  const rawTime =
    raw.created_at ??
    raw.createdAt ??
    raw.timestamp ??
    new Date().toISOString();
  const { date, formatted } = formatTimestamp(rawTime);
  const actionType = (
    raw.action_type ??
    raw.actionType ??
    raw.action ??
    raw.event_type ??
    "SYSTEM_EVENT"
  )
    .trim()
    .toUpperCase();

  return {
    id: raw.id ?? `audit-${index}`,
    date,
    timestamp: `${formatted} WIB`,
    actor:
      raw.actor_name ??
      raw.actorName ??
      raw.actor ??
      raw.actor_email ??
      raw.user_id ??
      "Sistem",
    actionType,
    targetTenant:
      raw.tenant_name ??
      raw.tenantName ??
      raw.target_tenant ??
      raw.entity_type ??
      raw.resource_type ??
      "Global Platform",
    summary:
      raw.summary ??
      raw.description ??
      raw.message ??
      `Aktivitas ${actionType}`,
  };
}

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, async () => {
    const session = await getAuthContext();
    const guard = assertPlatformAccess(session, ["SUPER_ADMIN"]);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }

    const url = new URL(req.url);
    const page = Math.max(
      1,
      Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1,
    );
    const limit = Math.min(
      100,
      Math.max(
        1,
        Number.parseInt(url.searchParams.get("limit") ?? "20", 10) || 20,
      ),
    );
    const search = (url.searchParams.get("search") ?? "").trim();
    const action = (url.searchParams.get("action") ?? "").trim();
    const date = (url.searchParams.get("date") ?? "").trim();

    const upstreamParams = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (search) upstreamParams.set("search", search);
    if (action && action !== "ALL") upstreamParams.set("action", action);
    if (date) upstreamParams.set("date", date);

    const baseUrl = env.BACKEND_API_URL.replace(/\/$/, "");
    const ctx = getRequestContext();
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
      ...(session?.tenantId ? { [TENANT_ID_HEADER]: session.tenantId } : {}),
      ...(session?.tenantSlug
        ? { [TENANT_SLUG_HEADER]: session.tenantSlug }
        : {}),
      ...(session?.accessToken
        ? {
            Authorization: `Bearer ${session.accessToken}`,
            Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${session.accessToken}`,
          }
        : {}),
    };

    try {
      const upstreamRes = await fetch(
        `${baseUrl}${CONSTANTS_API.AUDIT.LOGS}?${upstreamParams.toString()}`,
        {
          method: "GET",
          headers,
          cache: "no-store",
        },
      );

      const rawJson = (await upstreamRes.json().catch(() => null)) as {
        data?:
          | BackendAuditLogRaw[]
          | { items?: BackendAuditLogRaw[]; total?: number };
        meta?: {
          pagination?: { page?: number; limit?: number; total?: number };
        };
        error?: { message?: string; code?: string };
        message?: string;
      } | null;

      if (!upstreamRes.ok) {
        return HttpResultHandler.fromError(
          new ApiError(
            rawJson?.error?.message ??
              rawJson?.message ??
              "Gagal memuat audit log dari server.",
            {
              statusCode: upstreamRes.status,
              code: rawJson?.error?.code ?? "ERR_AUDIT_LOGS_UPSTREAM",
            },
          ),
        );
      }

      const rawItems = Array.isArray(rawJson?.data)
        ? rawJson.data
        : (rawJson?.data?.items ?? []);
      const items = rawItems.map((item, idx) => normalizeAuditLog(item, idx));
      const total =
        rawJson?.meta?.pagination?.total ??
        (!Array.isArray(rawJson?.data) ? rawJson?.data?.total : undefined) ??
        items.length;

      return HttpResultHandler.fromResult(
        Result.ok({
          items,
          pagination: createPaginationMeta(page, limit, total),
        }),
        { message: "Audit log berhasil diambil" },
      );
    } catch {
      return HttpResultHandler.fromError(
        new ApiError(
          "Tidak dapat menghubungi layanan Audit Trail API Gateway.",
          { statusCode: 503, code: "ERR_AUDIT_LOGS_NETWORK" },
        ),
      );
    }
  });
}
