import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { DonationResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { DonationMapper } from "@/modules/donations/domain/mappers/DonationMapper";

export interface GetDonationStatusInput {
  id: string;
}

export class GetDonationStatusUseCase extends BaseUseCase<
  GetDonationStatusInput,
  DonationResponseDTO
> {
  constructor(private readonly donationRepository: IDonationRepository) {
    super();
  }

  public async execute(
    input: GetDonationStatusInput,
  ): Promise<Result<DonationResponseDTO, AppError>> {
    const res = await this.donationRepository.getDonationById(input.id);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const entity = res.getValue();
    if (!entity) {
      return Result.fail(
        new AppError("Transaksi donasi tidak ditemukan", {
          code: "ERR_DONATION_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    return Result.ok(DonationMapper.toResponseDTO(entity));
  }
}
