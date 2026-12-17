import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import { Permissions } from "@/security/Permissions";
import { evaluatePolicy } from "@/security/policyEngine";

const CAMPAIGN_MANAGER_ROLES = new Set(["OWNER", "TREASURER", "SUPER_ADMIN"]);

export const DonationAuthorizationPolicy = {
  async canManageCampaign(
    context: AuthorizationContext | null | undefined,
  ): Promise<Result<void, AppError>> {
    const base = await evaluatePolicy(context, Permissions.DONATIONS_MANAGE);
    if (base.isFailure) {
      return base;
    }

    if (!context || !CAMPAIGN_MANAGER_ROLES.has(context.role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) atau Bendahara (TREASURER) yang dapat mengelola kampanye donasi",
          { code: "ERR_FORBIDDEN_CAMPAIGN_MANAGE", statusCode: 403 },
        ),
      );
    }

    return Result.ok(undefined);
  },

  async canReadDonations(
    context: AuthorizationContext | null | undefined,
  ): Promise<Result<void, AppError>> {
    return evaluatePolicy(context, Permissions.DONATIONS_READ);
  },

  /**
   * Jamaah publik boleh membuat transaksi donasi & mengecek status donasi tanpa harus login.
   */
  canCheckoutPublic(): Result<void, AppError> {
    return Result.ok(undefined);
  },
};
