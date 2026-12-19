import { Money } from "@/core/domain/Money";
import type {
  BackendBankTransactionPayload,
  BankTransactionResponseDTO,
} from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import {
  BankTransactionEntity,
  type BankTransactionStatus,
} from "@/modules/reconciliation/domain/entities/BankTransactionEntity";

const VALID_STATUSES: ReadonlySet<BankTransactionStatus> = new Set([
  "PENDING",
  "MATCHED",
  "RECONCILED",
  "IGNORED",
]);

function normalizeStatus(raw?: string): BankTransactionStatus {
  const upper = raw?.trim().toUpperCase() as BankTransactionStatus | undefined;
  if (upper && VALID_STATUSES.has(upper)) {
    return upper;
  }
  return "PENDING";
}

function normalizeAmount(raw?: number | string): Money {
  const num = typeof raw === "string" ? Number(raw) : Number(raw ?? 0);
  const safeInt =
    Number.isFinite(num) && num >= 0 ? Math.trunc(Math.abs(num)) : 0;
  const created = Money.create(safeInt);
  return created.isSuccess ? created.getValue() : Money.zero();
}

export const BankTransactionMapper = {
  toEntity(payload: BackendBankTransactionPayload): BankTransactionEntity {
    const rawConfidence =
      payload.matchConfidence ?? payload.match_confidence ?? null;
    const normalizedConfidence =
      typeof rawConfidence === "number" && Number.isFinite(rawConfidence)
        ? rawConfidence
        : null;

    return new BankTransactionEntity({
      id: payload.id ?? "",
      tenantId: payload.tenantId ?? payload.tenant_id ?? "",
      transactionDate:
        payload.transactionDate ?? payload.transaction_date ?? "",
      amount: normalizeAmount(payload.amount),
      description: payload.description ?? "",
      referenceCode: payload.referenceCode ?? payload.reference_code ?? null,
      status: normalizeStatus(payload.status),
      matchConfidence: normalizedConfidence,
      matchedJournalId:
        payload.matchedJournalId ?? payload.matched_journal_id ?? null,
      createdAt: payload.createdAt ?? payload.created_at,
      updatedAt: payload.updatedAt ?? payload.updated_at,
    });
  },

  toResponseDTO(entity: BankTransactionEntity): BankTransactionResponseDTO {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      transactionDate: entity.transactionDate,
      amount: entity.amount.amount,
      formattedAmount: entity.amount.formatRupiah(),
      description: entity.description,
      referenceCode: entity.referenceCode,
      status: entity.status,
      matchConfidence: entity.matchConfidence,
      matchedJournalId: entity.matchedJournalId,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  },
};
