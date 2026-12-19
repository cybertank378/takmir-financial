import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import { ValidationError } from "@/core/errors/ValidationError";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { REQUEST_ID_HEADER } from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import { getAuthContext } from "@/security/AuthContext";
import { assertPlatformAccess } from "@/security/scopeGuard";

const ALLOWED_ACTIONS = new Set(["start", "stop", "restart"]);
const SERVICE_ID_REGEX = /^[a-z0-9][a-z0-9_-]{1,63}$/i;

export async function POST(
  req: Request,
  routeContext: { params: Promise<{ serviceId: string; action: string }> },
): Promise<Response> {
  return runWithRequestContext(req, async () => {
    const session = await getAuthContext();
    const guard = assertPlatformAccess(session, ["SUPER_ADMIN"]);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }

    const { serviceId, action } = await routeContext.params;
    const normalizedAction = (action ?? "").trim().toLowerCase();
    const normalizedServiceId = (serviceId ?? "").trim();

    if (!SERVICE_ID_REGEX.test(normalizedServiceId)) {
      return HttpResultHandler.fromError(
        new ValidationError("ID layanan tidak valid."),
      );
    }

    if (!ALLOWED_ACTIONS.has(normalizedAction)) {
      return HttpResultHandler.fromError(
        new ValidationError(
          "Aksi kontrol container hanya mendukung start, stop, atau restart.",
        ),
      );
    }

    const baseUrl = env.BACKEND_API_URL.replace(/\/$/, "");
    const ctx = getRequestContext();
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
      ...(session?.accessToken
        ? {
            Authorization: `Bearer ${session.accessToken}`,
            Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${session.accessToken}`,
          }
        : {}),
    };

    try {
      const upstreamRes = await fetch(
        `${baseUrl}/api/v1/system/services/${encodeURIComponent(normalizedServiceId)}/${normalizedAction}`,
        {
          method: "POST",
          headers,
          cache: "no-store",
        },
      );

      const rawJson = (await upstreamRes.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: unknown;
        error?: { message?: string; code?: string };
      } | null;

      if (!upstreamRes.ok) {
        const errMessage =
          rawJson?.error?.message ??
          rawJson?.message ??
          `Gagal mengeksekusi aksi ${normalizedAction} pada layanan ${normalizedServiceId}.`;
        return HttpResultHandler.fromError(
          new ApiError(errMessage, {
            statusCode: upstreamRes.status,
            code: rawJson?.error?.code ?? "CONTAINER_CONTROL_FAILED",
          }),
        );
      }

      return HttpResultHandler.fromResult(
        Result.ok(
          rawJson?.data ?? {
            serviceId: normalizedServiceId,
            action: normalizedAction,
            executedAt: new Date().toISOString(),
          },
        ),
        {
          message:
            rawJson?.message ??
            `Aksi ${normalizedAction.toUpperCase()} untuk layanan ${normalizedServiceId} berhasil dieksekusi.`,
        },
      );
    } catch {
      return HttpResultHandler.fromError(
        new ApiError(
          "Tidak dapat menghubungi API Gateway untuk mengontrol container Docker.",
          { statusCode: 502, code: "GATEWAY_UNREACHABLE" },
        ),
      );
    }
  });
}
