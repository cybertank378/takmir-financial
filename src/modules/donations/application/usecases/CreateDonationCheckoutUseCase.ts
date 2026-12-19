import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { CreateDonationCheckoutRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { DonationResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { DonationMapper } from "@/modules/donations/domain/mappers/DonationMapper";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";
import { Money } from "@/modules/journals/domain/value-objects/Money";

export const MIN_DONATION_AMOUNT = 10_000;

export interface CreateDonationCheckoutInput {
  dto: CreateDonationCheckoutRequestDTO;
  idempotencyKey?: string;
}

export class CreateDonationCheckoutUseCase extends BaseUseCase<
  CreateDonationCheckoutInput,
  DonationResponseDTO
> {
  constructor(private readonly donationRepository: IDonationRepository) {
    super();
  }

  public async execute(
    input: CreateDonationCheckoutInput,
  ): Promise<Result<DonationResponseDTO, AppError>> {
    const auth = DonationAuthorizationPolicy.canCheckoutPublic();
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const amountMoney = Money.create(input.dto.amount);
    if (amountMoney.isFailure) {
      return Result.fail(amountMoney.getError());
    }

    if (amountMoney.getValue().amount < MIN_DONATION_AMOUNT) {
      return Result.fail(
        new DomainError(
          `Nominal donasi minimal Rp ${new Intl.NumberFormat("id-ID").format(MIN_DONATION_AMOUNT)}`,
          { code: "ERR_MIN_DONATION_AMOUNT" },
        ),
      );
    }

    const created = await this.donationRepository.createDonationCheckout(
      input.dto,
      input.idempotencyKey,
    );
    if (created.isFailure) {
      return Result.fail(created.getError());
    }

    return Result.ok(DonationMapper.toResponseDTO(created.getValue()));
  }
}
