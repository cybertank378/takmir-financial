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
  CloseFiscalPeriodRequestDTO,
  CreateJournalRepositoryPayload,
  JournalTransactionType,
  PaginateJournalsQueryDTO,
} from "@/modules/journals/domain/dto/JournalRequestDTO";
import type {
  BackendJournalPayload,
  CloseFiscalPeriodResponseDTO,
  FiscalPeriodDTO,
} from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { JournalEntryEntity } from "@/modules/journals/domain/entities/JournalEntryEntity";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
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

function resolveTransactionEndpoint(
  sourceType: JournalTransactionType,
): string {
  switch (sourceType) {
    case "INCOME":
      return CONSTANTS_API.LEDGER.TRANSACTION_INCOME;
    case "EXPENSE":
      return CONSTANTS_API.LEDGER.TRANSACTION_EXPENSE;
    case "TRANSFER":
      return CONSTANTS_API.LEDGER.TRANSACTION_TRANSFER;
  }
}

export class JournalRepository implements IJournalRepository {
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

  private async requestGateway<T>(
    path: string,
    init: RequestInit,
    idempotencyKey?: string,
  ): Promise<Result<GatewayEnvelope<T>, AppError>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: await this.buildHeaders(idempotencyKey),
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
            parsed?.message || response.statusText || "Permintaan jurnal gagal",
            {
              code: parsed?.error?.code ?? "ERR_JOURNALS_GATEWAY",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      return Result.ok(parsed ?? {});
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan ledger jurnal", {
          code: "ERR_JOURNALS_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async paginate(
    query: PaginateJournalsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<JournalEntryEntity>, AppError>> {
    const qs = buildPaginationQuery(query, {
      status: query.status,
      fund_id: query.fundId,
      start_date: query.startDate,
      end_date: query.endDate,
    }).toString();

    const path = qs
      ? `${CONSTANTS_API.LEDGER.JOURNALS}?${qs}`
      : CONSTANTS_API.LEDGER.JOURNALS;

    const res = await this.requestGateway<
      | BackendJournalPayload[]
      | { items?: BackendJournalPayload[]; total?: number }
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
    const entities: JournalEntryEntity[] = [];

    for (const item of rawItems) {
      const mapped = JournalMapper.toDomain(item);
      if (mapped.isFailure) {
        return Result.fail(mapped.getError());
      }
      entities.push(mapped.getValue());
    }

    const pagination = envelope.meta?.pagination;
    const totalFromBody = !Array.isArray(envelope.data)
      ? envelope.data?.total
      : undefined;
    return Result.ok({
      items: entities,
      pagination: createPaginationMeta(
        pagination?.page ?? query.page,
        pagination?.limit ?? query.limit,
        pagination?.total ?? totalFromBody ?? entities.length,
      ),
    });
  }

  public async getById(
    id: string,
  ): Promise<Result<JournalEntryEntity | null, AppError>> {
    const res = await this.requestGateway<BackendJournalPayload>(
      CONSTANTS_API.LEDGER.JOURNAL_BY_ID(id),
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
    if (!payload) {
      return Result.ok(null);
    }
    return JournalMapper.toDomain(payload);
  }

  public async create(
    payload: CreateJournalRepositoryPayload,
    idempotencyKey?: string,
  ): Promise<Result<JournalEntryEntity, AppError>> {
    const endpoint = resolveTransactionEndpoint(payload.sourceType);
    const key = idempotencyKey || crypto.randomUUID();

    const res = await this.requestGateway<BackendJournalPayload>(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify({
          transaction_date: payload.transactionDate,
          description: payload.description,
          source_type: payload.sourceType,
          ...(payload.status ? { status: payload.status } : {}),
          receipt_document_id: payload.receiptDocumentId ?? null,
          lines: payload.lines.map((line) => ({
            account_id: line.accountId,
            fund_id: line.fundId,
            debit: line.debit,
            credit: line.credit,
            memo: line.memo ?? null,
          })),
        }),
      },
      key,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon pembuatan jurnal tidak valid", {
          statusCode: 502,
        }),
      );
    }

    return JournalMapper.toDomain(data);
  }

  public async approve(
    id: string,
  ): Promise<Result<JournalEntryEntity, AppError>> {
    const res = await this.requestGateway<BackendJournalPayload>(
      CONSTANTS_API.LEDGER.JOURNAL_APPROVE(id),
      { method: "POST", body: JSON.stringify({}) },
      crypto.randomUUID(),
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon persetujuan jurnal tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return JournalMapper.toDomain(data);
  }

  public async reverse(
    id: string,
    reason: string,
    idempotencyKey?: string,
  ): Promise<Result<JournalEntryEntity, AppError>> {
    const key = idempotencyKey || crypto.randomUUID();
    const res = await this.requestGateway<BackendJournalPayload>(
      CONSTANTS_API.LEDGER.JOURNAL_REVERSE(id),
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
      key,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon reversal jurnal tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return JournalMapper.toDomain(data);
  }

  public async closeFiscalPeriod(
    dto: CloseFiscalPeriodRequestDTO,
  ): Promise<Result<CloseFiscalPeriodResponseDTO, AppError>> {
    const res = await this.requestGateway<CloseFiscalPeriodResponseDTO>(
      CONSTANTS_API.LEDGER.PERIODS_CLOSE,
      {
        method: "POST",
        body: JSON.stringify({
          year: dto.year,
          month: dto.month,
          ...(dto.notes ? { notes: dto.notes } : {}),
        }),
      },
      crypto.randomUUID(),
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    return Result.ok(
      data ?? {
        year: dto.year,
        month: dto.month,
        closedAt: new Date().toISOString(),
        status: "CLOSED",
      },
    );
  }

  public async submitDraft(
    id: string,
    idempotencyKey?: string,
  ): Promise<Result<JournalEntryEntity, AppError>> {
    const res = await this.requestGateway<BackendJournalPayload>(
      CONSTANTS_API.LEDGER.JOURNAL_SUBMIT(id),
      { method: "POST", body: JSON.stringify({}) },
      idempotencyKey || crypto.randomUUID(),
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon submit draft jurnal tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return JournalMapper.toDomain(data);
  }

  public async reject(
    id: string,
    reason: string,
  ): Promise<Result<JournalEntryEntity, AppError>> {
    const res = await this.requestGateway<BackendJournalPayload>(
      CONSTANTS_API.LEDGER.JOURNAL_REJECT(id),
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
      crypto.randomUUID(),
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon penolakan jurnal tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return JournalMapper.toDomain(data);
  }

  public async listFiscalPeriods(): Promise<
    Result<FiscalPeriodDTO[], AppError>
  > {
    interface RawFiscalPeriod {
      id?: string;
      year?: number;
      month?: number;
      status?: string;
      closed_at?: string | null;
      closedAt?: string | null;
      closed_by?: string | null;
      closedBy?: string | null;
      notes?: string | null;
    }

    const res = await this.requestGateway<
      RawFiscalPeriod[] | { items?: RawFiscalPeriod[] }
    >(CONSTANTS_API.LEDGER.PERIODS, { method: "GET" });

    if (res.isFailure) {
      if (res.getError().statusCode === 404) {
        return Result.ok([]);
      }
      return Result.fail(res.getError());
    }

    const raw = res.getValue().data;
    const list = Array.isArray(raw) ? raw : (raw?.items ?? []);
    const mapped: FiscalPeriodDTO[] = list.map((item, idx) => ({
      id: item.id ?? `period-${item.year ?? 0}-${item.month ?? idx}`,
      year: item.year ?? 0,
      month: item.month ?? 0,
      status: item.status?.toUpperCase() === "OPEN" ? "OPEN" : "CLOSED",
      closedAt: item.closed_at ?? item.closedAt ?? null,
      closedBy: item.closed_by ?? item.closedBy ?? null,
      notes: item.notes ?? null,
    }));

    return Result.ok(mapped);
  }
}
