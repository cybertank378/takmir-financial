import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { Permission } from "./Permissions";
import {
  hasRolePermission,
  isPlatformRole,
  isReadOnlyRole,
} from "./rbacConfig";

const MUTATION_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export interface PolicyOptions {
  targetTenantId?: string;
  httpMethod?: string;
  customCheck?: (context: AuthorizationContext) => boolean | Promise<boolean>;
}

export async function evaluatePolicy(
  context: AuthorizationContext | null | undefined,
  requiredPermission?: Permission | readonly Permission[],
  options?: PolicyOptions,
): Promise<Result<void, AppError>> {
  if (!context || !context.userId) {
    return Result.fail(
      new AppError("Autentikasi diperlukan", {
        code: "ERR_UNAUTHORIZED",
        statusCode: 401,
      }),
    );
  }

  if (
    options?.httpMethod &&
    MUTATION_METHODS.has(options.httpMethod.toUpperCase()) &&
    isReadOnlyRole(context.role)
  ) {
    return Result.fail(
      new AppError("Peran Pengawas (AUDITOR) dilarang melakukan mutasi data", {
        code: "ERR_FORBIDDEN_READ_ONLY_ROLE",
        statusCode: 403,
      }),
    );
  }

  if (requiredPermission) {
    const requiredList = Array.isArray(requiredPermission)
      ? requiredPermission
      : [requiredPermission];

    const hasAnyPermission = requiredList.some(
      (perm) =>
        hasRolePermission(context.role, perm) ||
        Boolean(context.permissions?.includes(perm)),
    );

    if (!hasAnyPermission) {
      return Result.fail(
        new AppError("Anda tidak memiliki izin untuk melakukan aksi ini", {
          code: "ERR_FORBIDDEN",
          statusCode: 403,
        }),
      );
    }
  }

  if (
    options?.targetTenantId &&
    !isPlatformRole(context.role) &&
    context.tenantId !== options.targetTenantId
  ) {
    return Result.fail(
      new AppError("Akses lintas tenant ditolak", {
        code: "ERR_TENANT_SCOPE_VIOLATION",
        statusCode: 403,
      }),
    );
  }

  if (options?.customCheck) {
    const allowed = await options.customCheck(context);
    if (!allowed) {
      return Result.fail(
        new AppError("Akses ditolak oleh kebijakan otorisasi", {
          code: "ERR_FORBIDDEN",
          statusCode: 403,
        }),
      );
    }
  }

  return Result.ok(undefined);
}
