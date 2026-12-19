import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";

export interface SubmitDraftJournalInput {
  readonly context: AuthorizationContext | null | undefined;
  readonly id: string;
  readonly idempotencyKey?: string;
}

export class SubmitDraftJournalUseCase extends BaseUseCase<
  SubmitDraftJournalInput,
  JournalEntryResponseDTO
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: SubmitDraftJournalInput,
  ): Promise<Result<JournalEntryResponseDTO, AppError>> {
    const auth = JournalAuthorizationPolicy.canSubmitDraft(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    if (!this.journalRepository.submitDraft) {
      return Result.fail(
        new AppError("Layanan submit draft jurnal belum tersedia", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const res = await this.journalRepository.submitDraft(
      input.id,
      input.idempotencyKey,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(JournalMapper.toResponseDTO(res.getValue()));
  }
}
