import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { PaginateDonationsQueryDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { DonationResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { DonationMapper } from "@/modules/donations/domain/mappers/DonationMapper";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";

export interface PaginateDonationsInput {
  context: AuthorizationContext | null | undefined;
  query: PaginateDonationsQueryDTO;
}

export class PaginateDonationsUseCase extends BaseUseCase<
  PaginateDonationsInput,
  PaginatedResultDTO<DonationResponseDTO>
> {
  constructor(private readonly donationRepository: IDonationRepository) {
    super();
  }

  public async execute(
    input: PaginateDonationsInput,
  ): Promise<Result<PaginatedResultDTO<DonationResponseDTO>, AppError>> {
    const auth = await DonationAuthorizationPolicy.canReadDonations(
      input.context,
    );
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const res = await this.donationRepository.paginateDonations(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map(DonationMapper.toResponseDTO),
      pagination: paginated.pagination,
    });
  }
}
