import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import { CsvExportAdapter } from "@/core/utils/CsvExportAdapter";
import type { ReportExportQueryDTO } from "@/modules/reports/domain/dto/ReportDTO";
import type { IReportRepository } from "@/modules/reports/domain/interfaces/IReportRepository";
import { ReportAuthorizationPolicy } from "@/modules/reports/domain/policies/ReportAuthorizationPolicy";

export interface ExportReportCsvInput {
  context: AuthorizationContext | null | undefined;
  query: ReportExportQueryDTO;
}

export interface ExportReportCsvOutput {
  readonly csvContent: string;
  readonly filename: string;
}

export class ExportReportCsvUseCase extends BaseUseCase<
  ExportReportCsvInput,
  ExportReportCsvOutput
> {
  constructor(private readonly reportRepository: IReportRepository) {
    super();
  }

  public async execute(
    input: ExportReportCsvInput,
  ): Promise<Result<ExportReportCsvOutput, AppError>> {
    const auth = await ReportAuthorizationPolicy.canExport(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const { type, startDate, endDate } = input.query;

    if (type === "friday") {
      const res = await this.reportRepository.getFridayCashReport(input.query);
      if (res.isFailure) return Result.fail(res.getError());

      const report = res.getValue();
      const csvContent = CsvExportAdapter.generate(report.funds, [
        { header: "Kode Dana", key: "fundCode" },
        { header: "Nama Dana", key: "fundName" },
        { header: "Klasifikasi ISAK 35", key: "restrictionType" },
        { header: "Saldo Awal (Rp)", key: "openingBalance" },
        { header: "Pemasukan (Rp)", key: "totalIncome" },
        { header: "Pengeluaran (Rp)", key: "totalExpense" },
        { header: "Saldo Akhir (Rp)", key: "closingBalance" },
      ]);

      return Result.ok({
        csvContent,
        filename: `laporan-jumat-${startDate}-sd-${endDate}.csv`,
      });
    }

    if (type === "position") {
      const res = await this.reportRepository.getIsak35PositionReport(
        input.query,
      );
      if (res.isFailure) return Result.fail(res.getError());

      const report = res.getValue();
      const rows = [
        ...report.assets.map((item) => ({
          section: "ASET",
          ...item,
        })),
        ...report.liabilities.map((item) => ({
          section: "LIABILITAS",
          ...item,
        })),
        ...report.netAssetsUnrestricted.map((item) => ({
          section: "ASET NETO TANPA PEMBATASAN",
          ...item,
        })),
        ...report.netAssetsRestricted.map((item) => ({
          section: "ASET NETO DENGAN PEMBATASAN",
          ...item,
        })),
      ];

      const csvContent = CsvExportAdapter.generate(rows, [
        { header: "Kelompok", key: "section" },
        { header: "Kode Akun", key: "accountCode" },
        { header: "Nama Akun", key: "accountName" },
        { header: "Nominal (Rp)", key: "amount" },
      ]);

      return Result.ok({
        csvContent,
        filename: `neraca-isak35-${report.asOfDate}.csv`,
      });
    }

    const res = await this.reportRepository.getIsak35ActivityReport(
      input.query,
    );
    if (res.isFailure) return Result.fail(res.getError());

    const report = res.getValue();
    const rows = [
      ...report.unrestricted.revenues.map((item) => ({
        group: "TANPA PEMBATASAN",
        category: "PENGHASILAN",
        ...item,
      })),
      ...report.unrestricted.expenses.map((item) => ({
        group: "TANPA PEMBATASAN",
        category: "BEBAN",
        ...item,
      })),
      ...report.restricted.revenues.map((item) => ({
        group: "DENGAN PEMBATASAN",
        category: "PENGHASILAN",
        ...item,
      })),
      ...report.restricted.expenses.map((item) => ({
        group: "DENGAN PEMBATASAN",
        category: "BEBAN",
        ...item,
      })),
    ];

    const csvContent = CsvExportAdapter.generate(rows, [
      { header: "Klasifikasi Dana", key: "group" },
      { header: "Kategori", key: "category" },
      { header: "Kode Akun", key: "accountCode" },
      { header: "Nama Akun", key: "accountName" },
      { header: "Nominal (Rp)", key: "amount" },
    ]);

    return Result.ok({
      csvContent,
      filename: `aktivitas-isak35-${startDate}-sd-${endDate}.csv`,
    });
  }
}
