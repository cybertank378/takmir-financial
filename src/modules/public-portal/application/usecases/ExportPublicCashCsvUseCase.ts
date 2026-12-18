import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { ValidationError } from "@/core/errors/ValidationError";
import { CsvExportAdapter } from "@/core/utils/CsvExportAdapter";
import type { IPublicPortalRepository } from "@/modules/public-portal/domain/interfaces/IPublicPortalRepository";

export interface ExportPublicCashCsvInput {
  slug: string;
}

export interface ExportPublicCashCsvOutput {
  readonly csvContent: string;
  readonly filename: string;
}

export class ExportPublicCashCsvUseCase extends BaseUseCase<
  ExportPublicCashCsvInput,
  ExportPublicCashCsvOutput
> {
  constructor(private readonly repository: IPublicPortalRepository) {
    super();
  }

  public async execute(
    input: ExportPublicCashCsvInput,
  ): Promise<Result<ExportPublicCashCsvOutput, AppError>> {
    const slug = input.slug.trim().toLowerCase();
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      return Result.fail(
        new ValidationError("Slug masjid tidak valid", [
          { field: "slug", message: "Slug masjid wajib diisi" },
        ]),
      );
    }

    const res = await this.repository.getPublicDashboard(slug);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const dashboard = res.getValue();
    const csvContent = CsvExportAdapter.generate(dashboard.funds, [
      { header: "Kode Dana", key: "fundCode" },
      { header: "Nama Dana", key: "fundName" },
      { header: "Klasifikasi ISAK 35", key: "restrictionType" },
      { header: "Saldo Kas (Rp)", key: "balance" },
    ]);

    return Result.ok({
      csvContent,
      filename: `transparansi-kas-${slug}.csv`,
    });
  }
}
