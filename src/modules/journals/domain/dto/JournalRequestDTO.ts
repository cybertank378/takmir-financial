import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";
import type { JournalEntryStatus } from "@/modules/journals/domain/entities/JournalEntryEntity";

export type JournalTransactionType = "INCOME" | "EXPENSE" | "TRANSFER";

export interface JournalLineInputDTO {
  accountId: string;
  fundId: string;
  debit: number;
  credit: number;
  memo?: string | null;
}

export interface CreateJournalRequestDTO {
  transactionDate: string;
  description: string;
  transactionType: JournalTransactionType;
  status?: "DRAFT" | "POSTED";
  receiptDocumentId?: string | null;
  amount?: number;
  fundId?: string;
  targetFundId?: string;
  cashAccountId?: string;
  counterAccountId?: string;
  lines?: readonly JournalLineInputDTO[];
}

export interface CreateJournalRepositoryPayload {
  transactionDate: string;
  description: string;
  sourceType: JournalTransactionType;
  status?: "DRAFT" | "POSTED";
  receiptDocumentId?: string | null;
  lines: readonly JournalLineInputDTO[];
}

export interface ReverseJournalRequestDTO {
  reason: string;
}

export interface RejectJournalRequestDTO {
  reason: string;
}

export interface PaginateJournalsQueryDTO extends PaginationQueryDTO {
  status?: JournalEntryStatus;
  fundId?: string;
  startDate?: string;
  endDate?: string;
}

export interface CloseFiscalPeriodRequestDTO {
  year: number;
  month: number;
  notes?: string;
}
