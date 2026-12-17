import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { PaginateJournalsQueryDTO } from "@/modules/journals/domain/dto/JournalRequestDTO";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";

export interface PaginateJournalsInput {
  context: AuthorizationContext | null | undefined;
  query: PaginateJournalsQueryDTO;
}

export class PaginateJournalsUseCase extends BaseUseCase<
  PaginateJournalsInput,
  PaginatedResultDTO<JournalEntryResponseDTO>
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: PaginateJournalsInput,
  ): Promise<Result<PaginatedResultDTO<JournalEntryResponseDTO>, AppError>> {
    const authCheck = JournalAuthorizationPolicy.canRead(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.journalRepository.paginate(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map(JournalMapper.toResponseDTO),
      pagination: paginated.pagination,
    });
  }
}
