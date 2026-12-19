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
  CreateCampaignRequestDTO,
  CreateDonationCheckoutRequestDTO,
  CreatePledgeRequestDTO,
  GetDonorAnnualSummaryQueryDTO,
  PaginateCampaignsQueryDTO,
  PaginateDonationsQueryDTO,
  PaginatePledgesQueryDTO,
} from "@/modules/donations/domain/dto/DonationRequestDTO";
import type {
  BackendCampaignPayload,
  BackendDonationPayload,
  BackendPledgePayload,
  DonationReceiptResponseDTO,
  DonorAnnualSummaryResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import type {
  CampaignEntity,
  CampaignStatus,
} from "@/modules/donations/domain/entities/CampaignEntity";
import type { DonationEntity } from "@/modules/donations/domain/entities/DonationEntity";
import type { PledgeEntity } from "@/modules/donations/domain/entities/PledgeEntity";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { CampaignMapper } from "@/modules/donations/domain/mappers/CampaignMapper";
import { DonationMapper } from "@/modules/donations/domain/mappers/DonationMapper";
import { PledgeMapper } from "@/modules/donations/domain/mappers/PledgeMapper";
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

export class DonationRepository implements IDonationRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private async buildHeaders(
    idempotencyKey?: string,
    includeAuth = true,
  ): Promise<Record<string, string>> {
    const ctx = getRequestContext();
    const session = includeAuth ? await getAuthContext() : null;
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
    options?: { idempotencyKey?: string; includeAuth?: boolean },
  ): Promise<Result<GatewayEnvelope<T>, AppError>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: await this.buildHeaders(
          options?.idempotencyKey,
          options?.includeAuth ?? true,
        ),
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
            parsed?.message || response.statusText || "Permintaan donasi gagal",
            {
              code: parsed?.error?.code ?? "ERR_DONATIONS_GATEWAY",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      return Result.ok(parsed ?? {});
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan donasi", {
          code: "ERR_DONATIONS_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async paginateCampaigns(
    query: PaginateCampaignsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<CampaignEntity>, AppError>> {
    const qs = buildPaginationQuery(query, {
      status: query.status,
      fund_id: query.fundId,
    }).toString();

    const path = qs
      ? `${CONSTANTS_API.DONATIONS.CAMPAIGNS}?${qs}`
      : CONSTANTS_API.DONATIONS.CAMPAIGNS;

    const res = await this.requestGateway<
      | BackendCampaignPayload[]
      | { items?: BackendCampaignPayload[]; total?: number }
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
    const entities: CampaignEntity[] = [];
    for (const item of rawItems) {
      const mapped = CampaignMapper.toDomain(item);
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

  public async getCampaignById(
    id: string,
  ): Promise<Result<CampaignEntity | null, AppError>> {
    const res = await this.requestGateway<BackendCampaignPayload>(
      CONSTANTS_API.DONATIONS.CAMPAIGN_BY_ID(id),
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
    return CampaignMapper.toDomain(payload);
  }

  public async createCampaign(
    dto: CreateCampaignRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<CampaignEntity, AppError>> {
    const key = idempotencyKey || crypto.randomUUID();
    const res = await this.requestGateway<BackendCampaignPayload>(
      CONSTANTS_API.DONATIONS.CAMPAIGNS,
      {
        method: "POST",
        body: JSON.stringify({
          fund_id: dto.fundId,
          title: dto.title,
          slug: dto.slug,
          description: dto.description ?? null,
          target_amount: dto.targetAmount,
          start_date: dto.startDate,
          end_date: dto.endDate ?? null,
          qris_payload: dto.qrisPayload ?? null,
        }),
      },
      { idempotencyKey: key, includeAuth: true },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon pembuatan kampanye tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return CampaignMapper.toDomain(data);
  }

  public async updateCampaignStatus(
    id: string,
    status: CampaignStatus,
  ): Promise<Result<CampaignEntity, AppError>> {
    const res = await this.requestGateway<BackendCampaignPayload>(
      CONSTANTS_API.DONATIONS.CAMPAIGN_STATUS(id),
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
      { includeAuth: true },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon pembaruan status kampanye tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return CampaignMapper.toDomain(data);
  }

  public async paginateDonations(
    query: PaginateDonationsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<DonationEntity>, AppError>> {
    const qs = buildPaginationQuery(query, {
      campaign_id: query.campaignId,
      status: query.status,
      payment_method: query.paymentMethod,
    }).toString();

    const path = qs
      ? `${CONSTANTS_API.DONATIONS.DONATIONS}?${qs}`
      : CONSTANTS_API.DONATIONS.DONATIONS;

    const res = await this.requestGateway<
      | BackendDonationPayload[]
      | { items?: BackendDonationPayload[]; total?: number }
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
    const entities: DonationEntity[] = [];
    for (const item of rawItems) {
      const mapped = DonationMapper.toDomain(item);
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

  public async createDonationCheckout(
    dto: CreateDonationCheckoutRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<DonationEntity, AppError>> {
    const key = idempotencyKey || crypto.randomUUID();
    const res = await this.requestGateway<BackendDonationPayload>(
      CONSTANTS_API.DONATIONS.CHECKOUT,
      {
        method: "POST",
        body: JSON.stringify({
          campaign_id: dto.campaignId,
          donor_name: dto.donorName,
          is_anonymous: Boolean(dto.isAnonymous),
          amount: dto.amount,
          payment_method: dto.paymentMethod,
          ...(dto.donorEmail ? { donor_email: dto.donorEmail } : {}),
          ...(dto.donorPhone ? { donor_phone: dto.donorPhone } : {}),
        }),
      },
      { idempotencyKey: key, includeAuth: false },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon checkout donasi tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return DonationMapper.toDomain(data);
  }

  public async getDonationById(
    id: string,
  ): Promise<Result<DonationEntity | null, AppError>> {
    const res = await this.requestGateway<BackendDonationPayload>(
      CONSTANTS_API.DONATIONS.DONATION_BY_ID(id),
      { method: "GET" },
      { includeAuth: false },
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
    return DonationMapper.toDomain(payload);
  }

  public async getDonationReceipt(
    id: string,
  ): Promise<Result<DonationReceiptResponseDTO | null, AppError>> {
    const res = await this.requestGateway<DonationReceiptResponseDTO>(
      CONSTANTS_API.DONATIONS.DONATION_RECEIPT(id),
      { method: "GET" },
      { includeAuth: true },
    );
    if (res.isFailure) {
      const err = res.getError();
      if (err.statusCode === 404) {
        return Result.ok(null);
      }
      return Result.fail(err);
    }

    return Result.ok(res.getValue().data ?? null);
  }

  public async getDonorAnnualSummary(
    query: GetDonorAnnualSummaryQueryDTO,
  ): Promise<Result<DonorAnnualSummaryResponseDTO, AppError>> {
    const sp = new URLSearchParams({
      donor_name: query.donorName,
      year: String(query.year),
    });
    const res = await this.requestGateway<DonorAnnualSummaryResponseDTO>(
      `${CONSTANTS_API.DONATIONS.DONOR_ANNUAL_SUMMARY}?${sp.toString()}`,
      { method: "GET" },
      { includeAuth: true },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.ok({
        donorName: query.donorName,
        year: query.year,
        totalDonationsCount: 0,
        totalAmount: 0,
        formattedTotalAmount: "Rp 0",
        items: [],
      });
    }
    return Result.ok(data);
  }

  public async createPledge(
    dto: CreatePledgeRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<PledgeEntity, AppError>> {
    const key = idempotencyKey || crypto.randomUUID();
    const res = await this.requestGateway<BackendPledgePayload>(
      CONSTANTS_API.DONATIONS.PLEDGES,
      {
        method: "POST",
        body: JSON.stringify({
          campaign_id: dto.campaignId,
          donor_name: dto.donorName,
          donor_contact: dto.donorContact ?? null,
          amount: dto.amount,
          frequency: dto.frequency,
          next_due_date: dto.nextDueDate,
        }),
      },
      { idempotencyKey: key, includeAuth: true },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const data = res.getValue().data;
    if (!data) {
      return Result.fail(
        new ApiError("Respon pembuatan ikrar donasi tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return PledgeMapper.toDomain(data);
  }

  public async paginatePledges(
    query: PaginatePledgesQueryDTO,
  ): Promise<Result<PaginatedResultDTO<PledgeEntity>, AppError>> {
    const qs = buildPaginationQuery(query, {
      campaign_id: query.campaignId,
      frequency: query.frequency,
      status: query.status,
    }).toString();

    const path = qs
      ? `${CONSTANTS_API.DONATIONS.PLEDGES}?${qs}`
      : CONSTANTS_API.DONATIONS.PLEDGES;

    const res = await this.requestGateway<
      | BackendPledgePayload[]
      | { items?: BackendPledgePayload[]; total?: number }
    >(path, { method: "GET" }, { includeAuth: true });
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const envelope = res.getValue();
    const rawItems = Array.isArray(envelope.data)
      ? envelope.data
      : (envelope.data?.items ?? []);
    const entities: PledgeEntity[] = [];
    for (const item of rawItems) {
      const mapped = PledgeMapper.toDomain(item);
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
}
