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
  IDEMPOTENCY_KEY_HEADER,
  REQUEST_ID_HEADER,
  TENANT_ID_HEADER,
  TENANT_SLUG_HEADER,
} from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type {
  ListBankTransactionsQueryDTO,
  MatchBankTransactionRequestDTO,
  UploadBankStatementRepositoryPayload,
} from "@/modules/reconciliation/domain/dto/ReconciliationRequestDTO";
import type {
  AutoMatchResultDTO,
  BackendBankTransactionPayload,
} from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import type { BankTransactionEntity } from "@/modules/reconciliation/domain/entities/BankTransactionEntity";
import type {
  IReconciliationRepository,
  UploadStatementRepositoryResult,
} from "@/modules/reconciliation/domain/interfaces/IReconciliationRepository";
import { BankTransactionMapper } from "@/modules/reconciliation/domain/mappers/BankTransactionMapper";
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

export class ReconciliationRepository implements IReconciliationRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private async buildHeaders(
    idempotencyKey?: string,
  ): Promise<Record<string, string>> {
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
      ...(idempotencyKey ? { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey } : {}),
    };
  }

  private async request<T>(
    path: string,
    init: RequestInit,
    idempotencyKey?: string,
  ): Promise<Result<GatewayEnvelope<T>, AppError>> {
    try {
      const headers = await this.buildHeaders(idempotencyKey);
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: {
          ...headers,
          ...(init.headers as Record<string, string> | undefined),
        },
        cache: "no-store",
      });

      const body = (await response
        .json()
        .catch(() => ({}))) as GatewayEnvelope<T>;

      if (!response.ok) {
        return Result.fail(
          new ApiError(
            body.message ?? "Permintaan layanan rekonsiliasi bank gagal",
            {
              code: body.error?.code ?? "ERR_RECONCILIATION_UPSTREAM",
              statusCode: response.status,
              details: body.error?.details,
            },
          ),
        );
      }

      return Result.ok(body);
    } catch (error) {
      return Result.fail(
        new ApiError(
          error instanceof Error
            ? error.message
            : "Tidak dapat terhubung ke layanan rekonsiliasi bank",
          {
            code: "ERR_RECONCILIATION_NETWORK",
            statusCode: 503,
          },
        ),
      );
    }
  }

  public async listTransactions(
    query: ListBankTransactionsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<BankTransactionEntity>, AppError>> {
    const params = buildPaginationQuery({
      page: query.page,
      limit: query.limit,
      search: query.search,
    });
    if (query.status) {
      params.set(
        "status",
        query.status === "PENDING" ? "UNMATCHED" : query.status,
      );
    }
    const qs = params.toString() ? `?${params.toString()}` : "";

    const res = await this.request<
      | BackendBankTransactionPayload[]
      | { items?: BackendBankTransactionPayload[]; total?: number }
    >(`${CONSTANTS_API.LEDGER.RECONCILIATION_TRANSACTIONS}${qs}`, {
      method: "GET",
    });

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const envelope = res.getValue();
    const rawItems = Array.isArray(envelope.data)
      ? envelope.data
      : (envelope.data?.items ?? []);
    const items = rawItems.map((item) => BankTransactionMapper.toEntity(item));

    const page = envelope.meta?.pagination?.page ?? query.page ?? 1;
    const limit = envelope.meta?.pagination?.limit ?? query.limit ?? 20;
    const total =
      envelope.meta?.pagination?.total ??
      (!Array.isArray(envelope.data) ? envelope.data?.total : undefined) ??
      items.length;

    return Result.ok({
      items,
      pagination: createPaginationMeta(page, limit, total),
    });
  }

  public async uploadStatement(
    payload: UploadBankStatementRepositoryPayload,
    idempotencyKey?: string,
  ): Promise<Result<UploadStatementRepositoryResult, AppError>> {
    const res = await this.request<{
      importedCount?: number;
      imported_count?: number;
      skippedCount?: number;
      skipped_count?: number;
      items?: BackendBankTransactionPayload[];
    }>(
      CONSTANTS_API.LEDGER.RECONCILIATION_UPLOAD,
      {
        method: "POST",
        body: JSON.stringify({
          file_name: payload.fileName,
          bank_account_id: payload.bankAccountId,
          transactions: payload.rows.map((row) => ({
            transaction_date: row.transactionDate,
            amount: row.amount,
            description: row.description,
            reference_code: row.referenceCode,
          })),
        }),
      },
      idempotencyKey,
    );

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data ?? {};
    const items = (data.items ?? []).map((item) =>
      BankTransactionMapper.toEntity(item),
    );
    const importedCount =
      data.importedCount ?? data.imported_count ?? items.length;
    const skippedCount = data.skippedCount ?? data.skipped_count ?? 0;

    return Result.ok({
      importedCount,
      skippedCount,
      items,
    });
  }

  public async matchTransaction(
    transactionId: string,
    payload: MatchBankTransactionRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<BankTransactionEntity, AppError>> {
    const res = await this.request<BackendBankTransactionPayload>(
      CONSTANTS_API.LEDGER.RECONCILIATION_MATCH(transactionId),
      {
        method: "POST",
        body: JSON.stringify({
          journal_id: payload.journalId,
          mark_as_reconciled: payload.markAsReconciled ?? true,
        }),
      },
      idempotencyKey,
    );

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(BankTransactionMapper.toEntity(res.getValue().data ?? {}));
  }

  public async autoMatch(
    idempotencyKey?: string,
  ): Promise<Result<AutoMatchResultDTO, AppError>> {
    const res = await this.request<{
      matchedCount?: number;
      matched_count?: number;
      reconciledCount?: number;
      reconciled_count?: number;
      pendingCount?: number;
      pending_count?: number;
    }>(
      CONSTANTS_API.LEDGER.RECONCILIATION_AUTO_MATCH,
      {
        method: "POST",
      },
      idempotencyKey,
    );

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data ?? {};
    return Result.ok({
      matchedCount: data.matchedCount ?? data.matched_count ?? 0,
      reconciledCount: data.reconciledCount ?? data.reconciled_count ?? 0,
      pendingCount: data.pendingCount ?? data.pending_count ?? 0,
    });
  }
}
