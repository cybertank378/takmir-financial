import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";

export interface RejectJournalInput {
  readonly context: AuthorizationContext | null | undefined;
  readonly id: string;
  readonly reason: string;
}

export class RejectJournalUseCase extends BaseUseCase<
  RejectJournalInput,
  JournalEntryResponseDTO
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: RejectJournalInput,
  ): Promise<Result<JournalEntryResponseDTO, AppError>> {
    const auth = JournalAuthorizationPolicy.canReject(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    if (!this.journalRepository.reject) {
      return Result.fail(
        new AppError("Layanan penolakan jurnal belum tersedia", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const res = await this.journalRepository.reject(
      input.id,
      input.reason.trim(),
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(JournalMapper.toResponseDTO(res.getValue()));
  }
}
