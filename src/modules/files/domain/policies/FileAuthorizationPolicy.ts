import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import { Permissions } from "@/security/Permissions";
import { hasRolePermission } from "@/security/rbacConfig";
import { enforceTenantScope } from "@/security/scopeGuard";

export class FileAuthorizationPolicy {
  public canUpload(
    context: AuthorizationContext | null | undefined,
  ): Result<string, AppError> {
    const scopeResult = enforceTenantScope(context);
    if (scopeResult.isFailure) {
      return scopeResult;
    }

    const allowed =
      Boolean(
        context && hasRolePermission(context.role, Permissions.JOURNALS_CREATE),
      ) || Boolean(context?.permissions?.includes(Permissions.JOURNALS_CREATE));

    if (!allowed) {
      return Result.fail(
        new AppError("Anda tidak memiliki izin mengunggah bukti transaksi", {
          code: "ERR_FORBIDDEN",
          statusCode: 403,
        }),
      );
    }

    return scopeResult;
  }

  public canRead(
    context: AuthorizationContext | null | undefined,
    resourceTenantId: string,
  ): Result<string, AppError> {
    const scopeResult = enforceTenantScope(context, resourceTenantId);
    if (scopeResult.isFailure) {
      return scopeResult;
    }

    const allowed =
      Boolean(
        context && hasRolePermission(context.role, Permissions.JOURNALS_READ),
      ) || Boolean(context?.permissions?.includes(Permissions.JOURNALS_READ));

    if (!allowed) {
      return Result.fail(
        new AppError("Anda tidak memiliki izin mengakses dokumen ini", {
          code: "ERR_FORBIDDEN",
          statusCode: 403,
        }),
      );
    }

    return scopeResult;
  }
}
