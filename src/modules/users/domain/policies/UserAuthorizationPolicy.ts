import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";

const READ_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN_LTMNU",
  "OWNER",
  "KETUA_DKM",
  "TREASURER",
  "BENDAHARA",
  "AUDITOR",
  "PENGAWAS",
]);

const MANAGE_ROLES = new Set([
  "OWNER",
  "KETUA_DKM",
  "SUPER_ADMIN",
  "ADMIN_LTMNU",
]);

export const UserAuthorizationPolicy = {
  canReadMembers(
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

    if (!READ_ROLES.has(context.role)) {
      return Result.fail(
        new AppError("Anda tidak memiliki izin melihat daftar pengurus DKM", {
          code: "ERR_FORBIDDEN",
          statusCode: 403,
        }),
      );
    }

    return Result.ok(undefined);
  },

  canManageMembers(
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

    if (!MANAGE_ROLES.has(context.role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) yang dapat mengundang atau mengubah role pengurus",
          {
            code: "ERR_FORBIDDEN_USER_MANAGEMENT",
            statusCode: 403,
          },
        ),
      );
    }

    return Result.ok(undefined);
  },
};
