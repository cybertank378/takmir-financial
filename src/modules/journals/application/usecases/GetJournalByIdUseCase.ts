import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";

export interface GetJournalByIdInput {
  context: AuthorizationContext | null | undefined;
  id: string;
}

export class GetJournalByIdUseCase extends BaseUseCase<
  GetJournalByIdInput,
  JournalEntryResponseDTO
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: GetJournalByIdInput,
  ): Promise<Result<JournalEntryResponseDTO, AppError>> {
    const authCheck = JournalAuthorizationPolicy.canRead(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.journalRepository.getById(input.id);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const entity = res.getValue();
    if (!entity) {
      return Result.fail(
        new AppError("Jurnal tidak ditemukan", {
          code: "ERR_JOURNAL_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    return Result.ok(JournalMapper.toResponseDTO(entity));
  }
}
