import type { BankTransactionStatus } from "@/modules/reconciliation/domain/entities/BankTransactionEntity";

export interface ParsedBankStatementRowDTO {
  readonly transactionDate: string;
  readonly amount: number;
  readonly description: string;
  readonly referenceCode: string | null;
}

export interface UploadBankStatementRequestDTO {
  readonly fileName: string;
  readonly csvContent: string;
  readonly bankAccountId?: string;
}

export interface UploadBankStatementRepositoryPayload {
  readonly fileName: string;
  readonly bankAccountId?: string;
  readonly rows: readonly ParsedBankStatementRowDTO[];
}

export interface ListBankTransactionsQueryDTO {
  readonly page?: number;
  readonly limit?: number;
  readonly status?: BankTransactionStatus;
  readonly search?: string;
}

export interface MatchBankTransactionRequestDTO {
  readonly journalId: string;
  readonly markAsReconciled?: boolean;
}
