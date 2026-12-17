import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import type { IFundRepository } from "@/modules/funds/domain/interfaces/IFundRepository";
import { FundMapper } from "@/modules/funds/domain/mappers/FundMapper";
import { FundAuthorizationPolicy } from "@/modules/funds/domain/policies/FundAuthorizationPolicy";

export interface GetFundByIdInput {
  context: AuthorizationContext | null | undefined;
  id: string;
}

export class GetFundByIdUseCase extends BaseUseCase<
  GetFundByIdInput,
  FundResponseDTO
> {
  constructor(private readonly fundRepository: IFundRepository) {
    super();
  }

  public async execute(
    input: GetFundByIdInput,
  ): Promise<Result<FundResponseDTO, AppError>> {
    const authCheck = await FundAuthorizationPolicy.canRead(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.fundRepository.getById(input.id);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const entity = res.getValue();
    if (!entity) {
      return Result.fail(
        new AppError("Dana masjid tidak ditemukan", {
          code: "ERR_FUND_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    return Result.ok(FundMapper.toResponseDTO(entity));
  }
}
