import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { UpdateFundRequestDTO } from "@/modules/funds/domain/dto/FundRequestDTO";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import type { IFundRepository } from "@/modules/funds/domain/interfaces/IFundRepository";
import { FundMapper } from "@/modules/funds/domain/mappers/FundMapper";
import { FundAuthorizationPolicy } from "@/modules/funds/domain/policies/FundAuthorizationPolicy";

export interface UpdateFundInput {
  readonly context: AuthorizationContext | null | undefined;
  readonly id: string;
  readonly dto: UpdateFundRequestDTO;
}

export class UpdateFundUseCase extends BaseUseCase<
  UpdateFundInput,
  FundResponseDTO
> {
  constructor(private readonly fundRepository: IFundRepository) {
    super();
  }

  public async execute(
    input: UpdateFundInput,
  ): Promise<Result<FundResponseDTO, AppError>> {
    const auth = await FundAuthorizationPolicy.canWrite(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    if (!this.fundRepository.update) {
      return Result.fail(
        new AppError("Layanan pembaruan pos dana belum tersedia", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const res = await this.fundRepository.update(input.id, {
      ...(input.dto.name !== undefined ? { name: input.dto.name.trim() } : {}),
      ...(input.dto.restrictionType !== undefined
        ? { restrictionType: input.dto.restrictionType }
        : {}),
      ...(input.dto.isActive !== undefined
        ? { isActive: input.dto.isActive }
        : {}),
    });
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(FundMapper.toResponseDTO(res.getValue()));
  }
}
