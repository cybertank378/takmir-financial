import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  BackendMosquePayload,
  MosqueResponseDTO,
} from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import {
  MosqueEntity,
  type MosqueType,
} from "@/modules/mosques/domain/entities/MosqueEntity";
import { MosqueSlug } from "@/modules/mosques/domain/value-objects/MosqueSlug";

function normalizeMosqueType(raw?: string | null): MosqueType {
  const upper = raw?.trim().toUpperCase();
  if (
    upper === "MUSHOLLA" ||
    upper === "MUSHOLLAH" ||
    upper === "MUSHOLA" ||
    upper === "LANGGAR"
  ) {
    return "MUSHOLLA";
  }
  return "MASJID";
}

export const MosqueMapper = {
  toDomain(payload: BackendMosquePayload): Result<MosqueEntity, AppError> {
    const slugResult = MosqueSlug.create(payload.slug || "masjid-default");
    if (slugResult.isFailure) {
      return Result.fail(slugResult.getError());
    }

    const resolvedId =
      payload.tenant_id ?? payload.tenantId ?? payload.id ?? "";
    const resolvedName =
      payload.mosque_name ?? payload.mosqueName ?? payload.name ?? "";
    const rawThreshold =
      payload.approvalThreshold ?? payload.approval_threshold ?? 0;
    const customDomain = payload.customDomain ?? payload.custom_domain ?? null;
    const customDomainStatus =
      payload.customDomainStatus ??
      payload.custom_domain_status ??
      (customDomain ? "PENDING_DNS" : "UNCONFIGURED");
    const planCode =
      payload.plan_code ??
      payload.planCode ??
      payload.subscription_plan ??
      payload.subscriptionPlan ??
      "FREE";
    const subscriptionStatus =
      payload.subscription_status ?? payload.subscriptionStatus ?? "INACTIVE";
    const createdAtRaw = payload.created_at ?? payload.createdAt ?? undefined;
    const updatedAtRaw = payload.updated_at ?? payload.updatedAt ?? undefined;

    return Result.ok(
      MosqueEntity.create({
        id: resolvedId,
        name: resolvedName,
        mosqueCode: payload.mosque_code ?? payload.mosqueCode ?? null,
        mosqueType: normalizeMosqueType(
          payload.mosque_type ?? payload.mosqueType,
        ),
        slug: slugResult.getValue(),
        customDomain,
        customDomainStatus,
        customDomainVerifyToken:
          payload.customDomainVerifyToken ??
          payload.custom_domain_verify_token ??
          null,
        customDomainVerifiedAt:
          payload.customDomainVerifiedAt ??
          payload.custom_domain_verified_at ??
          null,
        address: payload.address ?? null,
        region: payload.region ?? null,
        latitude:
          typeof payload.latitude === "number" ? payload.latitude : null,
        longitude:
          typeof payload.longitude === "number" ? payload.longitude : null,
        timezone: payload.timezone ?? "Asia/Jakarta",
        approvalThreshold: Math.max(0, Math.trunc(rawThreshold)),
        publicTransparencyEnabled:
          payload.publicTransparencyEnabled ??
          payload.public_transparency_enabled ??
          true,
        planCode,
        subscriptionStatus,
        activatedBy: payload.activated_by ?? payload.activatedBy ?? null,
        syncedAt: payload.synced_at ?? payload.syncedAt ?? null,
        monthlyTransactions: Math.max(
          0,
          Math.trunc(
            payload.monthlyTransactions ?? payload.monthly_transactions ?? 0,
          ),
        ),
        status: payload.status ?? "ACTIVE",
        version: payload.version ?? 1,
        createdAt: createdAtRaw ? new Date(createdAtRaw) : undefined,
        updatedAt: updatedAtRaw ? new Date(updatedAtRaw) : undefined,
      }),
    );
  },

  toResponseDTO(entity: MosqueEntity): MosqueResponseDTO {
    return {
      id: entity.id,
      name: entity.name,
      mosqueName: entity.mosqueName,
      mosqueCode: entity.mosqueCode,
      mosqueType: entity.mosqueType,
      slug: entity.slug.value,
      customDomain: entity.customDomain,
      customDomainStatus: entity.customDomainStatus,
      customDomainVerifyToken: entity.customDomainVerifyToken,
      customDomainVerifiedAt: entity.customDomainVerifiedAt,
      address: entity.address,
      region: entity.region,
      latitude: entity.latitude,
      longitude: entity.longitude,
      timezone: entity.timezone,
      approvalThreshold: entity.approvalThreshold,
      publicTransparencyEnabled: entity.publicTransparencyEnabled,
      planCode: entity.planCode,
      subscriptionPlan: entity.subscriptionPlan,
      subscriptionStatus: entity.subscriptionStatus,
      activatedBy: entity.activatedBy,
      syncedAt: entity.syncedAt,
      createdAt: entity.createdAt ? entity.createdAt.toISOString() : null,
      updatedAt: entity.updatedAt ? entity.updatedAt.toISOString() : null,
      monthlyTransactions: entity.monthlyTransactions,
      status: entity.status,
      version: entity.version,
    };
  },
};
