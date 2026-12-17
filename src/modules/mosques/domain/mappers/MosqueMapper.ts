import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  BackendMosquePayload,
  MosqueResponseDTO,
} from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { MosqueEntity } from "@/modules/mosques/domain/entities/MosqueEntity";
import { MosqueSlug } from "@/modules/mosques/domain/value-objects/MosqueSlug";

export const MosqueMapper = {
  toDomain(payload: BackendMosquePayload): Result<MosqueEntity, AppError> {
    const slugResult = MosqueSlug.create(payload.slug || "masjid-default");
    if (slugResult.isFailure) {
      return Result.fail(slugResult.getError());
    }

    const rawThreshold =
      payload.approvalThreshold ?? payload.approval_threshold ?? 0;

    return Result.ok(
      MosqueEntity.create({
        id: payload.id,
        name: payload.name,
        slug: slugResult.getValue(),
        customDomain: payload.customDomain ?? payload.custom_domain ?? null,
        address: payload.address ?? null,
        timezone: payload.timezone ?? "Asia/Jakarta",
        approvalThreshold: Math.max(0, Math.trunc(rawThreshold)),
        publicTransparencyEnabled:
          payload.publicTransparencyEnabled ??
          payload.public_transparency_enabled ??
          true,
        status: payload.status ?? "ACTIVE",
        version: payload.version ?? 1,
        createdAt: payload.created_at
          ? new Date(payload.created_at)
          : undefined,
        updatedAt: payload.updated_at
          ? new Date(payload.updated_at)
          : undefined,
      }),
    );
  },

  toResponseDTO(entity: MosqueEntity): MosqueResponseDTO {
    return {
      id: entity.id,
      name: entity.name,
      slug: entity.slug.value,
      customDomain: entity.customDomain ?? null,
      address: entity.address ?? null,
      timezone: entity.timezone,
      approvalThreshold: entity.approvalThreshold,
      publicTransparencyEnabled: entity.publicTransparencyEnabled,
      status: entity.status,
      version: entity.version,
    };
  },
};
