import { Result } from "@/core/base/Result";
import type { DomainError } from "@/core/errors/DomainError";
import type {
  BackendCampaignPayload,
  CampaignResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import { CampaignEntity } from "@/modules/donations/domain/entities/CampaignEntity";
import { Money } from "@/modules/journals/domain/value-objects/Money";

export const CampaignMapper = {
  toDomain(
    payload: BackendCampaignPayload,
  ): Result<CampaignEntity, DomainError> {
    const targetRes = Money.create(
      payload.target_amount ?? payload.targetAmount ?? 0,
    );
    if (targetRes.isFailure) {
      return Result.fail(targetRes.getError());
    }

    const collectedRes = Money.create(
      payload.collected_amount ?? payload.collectedAmount ?? 0,
    );
    if (collectedRes.isFailure) {
      return Result.fail(collectedRes.getError());
    }

    const startRaw = payload.start_date ?? payload.startDate;
    const endRaw = payload.end_date ?? payload.endDate;

    return Result.ok(
      CampaignEntity.create({
        id: payload.id,
        tenantId: payload.tenant_id ?? payload.tenantId ?? "",
        fundId: payload.fund_id ?? payload.fundId ?? "",
        title: payload.title,
        slug: payload.slug,
        description: payload.description ?? null,
        targetAmount: targetRes.getValue(),
        collectedAmount: collectedRes.getValue(),
        status: payload.status,
        startDate: startRaw ? new Date(startRaw) : new Date(),
        endDate: endRaw ? new Date(endRaw) : null,
        qrisPayload: payload.qris_payload ?? payload.qrisPayload ?? null,
        createdAt: payload.created_at
          ? new Date(payload.created_at)
          : undefined,
        updatedAt: payload.updated_at
          ? new Date(payload.updated_at)
          : undefined,
      }),
    );
  },

  toResponseDTO(entity: CampaignEntity): CampaignResponseDTO {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      fundId: entity.fundId,
      title: entity.title,
      slug: entity.slug,
      description: entity.description ?? null,
      targetAmount: entity.targetAmount.amount,
      formattedTargetAmount: entity.targetAmount.formatRupiah(),
      collectedAmount: entity.collectedAmount.amount,
      formattedCollectedAmount: entity.collectedAmount.formatRupiah(),
      progressPercentage: entity.progressPercentage(),
      status: entity.status,
      startDate: entity.startDate.toISOString().slice(0, 10),
      endDate: entity.endDate
        ? entity.endDate.toISOString().slice(0, 10)
        : null,
      qrisPayload: entity.qrisPayload ?? null,
    };
  },
};
