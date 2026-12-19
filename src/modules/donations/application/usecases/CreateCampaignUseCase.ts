import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { CreateCampaignRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { CampaignResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { CampaignMapper } from "@/modules/donations/domain/mappers/CampaignMapper";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";
import { Money } from "@/modules/journals/domain/value-objects/Money";

export interface CreateCampaignInput {
  context: AuthorizationContext | null | undefined;
  dto: CreateCampaignRequestDTO;
  idempotencyKey?: string;
}

export class CreateCampaignUseCase extends BaseUseCase<
  CreateCampaignInput,
  CampaignResponseDTO
> {
  constructor(private readonly donationRepository: IDonationRepository) {
    super();
  }

  public async execute(
    input: CreateCampaignInput,
  ): Promise<Result<CampaignResponseDTO, AppError>> {
    const auth = await DonationAuthorizationPolicy.canManageCampaign(
      input.context,
    );
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const targetMoney = Money.create(input.dto.targetAmount);
    if (targetMoney.isFailure) {
      return Result.fail(targetMoney.getError());
    }

    const created = await this.donationRepository.createCampaign(
      input.dto,
      input.idempotencyKey,
    );
    if (created.isFailure) {
      return Result.fail(created.getError());
    }

    return Result.ok(CampaignMapper.toResponseDTO(created.getValue()));
  }
}
