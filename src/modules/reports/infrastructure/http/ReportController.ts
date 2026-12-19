import { NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { handleZodError } from "@/core/errors/handleZodError";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import type { ExportReportCsvUseCase } from "@/modules/reports/application/usecases/ExportReportCsvUseCase";
import type { ExportReportPdfUseCase } from "@/modules/reports/application/usecases/ExportReportPdfUseCase";
import type { GetFridayCashReportUseCase } from "@/modules/reports/application/usecases/GetFridayCashReportUseCase";
import type { GetIsak35ActivityReportUseCase } from "@/modules/reports/application/usecases/GetIsak35ActivityReportUseCase";
import type { GetIsak35PositionReportUseCase } from "@/modules/reports/application/usecases/GetIsak35PositionReportUseCase";
import {
  reportExportQuerySchema,
  reportPeriodQuerySchema,
} from "@/modules/reports/infrastructure/validators/report.validator";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export interface ReportUseCases {
  getFridayCashReportUseCase: GetFridayCashReportUseCase;
  getIsak35PositionReportUseCase: GetIsak35PositionReportUseCase;
  getIsak35ActivityReportUseCase: GetIsak35ActivityReportUseCase;
  exportReportCsvUseCase: ExportReportCsvUseCase;
  exportReportPdfUseCase: ExportReportPdfUseCase;
}

function getDefaultPeriod(): { startDate: string; endDate: string } {
  const now = new Date();
  const endDate = now.toISOString().slice(0, 10);
  const start = new Date(now);
  start.setDate(start.getDate() - 7);
  const startDate = start.toISOString().slice(0, 10);
  return { startDate, endDate };
}

function extractPeriodParams(url: string) {
  const sp = new URL(url).searchParams;
  const fallback = getDefaultPeriod();
  return {
    startDate:
      sp.get("startDate") || sp.get("start_date") || fallback.startDate,
    endDate: sp.get("endDate") || sp.get("end_date") || fallback.endDate,
    fundId: sp.get("fundId") || sp.get("fund_id") || undefined,
    type: sp.get("type") || undefined,
    format: sp.get("format") || undefined,
  };
}

export class ReportController extends BaseController {
  constructor(private readonly useCases: ReportUseCases) {
    super();
  }

  public async getFridayCashReport(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    const parsed = reportPeriodQuerySchema.safeParse(
      extractPeriodParams(req.url),
    );
    if (!parsed.success) {
      return HttpResultHandler.fromError(handleZodError(parsed.error));
    }

    const result = await this.useCases.getFridayCashReportUseCase.execute({
      context,
      query: parsed.data,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Laporan kas Jumat berhasil diambil",
    });
  }

  public async getIsak35PositionReport(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const parsed = reportPeriodQuerySchema.safeParse(
      extractPeriodParams(req.url),
    );
    if (!parsed.success) {
      return HttpResultHandler.fromError(handleZodError(parsed.error));
    }

    const result = await this.useCases.getIsak35PositionReportUseCase.execute({
      context,
      query: parsed.data,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Laporan Posisi Keuangan ISAK 35 berhasil diambil",
    });
  }

  public async getIsak35ActivityReport(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const parsed = reportPeriodQuerySchema.safeParse(
      extractPeriodParams(req.url),
    );
    if (!parsed.success) {
      return HttpResultHandler.fromError(handleZodError(parsed.error));
    }

    const result = await this.useCases.getIsak35ActivityReportUseCase.execute({
      context,
      query: parsed.data,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Laporan Aktivitas ISAK 35 berhasil diambil",
    });
  }

  public async exportReport(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const parsed = reportExportQuerySchema.safeParse(
      extractPeriodParams(req.url),
    );
    if (!parsed.success) {
      return HttpResultHandler.fromError(handleZodError(parsed.error));
    }

    const query = parsed.data;

    if (query.format === "pdf") {
      const pdfResult = await this.useCases.exportReportPdfUseCase.execute({
        context,
        query,
      });
      if (pdfResult.isFailure) {
        return HttpResultHandler.fromError(pdfResult.getError());
      }

      const file = pdfResult.getValue();
      const safeName = file.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
      return new NextResponse(Buffer.from(file.bytes), {
        status: 200,
        headers: {
          "Content-Type": file.contentType,
          "Content-Disposition": `attachment; filename="${safeName}"`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const csvResult = await this.useCases.exportReportCsvUseCase.execute({
      context,
      query,
    });
    if (csvResult.isFailure) {
      return HttpResultHandler.fromError(csvResult.getError());
    }

    const { csvContent, filename } = csvResult.getValue();
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
}
