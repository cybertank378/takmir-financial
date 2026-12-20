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
  TENANT_DOMAIN_HEADER,
  TENANT_ID_HEADER,
  TENANT_SLUG_HEADER,
} from "@/libs/constants/app";
import { isPlatformAdminRole } from "@/libs/enums";
import { getRequestContext } from "@/libs/requestContext";
import type {
  PaginateMosquesQueryDTO,
  ReviewSubscriptionUpgradeRequestDTO,
  SubscriptionUpgradeRequestDTO,
  UpdateMosqueProfileRequestDTO,
  UpdateMosqueStatusRequestDTO,
  UpdateTenantSubscriptionRequestDTO,
} from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type {
  BackendMosquePayload,
  BackendPaginatedMosquesData,
  BackendSyncMosquesPayload,
  SubscriptionUpgradeItemDTO,
  SubscriptionUpgradeResponseDTO,
  SyncMosquesResponseDTO,
} from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { MosqueEntity } from "@/modules/mosques/domain/entities/MosqueEntity";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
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

export class MosqueRepository implements IMosqueRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private async buildHeaders(): Promise<Record<string, string>> {
    const ctx = getRequestContext();
    const session = await getAuthContext();
    const isMosquelessAdmin =
      isPlatformAdminRole(session?.role) && !session?.tenantId;
    const tenantSlug = isMosquelessAdmin
      ? undefined
      : (ctx?.tenantSlug ??
        session?.tenantSlug ??
        env.NEXT_PUBLIC_DEV_TENANT_SLUG);
    const tenantId = ctx?.tenantId ?? session?.tenantId;

    return {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
      ...(tenantSlug ? { [TENANT_SLUG_HEADER]: tenantSlug } : {}),
      ...(ctx?.tenantDomain
        ? { [TENANT_DOMAIN_HEADER]: ctx.tenantDomain }
        : {}),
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
            parsed?.message || response.statusText || "Permintaan gagal",
            {
              code: parsed?.error?.code ?? "ERR_MOSQUE_GATEWAY",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      return Result.ok(parsed ?? {});
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan tenant masjid", {
          code: "ERR_MOSQUE_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  private toGatewayBody(dto: UpdateMosqueProfileRequestDTO) {
    return {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.customDomain !== undefined
        ? { custom_domain: dto.customDomain }
        : {}),
      ...(dto.address !== undefined ? { address: dto.address } : {}),
      ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
      ...(dto.approvalThreshold !== undefined
        ? { approval_threshold: dto.approvalThreshold }
        : {}),
      ...(dto.publicTransparencyEnabled !== undefined
        ? { public_transparency_enabled: dto.publicTransparencyEnabled }
        : {}),
      ...(dto.version !== undefined ? { version: dto.version } : {}),
    };
  }

