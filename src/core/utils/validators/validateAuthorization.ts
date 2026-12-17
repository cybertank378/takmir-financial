import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type {
  AuthorizationContext,
  AuthorizationRule,
} from "@/core/types/AuthorizationRule";

export async function validateAuthorization<TResource = unknown>(
  rule: AuthorizationRule<TResource>,
  context: AuthorizationContext | null | undefined,
  target?: TResource,
): Promise<Result<void, AppError>> {
  if (!context || !context.userId) {
    return Result.fail(
      new AppError("Autentikasi diperlukan untuk mengakses resource ini", {
        code: "ERR_UNAUTHORIZED",
        statusCode: 401,
      }),
    );
  }

  if (rule.condition) {
    const allowed = await rule.condition(context, target);
    if (!allowed) {
      return Result.fail(
        new AppError(
          `Anda tidak memiliki izin untuk aksi '${rule.action}' pada '${rule.resource}'`,
          {
            code: "ERR_FORBIDDEN",
            statusCode: 403,
          },
        ),
      );
    }
  }

  return Result.ok(undefined);
}
