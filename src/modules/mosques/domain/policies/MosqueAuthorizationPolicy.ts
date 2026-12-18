import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { UpdateMosqueProfileRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";

const PLATFORM_ADMIN_ROLES = new Set(["SUPER_ADMIN", "ADMIN_LTMNU"]);
const GOVERNANCE_ROLES = new Set([
  "OWNER",
  "SUPER_ADMIN",
  "ADMIN_LTMNU",
  "KETUA_DKM",
]);

export const MosqueAuthorizationPolicy = {
  canReadProfile(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    if (!context || !context.userId) {
      return Result.fail(
        new AppError("Autentikasi diperlukan", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      );
    }
    return Result.ok(undefined);
  },

  canChangeSlug(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    if (!context || !context.userId) {
      return Result.fail(
        new AppError("Autentikasi diperlukan", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      );
    }

    if (context.role !== "SUPER_ADMIN") {
      return Result.fail(
        new AppError(
          "Hanya Super Admin yang dapat mengubah subdomain utama (slug) masjid",
          {
            code: "ERR_FORBIDDEN_SLUG_UPDATE",
            statusCode: 403,
          },
        ),
      );
    }

    return Result.ok(undefined);
  },

  canManageCustomDomain(
    context: AuthorizationContext | null | undefined,
    targetTenantId?: string,
  ): Result<void, AppError> {
    if (!context || !context.userId) {
      return Result.fail(
        new AppError("Autentikasi diperlukan", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      );
    }

    if (
      targetTenantId &&
      !PLATFORM_ADMIN_ROLES.has(context.role) &&
      context.tenantId !== targetTenantId
    ) {
      return Result.fail(
        new AppError("Akses lintas tenant ditolak", {
          code: "ERR_TENANT_SCOPE_VIOLATION",
          statusCode: 403,
        }),
      );
    }

    if (!GOVERNANCE_ROLES.has(context.role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) atau Super Admin yang dapat mengatur Custom Domain",
          {
            code: "ERR_FORBIDDEN_CUSTOM_DOMAIN",
            statusCode: 403,
          },
        ),
      );
    }

    return Result.ok(undefined);
  },

  canUpdateProfile(
    context: AuthorizationContext | null | undefined,
    dto: UpdateMosqueProfileRequestDTO,
    targetTenantId?: string,
  ): Result<void, AppError> {
    if (!context || !context.userId) {
      return Result.fail(
        new AppError("Autentikasi diperlukan", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      );
    }

    if (dto.slug !== undefined) {
      const slugAuth = MosqueAuthorizationPolicy.canChangeSlug(context);
      if (slugAuth.isFailure) {
        return slugAuth;
      }
    }

    if (
      targetTenantId &&
      !PLATFORM_ADMIN_ROLES.has(context.role) &&
      context.tenantId !== targetTenantId
    ) {
      return Result.fail(
        new AppError("Akses lintas tenant ditolak", {
          code: "ERR_TENANT_SCOPE_VIOLATION",
          statusCode: 403,
        }),
      );
    }

    const modifiesGovernanceFields =
      dto.approvalThreshold !== undefined ||
      dto.publicTransparencyEnabled !== undefined ||
      dto.customDomain !== undefined;

    if (modifiesGovernanceFields && !GOVERNANCE_ROLES.has(context.role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) atau Super Admin yang dapat mengubah batas approval, custom domain, atau transparansi publik",
          {
            code: "ERR_FORBIDDEN_GOVERNANCE_UPDATE",
            statusCode: 403,
          },
        ),
      );
    }

    if (
      !GOVERNANCE_ROLES.has(context.role) &&
      context.role !== "TREASURER" &&
      context.role !== "BENDAHARA"
    ) {
      return Result.fail(
        new AppError("Anda tidak memiliki izin mengubah profil masjid", {
          code: "ERR_FORBIDDEN",
          statusCode: 403,
        }),
      );
    }

    return Result.ok(undefined);
  },

  canPaginateAll(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    if (!context || !context.userId) {
      return Result.fail(
        new AppError("Autentikasi diperlukan", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      );
    }

    if (!PLATFORM_ADMIN_ROLES.has(context.role)) {
      return Result.fail(
        new AppError(
          "Hanya Super Admin atau Admin LTMNU yang dapat melihat daftar seluruh masjid",
          {
            code: "ERR_FORBIDDEN",
            statusCode: 403,
          },
        ),
      );
    }

    return Result.ok(undefined);
  },
};
