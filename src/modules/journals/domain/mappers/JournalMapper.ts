import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  BackendJournalPayload,
  JournalEntryResponseDTO,
} from "@/modules/journals/domain/dto/JournalResponseDTO";
import { JournalEntryEntity } from "@/modules/journals/domain/entities/JournalEntryEntity";
import { JournalLineEntity } from "@/modules/journals/domain/entities/JournalLineEntity";
import { Money } from "@/modules/journals/domain/value-objects/Money";

export const JournalMapper = {
  toDomain(
    payload: BackendJournalPayload,
  ): Result<JournalEntryEntity, AppError> {
    const lines: JournalLineEntity[] = [];

    for (const [index, rawLine] of (payload.lines ?? []).entries()) {
      const debitRes = Money.create(rawLine.debit ?? 0);
      if (debitRes.isFailure) {
        return Result.fail(debitRes.getError());
      }

      const creditRes = Money.create(rawLine.credit ?? 0);
      if (creditRes.isFailure) {
        return Result.fail(creditRes.getError());
      }

      lines.push(
        JournalLineEntity.create({
          id: rawLine.id ?? `${payload.id}-line-${index}`,
          accountId: rawLine.accountId ?? rawLine.account_id ?? "",
          fundId: rawLine.fundId ?? rawLine.fund_id ?? "",
          debit: debitRes.getValue(),
          credit: creditRes.getValue(),
          memo: rawLine.memo ?? null,
        }),
      );
    }

    const txDateRaw =
      payload.transactionDate ??
      payload.transaction_date ??
      new Date().toISOString();

    return Result.ok(
      JournalEntryEntity.create({
        id: payload.id,
        entryNumber: payload.entryNumber ?? payload.entry_number ?? "",
        transactionDate: new Date(txDateRaw),
        description: payload.description,
        sourceType: payload.sourceType ?? payload.source_type ?? "INCOME",
        status: payload.status ?? "DRAFT",
        receiptDocumentId:
          payload.receiptDocumentId ?? payload.receipt_document_id ?? null,
        reversedEntryId:
          payload.reversedEntryId ?? payload.reversed_entry_id ?? null,
        rejectionReason:
          payload.rejectionReason ?? payload.rejection_reason ?? null,
        lines,
      }),
    );
  },

  toResponseDTO(entity: JournalEntryEntity): JournalEntryResponseDTO {
    const total = entity.totalDebit();
    return {
      id: entity.id,
      entryNumber: entity.entryNumber,
      transactionDate: entity.transactionDate.toISOString(),
      description: entity.description,
      sourceType: entity.sourceType,
      status: entity.status,
      receiptDocumentId: entity.receiptDocumentId ?? null,
      reversedEntryId: entity.reversedEntryId ?? null,
      rejectionReason: entity.rejectionReason ?? null,
      totalAmount: total.amount,
      formattedTotalAmount: total.formatRupiah(),
      lines: entity.lines.map((line) => ({
        id: line.id,
        accountId: line.accountId,
        fundId: line.fundId,
        debit: line.debit.amount,
        credit: line.credit.amount,
        memo: line.memo ?? null,
      })),
    };
  },
};
