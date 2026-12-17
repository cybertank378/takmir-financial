import { Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/DomainError";
import type { JournalLineEntity } from "@/modules/journals/domain/entities/JournalLineEntity";

export const JournalBalanceValidator = {
  validate(lines: readonly JournalLineEntity[]): Result<void, DomainError> {
    if (lines.length < 2) {
      return Result.fail(
        new DomainError(
          "Jurnal double-entry wajib memiliki minimal 2 baris akun",
          { code: "ERR_MIN_JOURNAL_LINES" },
        ),
      );
    }

    let totalDebit = 0;
    let totalCredit = 0;

    for (const line of lines) {
      const hasDebit = line.debit.amount > 0;
      const hasCredit = line.credit.amount > 0;

      if (hasDebit && hasCredit) {
        return Result.fail(
          new DomainError(
            "Setiap baris jurnal hanya boleh mengisi debit ATAU kredit, tidak keduanya",
            { code: "ERR_INVALID_JOURNAL_LINE" },
          ),
        );
      }

      if (!hasDebit && !hasCredit) {
        return Result.fail(
          new DomainError(
            "Setiap baris jurnal wajib memiliki nominal debit atau kredit lebih dari Rp 0",
            { code: "ERR_ZERO_JOURNAL_LINE" },
          ),
        );
      }

      totalDebit += line.debit.amount;
      totalCredit += line.credit.amount;
    }

    if (totalDebit !== totalCredit) {
      return Result.fail(
        new DomainError(
          `Jurnal tidak seimbang: total debit (${totalDebit}) tidak sama dengan total kredit (${totalCredit})`,
          { code: "ERR_UNBALANCED_JOURNAL" },
        ),
      );
    }

    return Result.ok(undefined);
  },
};
