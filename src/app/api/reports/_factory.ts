import { ExportReportCsvUseCase } from "@/modules/reports/application/usecases/ExportReportCsvUseCase";
import { ExportReportPdfUseCase } from "@/modules/reports/application/usecases/ExportReportPdfUseCase";
import { GetFridayCashReportUseCase } from "@/modules/reports/application/usecases/GetFridayCashReportUseCase";
import { GetIsak35ActivityReportUseCase } from "@/modules/reports/application/usecases/GetIsak35ActivityReportUseCase";
import { GetIsak35PositionReportUseCase } from "@/modules/reports/application/usecases/GetIsak35PositionReportUseCase";
import { ReportController } from "@/modules/reports/infrastructure/http/ReportController";
import { ReportRepository } from "@/modules/reports/infrastructure/repo/ReportRepository";

export function createReportController(): ReportController {
  const reportRepository = new ReportRepository();

  return new ReportController({
    getFridayCashReportUseCase: new GetFridayCashReportUseCase(
      reportRepository,
    ),
    getIsak35PositionReportUseCase: new GetIsak35PositionReportUseCase(
      reportRepository,
    ),
    getIsak35ActivityReportUseCase: new GetIsak35ActivityReportUseCase(
      reportRepository,
    ),
    exportReportCsvUseCase: new ExportReportCsvUseCase(reportRepository),
    exportReportPdfUseCase: new ExportReportPdfUseCase(reportRepository),
  });
}
