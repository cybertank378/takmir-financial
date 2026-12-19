import { Result } from "@/core/base/Result";
import { Money } from "@/core/domain/Money";
import type { AppError } from "@/core/errors/AppError";
import { ValidationError } from "@/core/errors/ValidationError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { GetDonorAnnualSummaryQueryDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { DonorAnnualSummaryResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";

export interface GetDonorAnnualSummaryInput {
  readonly context: AuthorizationContext | null;
  readonly query: GetDonorAnnualSummaryQueryDTO;
}

export class GetDonorAnnualSummaryUseCase {
  constructor(private readonly repository: IDonationRepository) {}

  public async execute(
    input: GetDonorAnnualSummaryInput,
  ): Promise<Result<DonorAnnualSummaryResponseDTO, AppError>> {
    const auth = await DonationAuthorizationPolicy.canReadDonations(
      input.context,
    );
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    if (!input.query.donorName || input.query.donorName.trim().length < 2) {
      return Result.fail(
        new ValidationError("Nama donatur minimal 2 karakter", [
          { field: "donorName", message: "Nama donatur wajib diisi" },
        ]),
      );
    }

    if (
      !Number.isInteger(input.query.year) ||
      input.query.year < 2000 ||
      input.query.year > 2100
    ) {
      return Result.fail(
        new ValidationError("Tahun ringkasan donasi tidak valid", [
          { field: "year", message: "Tahun harus antara 2000 hingga 2100" },
        ]),
      );
    }

    const summaryRes = await this.repository.getDonorAnnualSummary({
      donorName: input.query.donorName.trim(),
      year: input.query.year,
    });
    if (summaryRes.isFailure) {
      return Result.fail(summaryRes.getError());
    }

    const summary = summaryRes.getValue();
    let totalMoney = Money.zero();
    for (const item of summary.items) {
      const m = Money.create(item.amount);
      if (m.isFailure) {
        return Result.fail(m.getError());
      }
      totalMoney = totalMoney.add(m.getValue());
    }

    return Result.ok({
      ...summary,
      totalDonationsCount: summary.items.length,
      totalAmount: totalMoney.amount,
      formattedTotalAmount: totalMoney.formatRupiah(),
    });
  }
}
