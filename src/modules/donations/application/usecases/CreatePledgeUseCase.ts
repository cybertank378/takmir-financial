import { Result } from "@/core/base/Result";
import { Money } from "@/core/domain/Money";
import type { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { CreatePledgeRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { PledgeResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { PledgeMapper } from "@/modules/donations/domain/mappers/PledgeMapper";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";

export interface CreatePledgeInput {
  readonly context: AuthorizationContext | null;
  readonly dto: CreatePledgeRequestDTO;
  readonly idempotencyKey?: string;
}

export class CreatePledgeUseCase {
  constructor(private readonly repository: IDonationRepository) {}

  public async execute(
    input: CreatePledgeInput,
  ): Promise<Result<PledgeResponseDTO, AppError>> {
    const auth = await DonationAuthorizationPolicy.canManageCampaign(
      input.context,
    );
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const moneyRes = Money.create(input.dto.amount);
    if (moneyRes.isFailure) {
      return Result.fail(moneyRes.getError());
    }

    if (moneyRes.getValue().amount <= 0) {
      return Result.fail(
        new DomainError("Nominal ikrar donasi rutin harus lebih dari Rp 0", {
          code: "ERR_INVALID_PLEDGE_AMOUNT",
        }),
      );
    }

    const created = await this.repository.createPledge(
      {
        ...input.dto,
        donorName: input.dto.donorName.trim(),
        donorContact: input.dto.donorContact?.trim() || null,
        amount: moneyRes.getValue().amount,
      },
      input.idempotencyKey,
    );
    if (created.isFailure) {
      return Result.fail(created.getError());
    }

    return Result.ok(PledgeMapper.toResponseDTO(created.getValue()));
  }
}
