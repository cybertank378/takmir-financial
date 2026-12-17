import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { PaginateFundsQueryDTO } from "@/modules/funds/domain/dto/FundRequestDTO";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import type { IFundRepository } from "@/modules/funds/domain/interfaces/IFundRepository";
import { FundMapper } from "@/modules/funds/domain/mappers/FundMapper";
import { FundAuthorizationPolicy } from "@/modules/funds/domain/policies/FundAuthorizationPolicy";

export interface PaginateFundsInput {
  context: AuthorizationContext | null | undefined;
  query: PaginateFundsQueryDTO;
}

export class PaginateFundsUseCase extends BaseUseCase<
  PaginateFundsInput,
  PaginatedResultDTO<FundResponseDTO>
> {
  constructor(private readonly fundRepository: IFundRepository) {
    super();
  }

  public async execute(
    input: PaginateFundsInput,
  ): Promise<Result<PaginatedResultDTO<FundResponseDTO>, AppError>> {
    const authCheck = await FundAuthorizationPolicy.canRead(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.fundRepository.paginate(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map(FundMapper.toResponseDTO),
      pagination: paginated.pagination,
    });
  }
}
