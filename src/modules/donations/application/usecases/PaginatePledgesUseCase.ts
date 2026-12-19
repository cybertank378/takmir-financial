import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { PaginatePledgesQueryDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { PledgeResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { PledgeMapper } from "@/modules/donations/domain/mappers/PledgeMapper";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";

export interface PaginatePledgesInput {
  readonly context: AuthorizationContext | null;
  readonly query: PaginatePledgesQueryDTO;
}

export class PaginatePledgesUseCase {
  constructor(private readonly repository: IDonationRepository) {}

  public async execute(
    input: PaginatePledgesInput,
  ): Promise<Result<PaginatedResultDTO<PledgeResponseDTO>, AppError>> {
    const auth = await DonationAuthorizationPolicy.canReadDonations(
      input.context,
    );
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const res = await this.repository.paginatePledges(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map((item) => PledgeMapper.toResponseDTO(item)),
      pagination: paginated.pagination,
    });
  }
}
