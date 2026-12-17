import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";

export interface ReverseJournalInput {
  context: AuthorizationContext | null | undefined;
  id: string;
  reason: string;
  idempotencyKey?: string;
}

export class ReverseJournalUseCase extends BaseUseCase<
  ReverseJournalInput,
  JournalEntryResponseDTO
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: ReverseJournalInput,
  ): Promise<Result<JournalEntryResponseDTO, AppError>> {
    const trimmedReason = input.reason.trim();
    if (trimmedReason.length < 3) {
      return Result.fail(
        new DomainError(
          "Alasan jurnal pembalik (reversal) minimal 3 karakter",
          {
            code: "ERR_REVERSAL_REASON_REQUIRED",
          },
        ),
      );
    }

    const existingRes = await this.journalRepository.getById(input.id);
    if (existingRes.isFailure) {
      return Result.fail(existingRes.getError());
    }

    const existing = existingRes.getValue();
    if (!existing) {
      return Result.fail(
        new AppError("Jurnal tidak ditemukan", {
          code: "ERR_JOURNAL_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    const authCheck = JournalAuthorizationPolicy.canReverse(
      input.context,
      existing,
    );
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const reversedRes = await this.journalRepository.reverse(
      input.id,
      trimmedReason,
      input.idempotencyKey,
    );
    if (reversedRes.isFailure) {
      return Result.fail(reversedRes.getError());
    }

    return Result.ok(JournalMapper.toResponseDTO(reversedRes.getValue()));
  }
}
