import type {
  JournalEntryStatus,
  JournalSourceType,
} from "@/modules/journals/domain/entities/JournalEntryEntity";

export interface JournalLineResponseDTO {
  id: string;
  accountId: string;
  fundId: string;
  debit: number;
  credit: number;
  memo?: string | null;
}

export interface JournalEntryResponseDTO {
  id: string;
  entryNumber: string;
  transactionDate: string;
  description: string;
  sourceType: JournalSourceType;
  status: JournalEntryStatus;
  receiptDocumentId?: string | null;
  reversedEntryId?: string | null;
  rejectionReason?: string | null;
  totalAmount: number;
  formattedTotalAmount: string;
  lines: JournalLineResponseDTO[];
}

export interface CloseFiscalPeriodResponseDTO {
  year: number;
  month: number;
  closedAt: string;
  status: string;
}

export interface FiscalPeriodDTO {
  id: string;
  year: number;
  month: number;
  status: "OPEN" | "CLOSED";
  closedAt: string | null;
  closedBy: string | null;
  notes: string | null;
}

export interface BackendJournalLinePayload {
  id?: string;
  account_id?: string;
  accountId?: string;
  fund_id?: string;
  fundId?: string;
  debit?: number;
  credit?: number;
  memo?: string | null;
}

export interface BackendJournalPayload {
  id: string;
  entry_number?: string;
  entryNumber?: string;
  transaction_date?: string;
  transactionDate?: string;
  description: string;
  source_type?: JournalSourceType;
  sourceType?: JournalSourceType;
  status?: JournalEntryStatus;
  receipt_document_id?: string | null;
  receiptDocumentId?: string | null;
  reversed_entry_id?: string | null;
  reversedEntryId?: string | null;
  rejection_reason?: string | null;
  rejectionReason?: string | null;
  lines?: BackendJournalLinePayload[];
}
