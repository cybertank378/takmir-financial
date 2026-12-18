import {
  createPaginationMeta,
  type PaginatedResultDTO,
} from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import { buildPaginationQuery } from "@/libs/buildPaginationQuery";
import { CONSTANTS_API } from "@/libs/constants/api";
import {
  REQUEST_ID_HEADER,
  TENANT_ID_HEADER,
  TENANT_SLUG_HEADER,
} from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type { PaginateFundsQueryDTO } from "@/modules/funds/domain/dto/FundRequestDTO";
import type {
  BackendFundPayload,
  BackendFundSummaryPayload,
  FundSummaryDTO,
} from "@/modules/funds/domain/dto/FundResponseDTO";
import type { FundEntity } from "@/modules/funds/domain/entities/FundEntity";
import type { IFundRepository } from "@/modules/funds/domain/interfaces/IFundRepository";
import { FundMapper } from "@/modules/funds/domain/mappers/FundMapper";
import { getAuthContext } from "@/security/AuthContext";

interface GatewayEnvelope<T> {
  message?: string;
  data?: T;
  meta?: {
    pagination?: {
      page?: number;
      limit?: number;
      total?: number;
    };
  };
  error?: {
    code?: string;
    details?: unknown;
  };
}

export class FundRepository implements IFundRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private async buildHeaders(): Promise<Record<string, string>> {
    const ctx = getRequestContext();
    const session = await getAuthContext();
    const tenantSlug =
      ctx?.tenantSlug ?? session?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG;
    const tenantId = ctx?.tenantId ?? session?.tenantId;

    return {
      "Content-Type": "application/json",
      Accept: "application/json",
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

  private async requestGateway<T>(
    path: string,
  ): Promise<Result<GatewayEnvelope<T>, AppError>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: "GET",
        headers: await this.buildHeaders(),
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
            parsed?.message || response.statusText || "Permintaan dana gagal",
            {
              code: parsed?.error?.code ?? "ERR_FUNDS_GATEWAY",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      return Result.ok(parsed ?? {});
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan dana ledger", {
          code: "ERR_FUNDS_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async paginate(
    query: PaginateFundsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<FundEntity>, AppError>> {
    const qs = buildPaginationQuery(query, {
      restriction_type: query.restrictionType,
      is_active: query.isActive,
    }).toString();

    const path = qs
      ? `${CONSTANTS_API.LEDGER.FUNDS}?${qs}`
      : CONSTANTS_API.LEDGER.FUNDS;

    const res = await this.requestGateway<BackendFundPayload[]>(path);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const envelope = res.getValue();
    const entities: FundEntity[] = [];

    for (const item of envelope.data ?? []) {
      const mapped = FundMapper.toDomain(item);
      if (mapped.isFailure) {
        return Result.fail(mapped.getError());
      }
      entities.push(mapped.getValue());
    }

    const pagination = envelope.meta?.pagination;
    return Result.ok({
      items: entities,
      pagination: createPaginationMeta(
        pagination?.page ?? query.page,
        pagination?.limit ?? query.limit,
        pagination?.total ?? entities.length,
      ),
    });
  }

  public async getById(
    id: string,
  ): Promise<Result<FundEntity | null, AppError>> {
    const res = await this.requestGateway<BackendFundPayload>(
      CONSTANTS_API.LEDGER.FUND_BY_ID(id),
    );
    if (res.isFailure) {
      const err = res.getError();
      if (err.statusCode === 404) {
        return Result.ok(null);
      }
      return Result.fail(err);
    }

    const payload = res.getValue().data;
    if (!payload) {
      return Result.ok(null);
    }
    return FundMapper.toDomain(payload);
  }

  public async getSummary(): Promise<Result<FundSummaryDTO, AppError>> {
    const res = await this.requestGateway<BackendFundSummaryPayload>(
      CONSTANTS_API.LEDGER.FUND_SUMMARY,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(FundMapper.toSummaryDTO(res.getValue().data ?? {}));
  }
}
