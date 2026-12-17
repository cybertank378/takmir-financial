import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { CampaignResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { CampaignStatus } from "@/modules/donations/domain/entities/CampaignEntity";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { CampaignMapper } from "@/modules/donations/domain/mappers/CampaignMapper";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";

export interface UpdateCampaignStatusInput {
  context: AuthorizationContext | null | undefined;
  id: string;
  status: CampaignStatus;
}

export class UpdateCampaignStatusUseCase extends BaseUseCase<
  UpdateCampaignStatusInput,
  CampaignResponseDTO
> {
  constructor(private readonly donationRepository: IDonationRepository) {
    super();
  }

  public async execute(
    input: UpdateCampaignStatusInput,
  ): Promise<Result<CampaignResponseDTO, AppError>> {
    const auth = await DonationAuthorizationPolicy.canManageCampaign(
      input.context,
    );
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const updated = await this.donationRepository.updateCampaignStatus(
      input.id,
      input.status,
    );
    if (updated.isFailure) {
      return Result.fail(updated.getError());
    }

    return Result.ok(CampaignMapper.toResponseDTO(updated.getValue()));
  }
}
