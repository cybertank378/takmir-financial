import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { FundSummaryDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import type { IFundRepository } from "@/modules/funds/domain/interfaces/IFundRepository";
import { FundAuthorizationPolicy } from "@/modules/funds/domain/policies/FundAuthorizationPolicy";

export interface GetFundSummaryInput {
  context: AuthorizationContext | null | undefined;
}

export class GetFundSummaryUseCase extends BaseUseCase<
  GetFundSummaryInput,
  FundSummaryDTO
> {
  constructor(private readonly fundRepository: IFundRepository) {
    super();
  }

  public async execute(
    input: GetFundSummaryInput,
  ): Promise<Result<FundSummaryDTO, AppError>> {
    const authCheck = await FundAuthorizationPolicy.canRead(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    return this.fundRepository.getSummary();
  }
}
