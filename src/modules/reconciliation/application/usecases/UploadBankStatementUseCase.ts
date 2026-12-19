import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { UploadBankStatementRequestDTO } from "@/modules/reconciliation/domain/dto/ReconciliationRequestDTO";
import type { UploadBankStatementResultDTO } from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import type { IReconciliationRepository } from "@/modules/reconciliation/domain/interfaces/IReconciliationRepository";
import { BankTransactionMapper } from "@/modules/reconciliation/domain/mappers/BankTransactionMapper";
import { BankStatementCsvParser } from "@/modules/reconciliation/domain/parsers/BankStatementCsvParser";
import { ReconciliationAuthorizationPolicy } from "@/modules/reconciliation/domain/policies/ReconciliationAuthorizationPolicy";

export interface UploadBankStatementInput {
  readonly context: AuthorizationContext | null;
  readonly dto: UploadBankStatementRequestDTO;
  readonly idempotencyKey?: string;
}

export class UploadBankStatementUseCase {
  constructor(private readonly repository: IReconciliationRepository) {}

  public async execute(
    input: UploadBankStatementInput,
  ): Promise<Result<UploadBankStatementResultDTO, AppError>> {
    const auth = ReconciliationAuthorizationPolicy.canUpload(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const parsedRows = BankStatementCsvParser.parse(input.dto.csvContent);
    if (parsedRows.isFailure) {
      return Result.fail(parsedRows.getError());
    }

    const uploadRes = await this.repository.uploadStatement(
      {
        fileName: input.dto.fileName,
        bankAccountId: input.dto.bankAccountId,
        rows: parsedRows.getValue(),
      },
      input.idempotencyKey,
    );

    if (uploadRes.isFailure) {
      return Result.fail(uploadRes.getError());
    }

    const value = uploadRes.getValue();
    return Result.ok({
      importedCount: value.importedCount,
      skippedCount: value.skippedCount,
      items: value.items.map((item) =>
        BankTransactionMapper.toResponseDTO(item),
      ),
    });
  }
}
