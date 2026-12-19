import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  ListBankTransactionsQueryDTO,
  MatchBankTransactionRequestDTO,
  UploadBankStatementRepositoryPayload,
} from "@/modules/reconciliation/domain/dto/ReconciliationRequestDTO";
import type { AutoMatchResultDTO } from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import type { BankTransactionEntity } from "@/modules/reconciliation/domain/entities/BankTransactionEntity";

export interface UploadStatementRepositoryResult {
  readonly importedCount: number;
  readonly skippedCount: number;
  readonly items: readonly BankTransactionEntity[];
}

export interface IReconciliationRepository {
  listTransactions(
    query: ListBankTransactionsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<BankTransactionEntity>, AppError>>;

  uploadStatement(
    payload: UploadBankStatementRepositoryPayload,
    idempotencyKey?: string,
  ): Promise<Result<UploadStatementRepositoryResult, AppError>>;

  matchTransaction(
    transactionId: string,
    payload: MatchBankTransactionRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<BankTransactionEntity, AppError>>;

  autoMatch(
    idempotencyKey?: string,
  ): Promise<Result<AutoMatchResultDTO, AppError>>;
}
