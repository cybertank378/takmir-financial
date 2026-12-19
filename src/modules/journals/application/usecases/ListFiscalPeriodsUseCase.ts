import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { FiscalPeriodDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";

export interface ListFiscalPeriodsInput {
  readonly context: AuthorizationContext | null | undefined;
}

export class ListFiscalPeriodsUseCase extends BaseUseCase<
  ListFiscalPeriodsInput,
  FiscalPeriodDTO[]
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: ListFiscalPeriodsInput,
  ): Promise<Result<FiscalPeriodDTO[], AppError>> {
    const auth = JournalAuthorizationPolicy.canListPeriods(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    if (!this.journalRepository.listFiscalPeriods) {
      return Result.fail(
        new AppError("Layanan riwayat tutup buku belum tersedia", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    return this.journalRepository.listFiscalPeriods();
  }
}
