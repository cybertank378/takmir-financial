import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";

export function enforceTenantScope(
  context: AuthorizationContext | null | undefined,
  resourceTenantId?: string | null,
): Result<string, AppError> {
  if (!context || !context.userId) {
    return Result.fail(
      new AppError("Autentikasi diperlukan", {
        code: "ERR_UNAUTHORIZED",
        statusCode: 401,
      }),
    );
  }

  if (context.role === "SUPER_ADMIN") {
    return Result.ok(resourceTenantId ?? context.tenantId ?? "");
  }

  if (!context.tenantId) {
    return Result.fail(
      new AppError("Konteks tenant tidak ditemukan pada sesi", {
        code: "ERR_TENANT_CONTEXT_MISSING",
        statusCode: 403,
      }),
    );
  }

  if (resourceTenantId && resourceTenantId !== context.tenantId) {
    return Result.fail(
      new AppError("Akses ke data tenant lain tidak diizinkan", {
        code: "ERR_TENANT_SCOPE_VIOLATION",
        statusCode: 403,
      }),
    );
  }

  return Result.ok(context.tenantId);
}
