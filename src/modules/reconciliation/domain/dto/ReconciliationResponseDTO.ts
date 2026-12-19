import type { BankTransactionStatus } from "@/modules/reconciliation/domain/entities/BankTransactionEntity";

export interface BankTransactionResponseDTO {
  readonly id: string;
  readonly tenantId: string;
  readonly transactionDate: string;
  readonly amount: number;
  readonly formattedAmount: string;
  readonly description: string;
  readonly referenceCode: string | null;
  readonly status: BankTransactionStatus;
  readonly matchConfidence: number | null;
  readonly matchedJournalId: string | null;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

export interface BackendBankTransactionPayload {
  readonly id?: string;
  readonly tenantId?: string;
  readonly tenant_id?: string;
  readonly transactionDate?: string;
  readonly transaction_date?: string;
  readonly amount?: number | string;
  readonly description?: string;
  readonly referenceCode?: string | null;
  readonly reference_code?: string | null;
  readonly status?: string;
  readonly matchConfidence?: number | null;
  readonly match_confidence?: number | null;
  readonly matchedJournalId?: string | null;
  readonly matched_journal_id?: string | null;
  readonly createdAt?: string;
  readonly created_at?: string;
  readonly updatedAt?: string;
  readonly updated_at?: string;
}

export interface UploadBankStatementResultDTO {
  readonly importedCount: number;
  readonly skippedCount: number;
  readonly items: readonly BankTransactionResponseDTO[];
}

export interface AutoMatchResultDTO {
  readonly matchedCount: number;
  readonly reconciledCount: number;
  readonly pendingCount: number;
}
