import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { SubscriptionUpgradeItemDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { assertPlatformAccess } from "@/security/scopeGuard";

export interface ListSubscriptionUpgradesInput {
  readonly context: AuthorizationContext | null | undefined;
}

export class ListSubscriptionUpgradesUseCase extends BaseUseCase<
  ListSubscriptionUpgradesInput,
  readonly SubscriptionUpgradeItemDTO[]
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: ListSubscriptionUpgradesInput,
  ): Promise<Result<readonly SubscriptionUpgradeItemDTO[], AppError>> {
    const role = input.context?.role?.trim().toUpperCase() ?? "";

    if (role === "SUPER_ADMIN") {
      const platformCheck = assertPlatformAccess(input.context, [
        "SUPER_ADMIN",
      ]);
      if (platformCheck.isFailure) {
        return Result.fail(platformCheck.getError());
      }
      if (!this.mosqueRepository.listAdminSubscriptionUpgrades) {
        return Result.ok([]);
      }
      return this.mosqueRepository.listAdminSubscriptionUpgrades();
    }

    if (role === "OWNER" || role === "KETUA_DKM") {
      if (!input.context?.userId || !input.context.tenantId) {
        return Result.fail(
          new AppError("Konteks tenant masjid diperlukan", {
            code: "ERR_TENANT_CONTEXT_REQUIRED",
            statusCode: 403,
          }),
        );
      }
      if (!this.mosqueRepository.listMySubscriptionUpgrades) {
        return Result.ok([]);
      }
      return this.mosqueRepository.listMySubscriptionUpgrades();
    }

    return Result.fail(
      new AppError(
        "Hanya Ketua DKM atau Super Admin yang dapat melihat daftar pengajuan upgrade paket",
        {
          code: "ERR_FORBIDDEN_UPGRADE_LIST",
          statusCode: 403,
        },
      ),
    );
  }
}
