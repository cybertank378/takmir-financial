import {
  createPaginationMeta,
  type PaginatedResultDTO,
} from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import { CONSTANTS_API } from "@/libs/constants/api";
import { REQUEST_ID_HEADER, TENANT_SLUG_HEADER } from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type {
  PaginatePublicDirectoryQueryDTO,
  PublicDashboardDTO,
  PublicMosqueDirectoryDTO,
  PublicPrayerScheduleResponseDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import type { IPublicPortalRepository } from "@/modules/public-portal/domain/interfaces/IPublicPortalRepository";
import {
  type BackendHijriDatePayload,
  type BackendPrayerTimesPayload,
  type BackendPublicTvPayload,
  mapHijriDate,
  mapPrayerTimes,
  PublicPortalMapper,
} from "@/modules/public-portal/domain/mappers/PublicPortalMapper";
import { NextPrayerCalculator } from "@/modules/public-portal/domain/services/NextPrayerCalculator";

interface GatewayEnvelope<T> {
  message?: string;
  data?: T;
  error?: {
    code?: string;
    details?: unknown;
  };
}

export class PublicPortalRepository implements IPublicPortalRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  public async getPublicDashboard(
    slug: string,
  ): Promise<Result<PublicDashboardDTO, AppError>> {
    const ctx = getRequestContext();
    const path = CONSTANTS_API.PUBLIC.TV_SUMMARY(encodeURIComponent(slug));

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          [TENANT_SLUG_HEADER]: slug,
          ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
        },
      });

      const rawText = await response.text();
      let parsed: GatewayEnvelope<BackendPublicTvPayload> | null = null;
      if (rawText) {
        try {
          parsed = JSON.parse(
            rawText,
          ) as GatewayEnvelope<BackendPublicTvPayload>;
        } catch {
          parsed = null;
        }
      }

      if (!response.ok) {
        return Result.fail(
          new ApiError(
            parsed?.message ||
              response.statusText ||
              "Ringkasan transparansi publik tidak ditemukan",
            {
              code: parsed?.error?.code ?? "ERR_PUBLIC_DASHBOARD_NOT_FOUND",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      if (!parsed?.data) {
        return Result.fail(
          new ApiError("Data transparansi publik kosong", {
            code: "ERR_EMPTY_PUBLIC_DASHBOARD",
            statusCode: 502,
          }),
        );
      }

      const payload: BackendPublicTvPayload = { ...parsed.data };

      // Perkaya nama & alamat masjid dari endpoint /identity bila tv-summary belum menyertakannya
      if (!payload.mosque_name && !payload.mosqueName) {
        try {
          const idRes = await fetch(
            `${this.baseUrl}${CONSTANTS_API.PUBLIC.TENANT_IDENTITY(encodeURIComponent(slug))}`,
            {
              method: "GET",
              headers: {
                Accept: "application/json",
                [TENANT_SLUG_HEADER]: slug,
                ...(ctx?.requestId
                  ? { [REQUEST_ID_HEADER]: ctx.requestId }
                  : {}),
              },
            },
          );
          if (idRes.ok) {
            const idJson = (await idRes.json()) as GatewayEnvelope<{
              mosque_name?: string;
              mosqueName?: string;
              name?: string;
              address?: string | null;
              region?: string | null;
            }>;
            const identity = idJson?.data;
            if (identity) {
              payload.mosque_name =
                identity.mosque_name ??
                identity.mosqueName ??
                identity.name ??
                payload.mosque_name;
              const addressParts = [identity.address, identity.region].filter(
                (v): v is string => Boolean(v?.trim()),
              );
              if (addressParts.length > 0 && !payload.mosque_address) {
                payload.mosque_address = addressParts.join(", ");
              }
            }
          }
        } catch {
          // Abaikan kegagalan enrichment opsional
        }
      }

      return Result.ok(PublicPortalMapper.toDashboardDTO(slug, payload));
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan transparansi publik", {
          code: "ERR_PUBLIC_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async paginateDirectory(
    query: PaginatePublicDirectoryQueryDTO,
  ): Promise<Result<PaginatedResultDTO<PublicMosqueDirectoryDTO>, AppError>> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 12));

    try {
      const ctx = getRequestContext();
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (query.search) qs.set("search", query.search);
      if (query.regionCode) qs.set("region_code", query.regionCode);
      if (query.mosqueType) qs.set("mosque_type", query.mosqueType);
      if (query.district) qs.set("district", query.district);

      const response = await fetch(
        `${this.baseUrl}${CONSTANTS_API.PUBLIC.DIRECTORY}?${qs.toString()}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
          },
          cache: "no-store",
        },
      );

      const rawText = await response.text();
      let envelope: GatewayEnvelope<{
        items?: Array<Parameters<typeof PublicPortalMapper.toDirectoryDTO>[0]>;
        total?: number;
        page?: number;
        limit?: number;
      }> | null = null;
      if (rawText) {
        try {
          envelope = JSON.parse(rawText) as GatewayEnvelope<{
            items?: Array<
              Parameters<typeof PublicPortalMapper.toDirectoryDTO>[0]
            >;
            total?: number;
            page?: number;
            limit?: number;
          }>;
        } catch {
          envelope = null;
        }
      }

      if (!response.ok) {
        return Result.fail(
          new ApiError(
            envelope?.message ||
              response.statusText ||
              "Gagal memuat direktori masjid publik",
            {
              code: envelope?.error?.code ?? "ERR_PUBLIC_DIRECTORY_FAILED",
              statusCode: response.status,
              details: envelope?.error?.details,
            },
          ),
        );
      }

      const payload = envelope?.data;
      const items = Array.isArray(payload?.items) ? payload.items : [];
      return Result.ok({
        items: items.map((item) => PublicPortalMapper.toDirectoryDTO(item)),
        pagination: createPaginationMeta(
          payload?.page ?? page,
          payload?.limit ?? limit,
          payload?.total ?? items.length,
        ),
      });
    } catch (error) {
      return Result.fail(
        new ApiError("Gagal memuat direktori masjid publik", {
          code: "ERR_PUBLIC_DIRECTORY_FAILED",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async getPrayerTimes(params?: {
    slug?: string;
    date?: string;
  }): Promise<Result<PublicPrayerScheduleResponseDTO, AppError>> {
    const ctx = getRequestContext();
    const qs = new URLSearchParams();
    if (params?.slug?.trim()) qs.set("slug", params.slug.trim());
    if (params?.date?.trim()) qs.set("date", params.date.trim());

    const queryStr = qs.toString();
    const path = queryStr
      ? `${CONSTANTS_API.PUBLIC.PRAYER_TIMES}?${queryStr}`
      : CONSTANTS_API.PUBLIC.PRAYER_TIMES;

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...(params?.slug?.trim()
            ? { [TENANT_SLUG_HEADER]: params.slug.trim() }
            : {}),
          ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
        },
        cache: "no-store",
      });

      if (!response.ok) {
        return Result.ok(
          NextPrayerCalculator.buildFallbackSchedule(params?.date),
        );
      }

      const json = (await response.json()) as GatewayEnvelope<{
        hijri_date?: BackendHijriDatePayload | null;
        hijriDate?: BackendHijriDatePayload | null;
        prayer_times?: BackendPrayerTimesPayload | null;
        prayerTimes?: BackendPrayerTimesPayload | null;
        gregorian_date?: string;
        gregorianDate?: string;
        day_name_id?: string;
        dayNameId?: string;
      }>;

      const data = json?.data;
      const fallback = NextPrayerCalculator.buildFallbackSchedule(params?.date);
      const hijriDate =
        mapHijriDate(data?.hijri_date ?? data?.hijriDate) ?? fallback.hijriDate;
      const prayerTimes =
        mapPrayerTimes(data?.prayer_times ?? data?.prayerTimes) ??
        fallback.prayerTimes;

      return Result.ok({
        hijriDate,
        prayerTimes,
        gregorianDate:
          data?.gregorian_date ?? data?.gregorianDate ?? fallback.gregorianDate,
        dayNameId: data?.day_name_id ?? data?.dayNameId ?? fallback.dayNameId,
      });
    } catch {
      return Result.ok(
        NextPrayerCalculator.buildFallbackSchedule(params?.date),
      );
    }
  }
}
