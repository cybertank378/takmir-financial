import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { ReportExportQueryDTO } from "@/modules/reports/domain/dto/ReportDTO";
import type {
  ExportedBinaryFile,
  IReportRepository,
} from "@/modules/reports/domain/interfaces/IReportRepository";
import { ReportAuthorizationPolicy } from "@/modules/reports/domain/policies/ReportAuthorizationPolicy";

export interface ExportReportPdfInput {
  context: AuthorizationContext | null | undefined;
  query: ReportExportQueryDTO;
}

export class ExportReportPdfUseCase extends BaseUseCase<
  ExportReportPdfInput,
  ExportedBinaryFile
> {
  constructor(private readonly reportRepository: IReportRepository) {
    super();
  }

  public async execute(
    input: ExportReportPdfInput,
  ): Promise<Result<ExportedBinaryFile, AppError>> {
    const auth = await ReportAuthorizationPolicy.canExport(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    return this.reportRepository.exportReportPdf(input.query);
  }
}
