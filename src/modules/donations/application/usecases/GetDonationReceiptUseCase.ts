import { Result } from "@/core/base/Result";
import { Money } from "@/core/domain/Money";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { DonationReceiptResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";

export interface GetDonationReceiptInput {
  readonly context: AuthorizationContext | null;
  readonly donationId: string;
}

export class GetDonationReceiptUseCase {
  constructor(private readonly repository: IDonationRepository) {}

  public async execute(
    input: GetDonationReceiptInput,
  ): Promise<Result<DonationReceiptResponseDTO, AppError>> {
    const auth = await DonationAuthorizationPolicy.canReadDonations(
      input.context,
    );
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const receiptRes = await this.repository.getDonationReceipt(
      input.donationId,
    );
    if (receiptRes.isFailure) {
      return Result.fail(receiptRes.getError());
    }

    const receipt = receiptRes.getValue();
    if (!receipt) {
      return Result.fail(
        new AppError("Kwitansi donasi tidak ditemukan atau belum lunas", {
          code: "ERR_DONATION_RECEIPT_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    const moneyRes = Money.create(receipt.amount);
    if (moneyRes.isFailure) {
      return Result.fail(moneyRes.getError());
    }

    return Result.ok({
      ...receipt,
      amount: moneyRes.getValue().amount,
      formattedAmount: moneyRes.getValue().formatRupiah(),
      donorName: receipt.isAnonymous ? "Hamba Allah" : receipt.donorName,
    });
  }
}
