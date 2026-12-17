import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { CloseFiscalPeriodRequestDTO } from "@/modules/journals/domain/dto/JournalRequestDTO";
import type { CloseFiscalPeriodResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";

export interface CloseFiscalPeriodInput {
  context: AuthorizationContext | null | undefined;
  dto: CloseFiscalPeriodRequestDTO;
}

export class CloseFiscalPeriodUseCase extends BaseUseCase<
  CloseFiscalPeriodInput,
  CloseFiscalPeriodResponseDTO
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: CloseFiscalPeriodInput,
  ): Promise<Result<CloseFiscalPeriodResponseDTO, AppError>> {
    const authCheck = JournalAuthorizationPolicy.canClosePeriod(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    if (
      !Number.isInteger(input.dto.month) ||
      input.dto.month < 1 ||
      input.dto.month > 12
    ) {
      return Result.fail(
        new DomainError("Bulan periode buku harus antara 1 hingga 12", {
          code: "ERR_INVALID_FISCAL_MONTH",
        }),
      );
    }

    if (
      !Number.isInteger(input.dto.year) ||
      input.dto.year < 2000 ||
      input.dto.year > 2100
    ) {
      return Result.fail(
        new DomainError("Tahun periode buku tidak valid", {
          code: "ERR_INVALID_FISCAL_YEAR",
        }),
      );
    }

    return this.journalRepository.closeFiscalPeriod(input.dto);
  }
}
