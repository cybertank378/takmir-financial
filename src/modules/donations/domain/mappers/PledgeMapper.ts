import { Result } from "@/core/base/Result";
import { Money } from "@/core/domain/Money";
import type { AppError } from "@/core/errors/AppError";
import type {
  BackendPledgePayload,
  PledgeResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import {
  PledgeEntity,
  type PledgeFrequency,
  type PledgeStatus,
} from "@/modules/donations/domain/entities/PledgeEntity";

const VALID_FREQUENCIES: ReadonlySet<PledgeFrequency> = new Set([
  "WEEKLY",
  "MONTHLY",
  "YEARLY",
]);
const VALID_STATUSES: ReadonlySet<PledgeStatus> = new Set([
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
]);

export const PledgeMapper = {
  toDomain(payload: BackendPledgePayload): Result<PledgeEntity, AppError> {
    const moneyRes = Money.create(payload.amount);
    if (moneyRes.isFailure) {
      return Result.fail(moneyRes.getError());
    }

    const frequency = VALID_FREQUENCIES.has(payload.frequency)
      ? payload.frequency
      : "MONTHLY";
    const status = VALID_STATUSES.has(payload.status)
      ? payload.status
      : "ACTIVE";

    return Result.ok(
      new PledgeEntity({
        id: payload.id,
        tenantId: payload.tenantId ?? payload.tenant_id ?? "",
        campaignId: payload.campaignId ?? payload.campaign_id ?? "",
        donorName: payload.donorName ?? payload.donor_name ?? "Hamba Allah",
        donorContact: payload.donorContact ?? payload.donor_contact ?? null,
        amount: moneyRes.getValue(),
        frequency,
        status,
        nextDueDate: payload.nextDueDate ?? payload.next_due_date ?? "",
        createdAt: payload.created_at,
        updatedAt: payload.updated_at,
      }),
    );
  },

  toResponseDTO(entity: PledgeEntity): PledgeResponseDTO {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      campaignId: entity.campaignId,
      donorName: entity.donorName,
      donorContact: entity.donorContact,
      amount: entity.amount.amount,
      formattedAmount: entity.amount.formatRupiah(),
      frequency: entity.frequency,
      status: entity.status,
      nextDueDate: entity.nextDueDate,
    };
  },
};
