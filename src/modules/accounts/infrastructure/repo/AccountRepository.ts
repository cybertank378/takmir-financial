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
import type {
  CreateAccountRequestDTO,
  PaginateAccountsQueryDTO,
} from "@/modules/accounts/domain/dto/AccountRequestDTO";
import type { BackendAccountPayload } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import type { AccountEntity } from "@/modules/accounts/domain/entities/AccountEntity";
import type { IAccountRepository } from "@/modules/accounts/domain/interfaces/IAccountRepository";
import { AccountMapper } from "@/modules/accounts/domain/mappers/AccountMapper";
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

export class AccountRepository implements IAccountRepository {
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
    init: RequestInit,
  ): Promise<Result<GatewayEnvelope<T>, AppError>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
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
            parsed?.message || response.statusText || "Permintaan akun gagal",
            {
              code: parsed?.error?.code ?? "ERR_ACCOUNTS_GATEWAY",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      return Result.ok(parsed ?? {});
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan akun ledger", {
          code: "ERR_ACCOUNTS_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async paginate(
    query: PaginateAccountsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<AccountEntity>, AppError>> {
    const qs = buildPaginationQuery(query, {
      fund_id: query.fundId,
      account_type: query.accountType,
      is_active: query.isActive,
    }).toString();

    const path = qs
      ? `${CONSTANTS_API.LEDGER.ACCOUNTS}?${qs}`
      : CONSTANTS_API.LEDGER.ACCOUNTS;

    const res = await this.requestGateway<
      BackendAccountPayload[] | { items?: BackendAccountPayload[] }
    >(path, {
      method: "GET",
    });
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const envelope = res.getValue();
    const rawItems = Array.isArray(envelope.data)
      ? envelope.data
      : (envelope.data?.items ?? []);
    const entities = rawItems.map(AccountMapper.toDomain);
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
  ): Promise<Result<AccountEntity | null, AppError>> {
    const res = await this.requestGateway<BackendAccountPayload>(
      CONSTANTS_API.LEDGER.ACCOUNT_BY_ID(id),
      { method: "GET" },
    );
    if (res.isFailure) {
      const err = res.getError();
      if (err.statusCode === 404) {
        return Result.ok(null);
      }
      return Result.fail(err);
    }

    const payload = res.getValue().data;
    return Result.ok(payload ? AccountMapper.toDomain(payload) : null);
  }

  public async create(
    dto: CreateAccountRequestDTO,
  ): Promise<Result<AccountEntity, AppError>> {
    const res = await this.requestGateway<BackendAccountPayload>(
      CONSTANTS_API.LEDGER.ACCOUNTS,
      {
        method: "POST",
        body: JSON.stringify({
          fund_id: dto.fundId,
          ...(dto.parentId !== undefined ? { parent_id: dto.parentId } : {}),
          code: dto.code,
          name: dto.name,
          account_type: dto.accountType,
          normal_balance: dto.normalBalance,
        }),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Respon pembuatan akun tidak valid", { statusCode: 502 }),
      );
    }

    return Result.ok(AccountMapper.toDomain(payload));
  }

  public async deactivate(id: string): Promise<Result<void, AppError>> {
    const res = await this.requestGateway<unknown>(
      CONSTANTS_API.LEDGER.ACCOUNT_BY_ID(id),
      { method: "DELETE" },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok(undefined);
  }
}
