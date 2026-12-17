import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import { Permissions } from "@/security/Permissions";
import { evaluatePolicy } from "@/security/policyEngine";

export const AccountAuthorizationPolicy = {
  canRead(
    context: AuthorizationContext | null | undefined,
  ): Promise<Result<void, AppError>> {
    return evaluatePolicy(context, Permissions.ACCOUNTS_READ);
  },

  canWrite(
    context: AuthorizationContext | null | undefined,
  ): Promise<Result<void, AppError>> {
    return evaluatePolicy(context, Permissions.ACCOUNTS_WRITE);
  },
};
