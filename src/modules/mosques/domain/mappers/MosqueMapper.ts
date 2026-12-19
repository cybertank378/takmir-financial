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
import {
  buildTakmirDigitalPublicProfileUrl,
  isMosqueQrEligible,
  parseLtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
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

    const resolvedLtmnuCode =
      payload.ltmnu_code ??
      payload.ltmnuCode ??
      payload.mosque_code ??
      payload.mosqueCode ??
      null;
    const resolvedFullAddress =
      payload.full_address ?? payload.fullAddress ?? payload.address ?? null;
    const districtName = payload.district_name ?? payload.districtName ?? null;
    const subDistrictName =
      payload.sub_district_name ?? payload.subDistrictName ?? null;
    const resolvedRegion =
      payload.region ??
      ([subDistrictName, districtName].filter(Boolean).join(", ") || null);

    return Result.ok(
      MosqueEntity.create({
        id: resolvedId,
        name: resolvedName,
        mosqueCode: resolvedLtmnuCode,
        ltmnuCode: resolvedLtmnuCode,
        popularName: payload.popular_name ?? payload.popularName ?? null,
        mosqueType: normalizeMosqueType(
          payload.mosque_type ?? payload.mosqueType,
        ),
        simasRegistered: Boolean(
          payload.simas_registered ??
            payload.simasRegistered ??
            Boolean(payload.simas_number ?? payload.simasNumber),
        ),
        simasNumber: payload.simas_number ?? payload.simasNumber ?? null,
        foundedYear:
          typeof (payload.founded_year ?? payload.foundedYear) === "number"
            ? (payload.founded_year ?? payload.foundedYear ?? null)
            : null,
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
        address: resolvedFullAddress,
        fullAddress: resolvedFullAddress,
        postalCode: payload.postal_code ?? payload.postalCode ?? null,
        districtCode: payload.district_code ?? payload.districtCode ?? null,
        districtName,
        subDistrictCode:
          payload.sub_district_code ?? payload.subDistrictCode ?? null,
        subDistrictName,
        region: resolvedRegion,
        typology: payload.typology ?? null,
        capacity:
          typeof payload.capacity === "number" ? payload.capacity : null,
        keNuanIdentity:
          payload.ke_nuan_identity ?? payload.keNuanIdentity ?? null,
        verificationStatus:
          payload.verification_status ?? payload.verificationStatus ?? null,
        publicationStatus:
          payload.publication_status ?? payload.publicationStatus ?? null,
        verifiedAt: payload.verified_at ?? payload.verifiedAt ?? null,
        publishedAt: payload.published_at ?? payload.publishedAt ?? null,
        ltmnuTier:
          payload.ltmnu_tier ??
          payload.ltmnuTier ??
          parseLtmnuRegistrationTier(
            resolvedLtmnuCode,
            payload.verification_status ?? payload.verificationStatus,
            payload.publication_status ?? payload.publicationStatus,
          ),
        qrEligible:
          typeof (payload.qr_eligible ?? payload.qrEligible) === "boolean"
            ? Boolean(payload.qr_eligible ?? payload.qrEligible)
            : isMosqueQrEligible(
                payload.verification_status ?? payload.verificationStatus,
                resolvedLtmnuCode,
              ),
        publicProfileUrl: buildTakmirDigitalPublicProfileUrl(
          resolvedLtmnuCode,
          payload.public_profile_url ?? payload.publicProfileUrl,
        ),
        completionPercentage: Math.max(
          0,
          Math.min(
            100,
            Math.round(
              payload.completion_percentage ??
                payload.completionPercentage ??
                0,
            ),
          ),
        ),
        phone: payload.phone ?? null,
        email: payload.email ?? null,
        googleMapsUrl: payload.google_maps_url ?? payload.googleMapsUrl ?? null,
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
      ltmnuCode: entity.ltmnuCode,
      popularName: entity.popularName,
      mosqueType: entity.mosqueType,
      simasRegistered: entity.simasRegistered,
      simasNumber: entity.simasNumber,
      foundedYear: entity.foundedYear,
      slug: entity.slug.value,
      customDomain: entity.customDomain,
      customDomainStatus: entity.customDomainStatus,
      customDomainVerifyToken: entity.customDomainVerifyToken,
      customDomainVerifiedAt: entity.customDomainVerifiedAt,
      address: entity.address,
      fullAddress: entity.fullAddress,
      postalCode: entity.postalCode,
      districtCode: entity.districtCode,
      districtName: entity.districtName,
      subDistrictCode: entity.subDistrictCode,
      subDistrictName: entity.subDistrictName,
      region: entity.region,
      typology: entity.typology,
      capacity: entity.capacity,
      keNuanIdentity: entity.keNuanIdentity,
      verificationStatus: entity.verificationStatus,
      publicationStatus: entity.publicationStatus,
      completionPercentage: entity.completionPercentage,
      phone: entity.phone,
      email: entity.email,
      googleMapsUrl: entity.googleMapsUrl,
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
      verifiedAt: entity.verifiedAt,
      publishedAt: entity.publishedAt,
      ltmnuTier: entity.ltmnuTier,
      qrEligible: entity.qrEligible,
      publicProfileUrl: entity.publicProfileUrl,
      createdAt: entity.createdAt ? entity.createdAt.toISOString() : null,
      updatedAt: entity.updatedAt ? entity.updatedAt.toISOString() : null,
      monthlyTransactions: entity.monthlyTransactions,
      status: entity.status,
      version: entity.version,
    };
  },
};
