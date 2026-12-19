import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import {
  isPlatformRole,
  isReadOnlyRole,
  normalizePlatformOrTenantRole,
  PLATFORM_ROLES,
  type PlatformRole,
} from "./rbacConfig";

const MUTATION_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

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

  if (isPlatformRole(context.role)) {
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

export function canAccessFinanceFlow(
  tenantStatus?: string | null,
  subscriptionStatus?: string | null,
): boolean {
  return (
    tenantStatus?.trim().toUpperCase() === "ACTIVE" &&
    subscriptionStatus?.trim().toUpperCase() === "ACTIVE"
  );
}

/**
 * Menolak akses ke endpoint finansial otonom masjid/musholla jika:
 * 1. Role termasuk PLATFORM_ROLES (SUPER_ADMIN / ADMIN_LTMNU),
 * 2. Sesi tidak memiliki tenantId,
 * 3. Masjid/musholla belum terverifikasi (tenantStatus !== ACTIVE),
 * 4. Masjid/musholla belum berlangganan fitur manajemen keuangan (subscriptionStatus !== ACTIVE),
 * 5. Role AUDITOR mencoba metode mutasi (POST/PATCH/PUT/DELETE).
 */
export function assertTenantAutonomousAccess(
  session: AuthorizationContext | null | undefined,
  httpMethod?: string,
): Result<string, AppError> {
  if (!session || !session.userId) {
    return Result.fail(
      new AppError("Autentikasi diperlukan", {
        code: "ERR_UNAUTHORIZED",
        statusCode: 401,
      }),
    );
  }

  if (isPlatformRole(session.role)) {
    return Result.fail(
      new AppError(
        "Akses keuangan otonom masjid ditolak untuk peran platform/LTMNU",
        {
          code: "ERR_FORBIDDEN_TENANT_AUTONOMOUS_ONLY",
          statusCode: 403,
        },
      ),
    );
  }

  if (!session.tenantId || session.tenantId.trim().length === 0) {
    return Result.fail(
      new AppError("Konteks masjid (tenantId) wajib tersedia pada sesi", {
        code: "ERR_TENANT_CONTEXT_MISSING",
        statusCode: 403,
      }),
    );
  }

  if (
    session.tenantStatus &&
    session.tenantStatus.trim().toUpperCase() !== "ACTIVE"
  ) {
    return Result.fail(
      new AppError(
        "Masjid/musholla belum terverifikasi. Hubungi LTMNU untuk aktivasi sebelum mengakses manajemen keuangan.",
        {
          code: "ERR_TENANT_NOT_VERIFIED",
          statusCode: 403,
        },
      ),
    );
  }

  if (
    session.subscriptionStatus &&
    session.subscriptionStatus.trim().toUpperCase() !== "ACTIVE"
  ) {
    return Result.fail(
      new AppError(
        "Fitur manajemen keuangan hanya dapat diakses oleh masjid/musholla yang berlangganan aktif.",
        {
          code: "ERR_FINANCE_SUBSCRIPTION_REQUIRED",
          statusCode: 403,
        },
      ),
    );
  }

  if (
    httpMethod &&
    MUTATION_METHODS.has(httpMethod.toUpperCase()) &&
    isReadOnlyRole(session.role)
  ) {
    return Result.fail(
      new AppError("Peran Pengawas (AUDITOR) hanya memiliki akses baca-saja", {
        code: "ERR_FORBIDDEN_READ_ONLY_ROLE",
        statusCode: 403,
      }),
    );
  }

  return Result.ok(session.tenantId);
}

/**
 * Memastikan hanya role platform yang diizinkan (SUPER_ADMIN / ADMIN_LTMNU)
 * yang dapat mengakses endpoint lintas-tenant/platform.
 */
export function assertPlatformAccess(
  session: AuthorizationContext | null | undefined,
  allowedPlatformRoles: readonly PlatformRole[] = PLATFORM_ROLES,
): Result<void, AppError> {
  if (!session || !session.userId) {
    return Result.fail(
      new AppError("Autentikasi diperlukan", {
        code: "ERR_UNAUTHORIZED",
        statusCode: 401,
      }),
    );
  }

  const normalizedRole = normalizePlatformOrTenantRole(session.role);
  const isAllowed = allowedPlatformRoles.some((r) => r === normalizedRole);
  if (!isAllowed) {
    return Result.fail(
      new AppError("Akses endpoint platform tidak diizinkan untuk peran Anda", {
        code: "ERR_FORBIDDEN_PLATFORM_ONLY",
        statusCode: 403,
      }),
    );
  }

  return Result.ok(undefined);
}
