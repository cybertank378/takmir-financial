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
import { prisma } from "@/libs/prisma";
import { getRequestContext } from "@/libs/requestContext";
import type {
  PaginatePublicDirectoryQueryDTO,
  PublicDashboardDTO,
  PublicMosqueDirectoryDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import type { IPublicPortalRepository } from "@/modules/public-portal/domain/interfaces/IPublicPortalRepository";
import {
  type BackendPublicTvPayload,
  PublicPortalMapper,
} from "@/modules/public-portal/domain/mappers/PublicPortalMapper";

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

      return Result.ok(PublicPortalMapper.toDashboardDTO(slug, parsed.data));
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
    const skip = (page - 1) * limit;

    const where = {
      isPublic: true,
      deletedAt: null,
      ...(query.regionCode ? { regionCode: query.regionCode } : {}),
      ...(query.search
        ? {
            OR: [
              {
                name: {
                  contains: query.search,
                  mode: "insensitive" as const,
                },
              },
              {
                slug: {
                  contains: query.search,
                  mode: "insensitive" as const,
                },
              },
              {
                address: {
                  contains: query.search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    try {
      const [rows, total] = await Promise.all([
        prisma.mosqueDirectory.findMany({
          where,
          orderBy: { name: "asc" },
          skip,
          take: limit,
          select: {
            slug: true,
            name: true,
            address: true,
            regionCode: true,
          },
        }),
        prisma.mosqueDirectory.count({ where }),
      ]);

      return Result.ok({
        items: rows.map(PublicPortalMapper.toDirectoryDTO),
        pagination: createPaginationMeta(page, limit, total),
      });
    } catch (error) {
      return Result.fail(
        new ApiError("Gagal memuat direktori masjid publik", {
          code: "ERR_PUBLIC_DIRECTORY_FAILED",
          statusCode: 500,
          cause: error,
        }),
      );
    }
  }
}
