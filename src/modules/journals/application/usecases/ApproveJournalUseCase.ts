import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";

export interface ApproveJournalInput {
  context: AuthorizationContext | null | undefined;
  id: string;
}

export class ApproveJournalUseCase extends BaseUseCase<
  ApproveJournalInput,
  JournalEntryResponseDTO
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: ApproveJournalInput,
  ): Promise<Result<JournalEntryResponseDTO, AppError>> {
    const authCheck = JournalAuthorizationPolicy.canApprove(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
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

    if (existing.status !== "PENDING_APPROVAL") {
      return Result.fail(
        new DomainError(
          "Hanya jurnal berstatus PENDING_APPROVAL yang dapat disetujui",
          { code: "ERR_JOURNAL_NOT_PENDING" },
        ),
      );
    }

    const approvedRes = await this.journalRepository.approve(input.id);
    if (approvedRes.isFailure) {
      return Result.fail(approvedRes.getError());
    }

    return Result.ok(JournalMapper.toResponseDTO(approvedRes.getValue()));
  }
}
