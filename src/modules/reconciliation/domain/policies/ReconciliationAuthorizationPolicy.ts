import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";

const ALLOWED_RECONCILIATION_ROLES = new Set([
  "OWNER",
  "TREASURER",
  "KETUA_DKM",
  "BENDAHARA",
]);

function normalizeRole(role?: string | null): string {
  return role?.trim().toUpperCase() ?? "";
}

function assertAuthorizedReconciliationContext(
  context: AuthorizationContext | null | undefined,
  actionLabel: string,
): Result<string, AppError> {
  if (!context || !context.userId) {
    return Result.fail(
      new AppError("Autentikasi diperlukan", {
        code: "ERR_UNAUTHORIZED",
        statusCode: 401,
      }),
    );
  }

  const role = normalizeRole(context.role);
  if (!ALLOWED_RECONCILIATION_ROLES.has(role)) {
    return Result.fail(
      new AppError(
        `Hanya Ketua DKM (OWNER) dan Bendahara (TREASURER) yang diizinkan untuk ${actionLabel}`,
        {
          code: "ERR_FORBIDDEN_RECONCILIATION",
          statusCode: 403,
        },
      ),
    );
  }

  if (!context.tenantId || context.tenantId.trim().length === 0) {
    return Result.fail(
      new AppError("Konteks masjid (tenantId) wajib tersedia pada sesi", {
        code: "ERR_TENANT_CONTEXT_MISSING",
        statusCode: 403,
      }),
    );
  }

  if (
    context.tenantStatus &&
    context.tenantStatus.trim().toUpperCase() !== "ACTIVE"
  ) {
    return Result.fail(
      new AppError(
        "Masjid/musholla belum terverifikasi untuk mengakses rekonsiliasi bank",
        {
          code: "ERR_TENANT_NOT_VERIFIED",
          statusCode: 403,
        },
      ),
    );
  }

  if (
    context.subscriptionStatus &&
    context.subscriptionStatus.trim().toUpperCase() !== "ACTIVE"
  ) {
    return Result.fail(
      new AppError(
        "Fitur rekonsiliasi bank hanya tersedia bagi masjid dengan langganan keuangan aktif",
        {
          code: "ERR_FINANCE_SUBSCRIPTION_REQUIRED",
          statusCode: 403,
        },
      ),
    );
  }

  return Result.ok(context.tenantId);
}

export const ReconciliationAuthorizationPolicy = {
  canList(
    context: AuthorizationContext | null | undefined,
  ): Result<string, AppError> {
    return assertAuthorizedReconciliationContext(
      context,
      "melihat daftar mutasi bank",
    );
  },

  canUpload(
    context: AuthorizationContext | null | undefined,
  ): Result<string, AppError> {
    return assertAuthorizedReconciliationContext(
      context,
      "mengunggah mutasi bank",
    );
  },

  canMatch(
    context: AuthorizationContext | null | undefined,
  ): Result<string, AppError> {
    return assertAuthorizedReconciliationContext(
      context,
      "mencocokkan transaksi mutasi bank",
    );
  },

  canAutoMatch(
    context: AuthorizationContext | null | undefined,
  ): Result<string, AppError> {
    return assertAuthorizedReconciliationContext(
      context,
      "menjalankan pencocokan otomatis mutasi bank",
    );
  },
};
