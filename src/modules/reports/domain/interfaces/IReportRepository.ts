import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  FridayCashReportDTO,
  Isak35ActivityReportDTO,
  Isak35PositionReportDTO,
  ReportExportQueryDTO,
  ReportPeriodQueryDTO,
} from "@/modules/reports/domain/dto/ReportDTO";

export interface ExportedBinaryFile {
  readonly bytes: Uint8Array;
  readonly contentType: string;
  readonly filename: string;
}

export interface IReportRepository {
  getFridayCashReport(
    query: ReportPeriodQueryDTO,
  ): Promise<Result<FridayCashReportDTO, AppError>>;
  getIsak35PositionReport(
    query: ReportPeriodQueryDTO,
  ): Promise<Result<Isak35PositionReportDTO, AppError>>;
  getIsak35ActivityReport(
    query: ReportPeriodQueryDTO,
  ): Promise<Result<Isak35ActivityReportDTO, AppError>>;
  exportReportPdf(
    query: ReportExportQueryDTO,
  ): Promise<Result<ExportedBinaryFile, AppError>>;
}
