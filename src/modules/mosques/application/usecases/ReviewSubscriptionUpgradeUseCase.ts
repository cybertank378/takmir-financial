import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { ReviewSubscriptionUpgradeRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { SubscriptionUpgradeItemDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { assertPlatformAccess } from "@/security/scopeGuard";

export interface ReviewSubscriptionUpgradeInput {
  readonly context: AuthorizationContext | null | undefined;
  readonly requestId: string;
  readonly dto: ReviewSubscriptionUpgradeRequestDTO;
}

export class ReviewSubscriptionUpgradeUseCase extends BaseUseCase<
  ReviewSubscriptionUpgradeInput,
  SubscriptionUpgradeItemDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: ReviewSubscriptionUpgradeInput,
  ): Promise<Result<SubscriptionUpgradeItemDTO, AppError>> {
    const guard = assertPlatformAccess(input.context, ["SUPER_ADMIN"]);
    if (guard.isFailure) {
      return Result.fail(guard.getError());
    }

    if (!this.mosqueRepository.reviewSubscriptionUpgrade) {
      return Result.fail(
        new AppError("Layanan review pengajuan upgrade tidak tersedia", {
          code: "ERR_UPGRADE_REVIEW_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    return this.mosqueRepository.reviewSubscriptionUpgrade(
      input.requestId,
      input.dto,
    );
  }
}
