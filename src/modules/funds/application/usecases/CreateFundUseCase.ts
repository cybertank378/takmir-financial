import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { CreateFundRequestDTO } from "@/modules/funds/domain/dto/FundRequestDTO";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import type { IFundRepository } from "@/modules/funds/domain/interfaces/IFundRepository";
import { FundMapper } from "@/modules/funds/domain/mappers/FundMapper";
import { FundAuthorizationPolicy } from "@/modules/funds/domain/policies/FundAuthorizationPolicy";

export interface CreateFundInput {
  readonly context: AuthorizationContext | null | undefined;
  readonly dto: CreateFundRequestDTO;
  readonly idempotencyKey?: string;
}

export class CreateFundUseCase extends BaseUseCase<
  CreateFundInput,
  FundResponseDTO
> {
  constructor(private readonly fundRepository: IFundRepository) {
    super();
  }

  public async execute(
    input: CreateFundInput,
  ): Promise<Result<FundResponseDTO, AppError>> {
    const auth = await FundAuthorizationPolicy.canWrite(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    if (!this.fundRepository.create) {
      return Result.fail(
        new AppError("Layanan pembuatan pos dana belum tersedia", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const res = await this.fundRepository.create(
      {
        code: input.dto.code.trim().toUpperCase(),
        name: input.dto.name.trim(),
        restrictionType: input.dto.restrictionType,
      },
      input.idempotencyKey,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(FundMapper.toResponseDTO(res.getValue()));
  }
}
