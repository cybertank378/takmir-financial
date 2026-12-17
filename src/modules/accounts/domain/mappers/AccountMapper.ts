import type {
  AccountResponseDTO,
  BackendAccountPayload,
} from "@/modules/accounts/domain/dto/AccountResponseDTO";
import { AccountEntity } from "@/modules/accounts/domain/entities/AccountEntity";

export const AccountMapper = {
  toDomain(payload: BackendAccountPayload): AccountEntity {
    const accountType = payload.accountType ?? payload.account_type ?? "ASSET";
    const defaultNormal =
      accountType === "ASSET" || accountType === "EXPENSE" ? "DEBIT" : "CREDIT";

    return AccountEntity.create({
      id: payload.id,
      fundId: payload.fundId ?? payload.fund_id ?? "",
      parentId: payload.parentId ?? payload.parent_id ?? null,
      code: payload.code,
      name: payload.name,
      accountType,
      normalBalance:
        payload.normalBalance ?? payload.normal_balance ?? defaultNormal,
      isSystem: payload.isSystem ?? payload.is_system ?? false,
      isActive: payload.isActive ?? payload.is_active ?? true,
    });
  },

  toResponseDTO(entity: AccountEntity): AccountResponseDTO {
    return {
      id: entity.id,
      fundId: entity.fundId,
      parentId: entity.parentId ?? null,
      code: entity.code,
      name: entity.name,
      accountType: entity.accountType,
      normalBalance: entity.normalBalance,
      isSystem: entity.isSystem,
      isActive: entity.isActive,
    };
  },
};
