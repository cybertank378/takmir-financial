import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  BackendFundPayload,
  BackendFundSummaryPayload,
  FundResponseDTO,
  FundSummaryDTO,
} from "@/modules/funds/domain/dto/FundResponseDTO";
import {
  FundEntity,
  type FundRestrictionType,
} from "@/modules/funds/domain/entities/FundEntity";
import { Money } from "@/modules/journals/domain/value-objects/Money";

function normalizeRestrictionType(raw?: string): FundRestrictionType {
  if (
    raw === "RESTRICTED" ||
    raw === "TEMPORARILY_RESTRICTED" ||
    raw === "PERMANENTLY_RESTRICTED"
  ) {
    return "RESTRICTED";
  }
  return "UNRESTRICTED";
}

export const FundMapper = {
  toDomain(payload: BackendFundPayload): Result<FundEntity, AppError> {
    const moneyRes = Money.create(payload.balance ?? 0);
    if (moneyRes.isFailure) {
      return Result.fail(moneyRes.getError());
    }

    return Result.ok(
      FundEntity.create({
        id: payload.id,
        code: payload.code,
        name: payload.name,
        restrictionType: normalizeRestrictionType(
          payload.restrictionType ?? payload.restriction_type,
        ),
        balance: moneyRes.getValue(),
        isActive: payload.isActive ?? payload.is_active ?? true,
      }),
    );
  },

  toResponseDTO(entity: FundEntity): FundResponseDTO {
    return {
      id: entity.id,
      code: entity.code,
      name: entity.name,
      restrictionType: entity.restrictionType,
      balance: entity.balance.amount,
      formattedBalance: entity.balance.formatRupiah(),
      isActive: entity.isActive,
    };
  },

  toSummaryDTO(payload: BackendFundSummaryPayload): FundSummaryDTO {
    const unrestrictedBalance = Math.trunc(
      payload.unrestrictedBalance ?? payload.unrestricted_balance ?? 0,
    );
    const restrictedBalance = Math.trunc(
      payload.restrictedBalance ?? payload.restricted_balance ?? 0,
    );
    const totalBalance = Math.trunc(
      payload.totalBalance ??
        payload.total_balance ??
        unrestrictedBalance + restrictedBalance,
    );

    return {
      unrestrictedBalance,
      restrictedBalance,
      totalBalance,
      fundsCount: payload.fundsCount ?? payload.funds_count ?? 0,
    };
  },
};
