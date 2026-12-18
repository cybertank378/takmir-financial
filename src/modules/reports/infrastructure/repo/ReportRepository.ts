import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import { CONSTANTS_API } from "@/libs/constants/api";
import {
  REQUEST_ID_HEADER,
  TENANT_ID_HEADER,
  TENANT_SLUG_HEADER,
} from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type {
  FridayCashReportDTO,
  Isak35ActivityReportDTO,
  Isak35PositionReportDTO,
  ReportExportQueryDTO,
  ReportPeriodQueryDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import type {
  ExportedBinaryFile,
  IReportRepository,
} from "@/modules/reports/domain/interfaces/IReportRepository";
import { getAuthContext } from "@/security/AuthContext";

interface GatewayEnvelope<T> {
  message?: string;
  data?: T;
  error?: {
    code?: string;
    details?: unknown;
  };
}

function buildReportSearchParams(query: ReportPeriodQueryDTO): URLSearchParams {
  const sp = new URLSearchParams();
  sp.set("start_date", query.startDate);
  sp.set("end_date", query.endDate);
  if (query.fundId) {
    sp.set("fund_id", query.fundId);
  }
  return sp;
}

export class ReportRepository implements IReportRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private async buildHeaders(
    accept = "application/json",
  ): Promise<Record<string, string>> {
    const ctx = getRequestContext();
    const session = await getAuthContext();
    const tenantSlug =
      ctx?.tenantSlug ?? session?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG;
    const tenantId = ctx?.tenantId ?? session?.tenantId;

    return {
      Accept: accept,
      ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
      ...(tenantSlug ? { [TENANT_SLUG_HEADER]: tenantSlug } : {}),
      ...(tenantId ? { [TENANT_ID_HEADER]: tenantId } : {}),
      ...(session?.accessToken
        ? {
            Authorization: `Bearer ${session.accessToken}`,
            Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${session.accessToken}`,
          }
        : {}),
    };
  }

  private async getJson<T>(path: string): Promise<Result<T, AppError>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: "GET",
        headers: await this.buildHeaders("application/json"),
      });

      const rawText = await response.text();
      let parsed: GatewayEnvelope<T> | null = null;
      if (rawText) {
        try {
          parsed = JSON.parse(rawText) as GatewayEnvelope<T>;
        } catch {
          parsed = null;
        }
      }

      if (!response.ok) {
        return Result.fail(
          new ApiError(
            parsed?.message || response.statusText || "Gagal mengambil laporan",
            {
              code: parsed?.error?.code ?? "ERR_REPORTS_GATEWAY",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      if (!parsed?.data) {
        return Result.fail(
          new ApiError("Respon laporan dari server tidak valid", {
            code: "ERR_INVALID_REPORT_PAYLOAD",
            statusCode: 502,
          }),
        );
      }

      return Result.ok(parsed.data);
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan pelaporan", {
          code: "ERR_REPORTS_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async getFridayCashReport(
    query: ReportPeriodQueryDTO,
  ): Promise<Result<FridayCashReportDTO, AppError>> {
    const qs = buildReportSearchParams(query).toString();
    return this.getJson<FridayCashReportDTO>(
      `${CONSTANTS_API.REPORTS.FRIDAY_SUMMARY}?${qs}`,
    );
  }

  public async getIsak35PositionReport(
    query: ReportPeriodQueryDTO,
  ): Promise<Result<Isak35PositionReportDTO, AppError>> {
    const qs = buildReportSearchParams(query).toString();
    return this.getJson<Isak35PositionReportDTO>(
      `${CONSTANTS_API.REPORTS.ISAK35_POSITION}?${qs}`,
    );
  }

  public async getIsak35ActivityReport(
    query: ReportPeriodQueryDTO,
  ): Promise<Result<Isak35ActivityReportDTO, AppError>> {
    const qs = buildReportSearchParams(query).toString();
    return this.getJson<Isak35ActivityReportDTO>(
      `${CONSTANTS_API.REPORTS.ISAK35_ACTIVITY}?${qs}`,
    );
  }

  public async exportReportPdf(
    query: ReportExportQueryDTO,
  ): Promise<Result<ExportedBinaryFile, AppError>> {
    const sp = buildReportSearchParams(query);
    sp.set("type", query.type);
    sp.set("format", "pdf");

    try {
      const response = await fetch(
        `${this.baseUrl}${CONSTANTS_API.REPORTS.EXPORT}?${sp.toString()}`,
        {
          method: "GET",
          headers: await this.buildHeaders("application/pdf"),
        },
      );

      if (!response.ok) {
        return Result.fail(
          new ApiError("Gagal menghasilkan file PDF laporan", {
            code: "ERR_REPORT_PDF_EXPORT_FAILED",
            statusCode: response.status,
          }),
        );
      }

      const bytes = new Uint8Array(await response.arrayBuffer());
      return Result.ok({
        bytes,
        contentType: response.headers.get("Content-Type") || "application/pdf",
        filename: `laporan-${query.type}-${query.startDate}-sd-${query.endDate}.pdf`,
      });
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan ekspor PDF", {
          code: "ERR_REPORTS_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }
}
