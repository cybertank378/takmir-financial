import { NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { env } from "@/core/env";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { TENANT_DOMAIN_HEADER, TENANT_SLUG_HEADER } from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type { ExportPublicCashCsvUseCase } from "@/modules/public-portal/application/usecases/ExportPublicCashCsvUseCase";
import type { GetPublicDashboardUseCase } from "@/modules/public-portal/application/usecases/GetPublicDashboardUseCase";
import type { GetPublicPrayerTimesUseCase } from "@/modules/public-portal/application/usecases/GetPublicPrayerTimesUseCase";
import type { PaginatePublicDirectoryUseCase } from "@/modules/public-portal/application/usecases/PaginatePublicDirectoryUseCase";

export interface PublicPortalUseCases {
  getPublicDashboardUseCase: GetPublicDashboardUseCase;
  paginatePublicDirectoryUseCase: PaginatePublicDirectoryUseCase;
  exportPublicCashCsvUseCase: ExportPublicCashCsvUseCase;
  getPublicPrayerTimesUseCase?: GetPublicPrayerTimesUseCase;
  resolveTenantSlugByDomain?: (domain: string) => Promise<string | null>;
}

function resolvePublicSlug(req: Request): string {
  const sp = new URL(req.url).searchParams;
  const ctx = getRequestContext();
  return (
    sp.get("slug")?.trim() ||
    req.headers.get(TENANT_SLUG_HEADER)?.trim() ||
    ctx?.tenantSlug ||
    ""
  );
}

function resolvePublicDomain(req: Request): string {
  const sp = new URL(req.url).searchParams;
  const ctx = getRequestContext();
  return (
    sp.get("domain")?.trim() ||
    req.headers.get(TENANT_DOMAIN_HEADER)?.trim() ||
    ctx?.tenantDomain ||
    ""
  );
}

export class PublicPortalController extends BaseController {
  constructor(private readonly useCases: PublicPortalUseCases) {
    super();
  }

  private async resolveSlugWithDomainFallback(req: Request): Promise<string> {
    const directSlug = resolvePublicSlug(req);
    if (directSlug) {
      return directSlug;
    }

    const domain = resolvePublicDomain(req);
    if (domain && this.useCases.resolveTenantSlugByDomain) {
      const resolved = await this.useCases.resolveTenantSlugByDomain(domain);
      if (resolved) {
        return resolved;
      }
    }

    return env.NEXT_PUBLIC_DEV_TENANT_SLUG || "";
  }

  public async getDashboard(req: Request): Promise<Response> {
    const slug = await this.resolveSlugWithDomainFallback(req);
    const result = await this.useCases.getPublicDashboardUseCase.execute({
      slug,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Ringkasan transparansi publik berhasil diambil",
    });
  }

  public async paginateDirectory(req: Request): Promise<Response> {
    const parsed = parseQueryParams(req.url);
    const sp = new URL(req.url).searchParams;
    const mosqueType = sp.get("mosqueType") ?? parsed.filters.mosqueType;
    const district = sp.get("district") ?? parsed.filters.district;
    const result = await this.useCases.paginatePublicDirectoryUseCase.execute({
      query: {
        page: parsed.page,
        limit: parsed.limit,
        search: parsed.search,
        regionCode: parsed.filters.regionCode,
        ...(mosqueType ? { mosqueType } : {}),
        ...(district ? { district } : {}),
      },
    });

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const paginated = result.getValue();
    return HttpResultHandler.paginated(paginated.items, paginated.pagination, {
      message: "Direktori masjid publik berhasil diambil",
    });
  }

  public async exportCashCsv(req: Request): Promise<Response> {
    const slug = await this.resolveSlugWithDomainFallback(req);
    const result = await this.useCases.exportPublicCashCsvUseCase.execute({
      slug,
    });
    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const { csvContent, filename } = result.getValue();
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "public, max-age=60",
      },
    });
  }

  public async getPrayerTimes(req: Request): Promise<Response> {
    const sp = new URL(req.url).searchParams;
    const resolvedSlug = await this.resolveSlugWithDomainFallback(req);
    const slug = sp.get("slug")?.trim() || resolvedSlug || undefined;
    const date = sp.get("date")?.trim() || undefined;

    if (!this.useCases.getPublicPrayerTimesUseCase) {
      const { NextPrayerCalculator } = await import(
        "@/modules/public-portal/domain/services/NextPrayerCalculator"
      );
      const { Result } = await import("@/core/base/Result");
      return HttpResultHandler.fromResult(
        Result.ok(NextPrayerCalculator.buildFallbackSchedule(date)),
        { message: "Jadwal sholat Kemenag RI berhasil diambil" },
      );
    }

    const result = await this.useCases.getPublicPrayerTimesUseCase.execute({
      slug,
      date,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Jadwal sholat Kemenag RI berhasil diambil",
    });
  }
}
