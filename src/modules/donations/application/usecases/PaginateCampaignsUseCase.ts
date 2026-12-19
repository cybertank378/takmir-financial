import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { PaginateCampaignsQueryDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { CampaignResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { CampaignMapper } from "@/modules/donations/domain/mappers/CampaignMapper";

export interface PaginateCampaignsInput {
  query: PaginateCampaignsQueryDTO;
}

export class PaginateCampaignsUseCase extends BaseUseCase<
  PaginateCampaignsInput,
  PaginatedResultDTO<CampaignResponseDTO>
> {
  constructor(private readonly donationRepository: IDonationRepository) {
    super();
  }

  public async execute(
    input: PaginateCampaignsInput,
  ): Promise<Result<PaginatedResultDTO<CampaignResponseDTO>, AppError>> {
    const res = await this.donationRepository.paginateCampaigns(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map(CampaignMapper.toResponseDTO),
      pagination: paginated.pagination,
    });
  }
}
