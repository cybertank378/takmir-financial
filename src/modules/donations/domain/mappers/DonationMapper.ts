import { Result } from "@/core/base/Result";
import type { DomainError } from "@/core/errors/DomainError";
import type {
  BackendDonationPayload,
  DonationResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import { DonationEntity } from "@/modules/donations/domain/entities/DonationEntity";
import { Money } from "@/modules/journals/domain/value-objects/Money";

export const DonationMapper = {
  toDomain(
    payload: BackendDonationPayload,
  ): Result<DonationEntity, DomainError> {
    const amountRes = Money.create(payload.amount);
    if (amountRes.isFailure) {
      return Result.fail(amountRes.getError());
    }

    const expiresRaw = payload.expires_at ?? payload.expiresAt;
    const paidRaw = payload.paid_at ?? payload.paidAt;

    return Result.ok(
      DonationEntity.create({
        id: payload.id,
        campaignId: payload.campaign_id ?? payload.campaignId ?? "",
        donorName: payload.donor_name ?? payload.donorName ?? "Hamba Allah",
        isAnonymous: Boolean(payload.is_anonymous ?? payload.isAnonymous),
        amount: amountRes.getValue(),
        paymentMethod:
          payload.payment_method ?? payload.paymentMethod ?? "QRIS",
        status: payload.status,
        paymentUrl: payload.payment_url ?? payload.paymentUrl ?? null,
        qrString: payload.qr_string ?? payload.qrString ?? null,
        expiresAt: expiresRaw ? new Date(expiresRaw) : null,
        paidAt: paidRaw ? new Date(paidRaw) : null,
        createdAt: payload.created_at
          ? new Date(payload.created_at)
          : undefined,
        updatedAt: payload.updated_at
          ? new Date(payload.updated_at)
          : undefined,
      }),
    );
  },

  toResponseDTO(entity: DonationEntity): DonationResponseDTO {
    return {
      id: entity.id,
      campaignId: entity.campaignId,
      donorName: entity.donorName,
      isAnonymous: entity.isAnonymous,
      amount: entity.amount.amount,
      formattedAmount: entity.amount.formatRupiah(),
      paymentMethod: entity.paymentMethod,
      status: entity.status,
      paymentUrl: entity.paymentUrl ?? null,
      qrString: entity.qrString ?? null,
      expiresAt: entity.expiresAt ? entity.expiresAt.toISOString() : null,
      paidAt: entity.paidAt ? entity.paidAt.toISOString() : null,
    };
  },
};