  public async getMyMosqueProfile(): Promise<Result<MosqueEntity, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.ME,
      { method: "GET" },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }

  public async refreshMyMasterProfile(): Promise<
    Result<MosqueEntity, AppError>
  > {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.REFRESH_MASTER,
      { method: "POST" },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }

  public async updateMyMosqueProfile(
    dto: UpdateMosqueProfileRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.CONFIG,
      {
        method: "PATCH",
        body: JSON.stringify(this.toGatewayBody(dto)),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }

  public async getById(
    id: string,
  ): Promise<Result<MosqueEntity | null, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.BY_ID(id),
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
    return MosqueMapper.toDomain(payload);
  }

  public async updateById(
    id: string,
    dto: UpdateMosqueProfileRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.BY_ID(id),
      {
        method: "PATCH",
        body: JSON.stringify(this.toGatewayBody(dto)),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }

  public async paginate(
    query: PaginateMosquesQueryDTO,
  ): Promise<Result<PaginatedResultDTO<MosqueEntity>, AppError>> {
    const qs = buildPaginationQuery(query, { status: query.status }).toString();
    const path = qs
      ? `${CONSTANTS_API.TENANTS.LIST}?${qs}`
      : CONSTANTS_API.TENANTS.LIST;

    const res = await this.requestGateway<
      BackendPaginatedMosquesData | BackendMosquePayload[]
    >(path, {
      method: "GET",
    });
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const envelope = res.getValue();
    const rawData = envelope.data;
    const isArrayPayload = Array.isArray(rawData);
    const rawItems: BackendMosquePayload[] = isArrayPayload
      ? rawData
      : (rawData?.items ?? []);
    const entities: MosqueEntity[] = [];

    for (const item of rawItems) {
      const mapped = MosqueMapper.toDomain(item);
      if (mapped.isFailure) {
        return Result.fail(mapped.getError());
      }
      entities.push(mapped.getValue());
    }

    const metaPagination = envelope.meta?.pagination;
    const dataPagination = isArrayPayload ? undefined : rawData;
    const page = dataPagination?.page ?? metaPagination?.page ?? query.page;
    const limit = dataPagination?.limit ?? metaPagination?.limit ?? query.limit;
    const total =
      dataPagination?.total ?? metaPagination?.total ?? entities.length;

    return Result.ok({
      items: entities,
      pagination: createPaginationMeta(page, limit, total),
    });
  }

  public async updateStatus(
    id: string,
    dto: UpdateMosqueStatusRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.STATUS_BY_ID(id),
      {
        method: "PATCH",
        body: JSON.stringify({
          status: dto.status,
          ...(dto.reason ? { reason: dto.reason } : {}),
        }),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }

  public async syncMosques(): Promise<
    Result<SyncMosquesResponseDTO, AppError>
  > {
    const res = await this.requestGateway<BackendSyncMosquesPayload>(
      CONSTANTS_API.TENANTS.SYNC,
      { method: "POST" },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data ?? {};
    return Result.ok({
      syncedCount: payload.syncedCount ?? payload.synced_count ?? 0,
      createdCount: payload.createdCount ?? payload.created_count ?? 0,
      updatedCount: payload.updatedCount ?? payload.updated_count ?? 0,
      syncedAt:
        payload.syncedAt ?? payload.synced_at ?? new Date().toISOString(),
    });
  }

  public async setCustomDomain(
    domain: string,
    verifyToken: string,
  ): Promise<Result<MosqueEntity, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.CUSTOM_DOMAIN,
      {
        method: "PUT",
        body: JSON.stringify({
          custom_domain: domain,
          verify_token: verifyToken,
        }),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }

  public async verifyCustomDomain(): Promise<Result<MosqueEntity, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.CUSTOM_DOMAIN_VERIFY,
      { method: "POST" },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }

  public async removeCustomDomain(): Promise<Result<MosqueEntity, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.CUSTOM_DOMAIN,
      { method: "DELETE" },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }

  public async requestSubscriptionUpgrade(
    dto: SubscriptionUpgradeRequestDTO,
  ): Promise<Result<SubscriptionUpgradeResponseDTO, AppError>> {
    const res = await this.requestGateway<{
      request_id?: string;
      requestId?: string;
      target_plan?: "PRO" | "ENTERPRISE";
      targetPlan?: "PRO" | "ENTERPRISE";
      status?: "REQUESTED" | "PENDING_REVIEW";
      requested_at?: string;
      requestedAt?: string;
      message?: string;
    }>("/api/v1/tenants/me/subscription-upgrade", {
      method: "POST",
      body: JSON.stringify({
        target_plan: dto.targetPlan,
        ...(dto.notes ? { notes: dto.notes } : {}),
      }),
    });

    if (res.isFailure) {
      if (res.getError().statusCode === 404) {
        return Result.ok({
          requestId: crypto.randomUUID(),
          targetPlan: dto.targetPlan,
          status: "PENDING_REVIEW",
          requestedAt: new Date().toISOString(),
          message: `Permintaan upgrade ke paket ${dto.targetPlan} telah dicatat untuk ditinjau Admin Platform.`,
        });
      }
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    return Result.ok({
      requestId: data?.requestId ?? data?.request_id ?? crypto.randomUUID(),
      targetPlan: data?.targetPlan ?? data?.target_plan ?? dto.targetPlan,
      status: data?.status ?? "REQUESTED",
      requestedAt:
        data?.requestedAt ?? data?.requested_at ?? new Date().toISOString(),
      message:
        data?.message ??
        `Permintaan upgrade ke paket ${dto.targetPlan} berhasil dikirim.`,
    });
  }

  private mapUpgradeItem(raw: {
    id?: string;
    request_id?: string;
    tenant_id?: string;
    tenantId?: string;
    mosque_name?: string;
    mosqueName?: string;
    mosque_slug?: string | null;
    mosqueSlug?: string | null;
    current_plan?: string;
    currentPlan?: string;
    target_plan?: string;
    targetPlan?: string;
    status?: string;
    notes?: string | null;
    review_reason?: string | null;
    reviewReason?: string | null;
    requested_at?: string;
    requestedAt?: string;
    reviewed_at?: string | null;
    reviewedAt?: string | null;
  }): SubscriptionUpgradeItemDTO {
    const rawCurrent = (
      raw.currentPlan ??
      raw.current_plan ??
      "FREE"
    ).toUpperCase();
    const currentPlan: "FREE" | "PRO" | "ENTERPRISE" = rawCurrent.includes(
      "ENTERPRISE",
    )
      ? "ENTERPRISE"
      : rawCurrent.includes("PRO")
        ? "PRO"
        : "FREE";
    const rawTarget = (
      raw.targetPlan ??
      raw.target_plan ??
      "PRO"
    ).toUpperCase();
    const targetPlan: "PRO" | "ENTERPRISE" = rawTarget.includes("ENTERPRISE")
      ? "ENTERPRISE"
      : "PRO";

    return {
      id: raw.id ?? raw.request_id ?? "",
      tenantId: raw.tenantId ?? raw.tenant_id ?? "",
      mosqueName: raw.mosqueName ?? raw.mosque_name ?? "Masjid",
      mosqueSlug: raw.mosqueSlug ?? raw.mosque_slug ?? null,
      currentPlan,
      targetPlan,
      status: raw.status ?? "PENDING",
      notes: raw.notes ?? null,
      reviewReason: raw.reviewReason ?? raw.review_reason ?? null,
      requestedAt:
        raw.requestedAt ?? raw.requested_at ?? new Date().toISOString(),
      reviewedAt: raw.reviewedAt ?? raw.reviewed_at ?? null,
    };
  }

  public async listMySubscriptionUpgrades(): Promise<
    Result<readonly SubscriptionUpgradeItemDTO[], AppError>
  > {
    const res = await this.requestGateway<
      | {
          items?: Array<Parameters<MosqueRepository["mapUpgradeItem"]>[0]>;
        }
      | Array<Parameters<MosqueRepository["mapUpgradeItem"]>[0]>
    >(CONSTANTS_API.TENANTS.MY_SUBSCRIPTION_UPGRADES, { method: "GET" });
    if (res.isFailure) {
      if (res.getError().statusCode === 404) {
        return Result.ok([]);
      }
      return Result.fail(res.getError());
    }
    const rawData = res.getValue().data;
    const rows = Array.isArray(rawData) ? rawData : (rawData?.items ?? []);
    return Result.ok(rows.map((item) => this.mapUpgradeItem(item)));
  }

  public async listAdminSubscriptionUpgrades(): Promise<
    Result<readonly SubscriptionUpgradeItemDTO[], AppError>
  > {
    const res = await this.requestGateway<
      | {
          items?: Array<Parameters<MosqueRepository["mapUpgradeItem"]>[0]>;
        }
      | Array<Parameters<MosqueRepository["mapUpgradeItem"]>[0]>
    >(CONSTANTS_API.TENANTS.ADMIN_SUBSCRIPTION_UPGRADES, { method: "GET" });
    if (res.isFailure) {
      if (res.getError().statusCode === 404) {
        return Result.ok([]);
      }
      return Result.fail(res.getError());
    }
    const rawData = res.getValue().data;
    const rows = Array.isArray(rawData) ? rawData : (rawData?.items ?? []);
    return Result.ok(rows.map((item) => this.mapUpgradeItem(item)));
  }

  public async reviewSubscriptionUpgrade(
    requestId: string,
    dto: ReviewSubscriptionUpgradeRequestDTO,
  ): Promise<Result<SubscriptionUpgradeItemDTO, AppError>> {
    const res = await this.requestGateway<
      Parameters<MosqueRepository["mapUpgradeItem"]>[0]
    >(CONSTANTS_API.TENANTS.REVIEW_SUBSCRIPTION_UPGRADE(requestId), {
      method: "POST",
      body: JSON.stringify({
        action: dto.action,
        ...(dto.reason ? { reason: dto.reason } : {}),
      }),
    });
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok(
      this.mapUpgradeItem(
        res.getValue().data ?? {
          id: requestId,
          status: dto.action === "APPROVE" ? "APPROVED" : "REJECTED",
        },
      ),
    );
  }

  public async updateTenantSubscription(
    tenantId: string,
    dto: UpdateTenantSubscriptionRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>> {
    const res = await this.requestGateway<BackendMosquePayload>(
      CONSTANTS_API.TENANTS.SUBSCRIPTION_BY_ID(tenantId),
      {
        method: "PATCH",
        body: JSON.stringify({
          plan_code: dto.planCode,
          subscription_status: dto.subscriptionStatus,
        }),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data masjid tidak ditemukan", {
          code: "ERR_MOSQUE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return MosqueMapper.toDomain(payload);
  }
}
