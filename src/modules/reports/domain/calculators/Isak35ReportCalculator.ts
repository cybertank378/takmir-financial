import { Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/DomainError";
import type {
  Isak35LineItemDTO,
  Isak35PositionReportDTO,
} from "@/modules/reports/domain/dto/ReportDTO";

export const Isak35ReportCalculator = {
  sumLineItems(
    items: readonly Isak35LineItemDTO[],
  ): Result<number, DomainError> {
    let total = 0;
    for (const item of items) {
      if (!Number.isSafeInteger(item.amount)) {
        return Result.fail(
          new DomainError(
            `Nominal akun "${item.accountName}" wajib berupa bilangan bulat Rupiah`,
            { code: "ERR_INVALID_REPORT_INTEGER" },
          ),
        );
      }
      total += item.amount;
    }
    return Result.ok(total);
  },

  calculateFridayClosingBalance(
    openingBalance: number,
    totalIncome: number,
    totalExpense: number,
  ): Result<number, DomainError> {
    if (
      !Number.isSafeInteger(openingBalance) ||
      !Number.isSafeInteger(totalIncome) ||
      !Number.isSafeInteger(totalExpense)
    ) {
      return Result.fail(
        new DomainError("Seluruh nominal kas Jumat wajib bilangan bulat", {
          code: "ERR_INVALID_REPORT_INTEGER",
        }),
      );
    }
    return Result.ok(openingBalance + totalIncome - totalExpense);
  },

  calculateNetAssetChange(
    totalRevenue: number,
    totalExpense: number,
  ): Result<number, DomainError> {
    if (
      !Number.isSafeInteger(totalRevenue) ||
      !Number.isSafeInteger(totalExpense)
    ) {
      return Result.fail(
        new DomainError("Nominal penghasilan/beban wajib bilangan bulat", {
          code: "ERR_INVALID_REPORT_INTEGER",
        }),
      );
    }
    return Result.ok(totalRevenue - totalExpense);
  },

  validateBalanceSheetEquation(
    report: Pick<
      Isak35PositionReportDTO,
      "totalAssets" | "totalLiabilities" | "totalNetAssets"
    >,
  ): Result<void, DomainError> {
    const rightSide = report.totalLiabilities + report.totalNetAssets;
    if (report.totalAssets !== rightSide) {
      return Result.fail(
        new DomainError(
          `Laporan Posisi Keuangan tidak seimbang: Total Aset (${report.totalAssets}) != Liabilitas + Aset Neto (${rightSide})`,
          { code: "ERR_UNBALANCED_POSITION_REPORT" },
        ),
      );
    }
    return Result.ok(undefined);
  },
};
