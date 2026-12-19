import type {
  AccountType,
  NormalBalance,
} from "@/modules/accounts/domain/entities/AccountEntity";

export interface AccountResponseDTO {
  id: string;
  fundId: string;
  parentId?: string | null;
  code: string;
  name: string;
  accountType: AccountType;
  normalBalance: NormalBalance;
  isSystem: boolean;
  isActive: boolean;
}

export interface BackendAccountPayload {
  id: string;
  fund_id?: string;
  fundId?: string;
  parent_id?: string | null;
  parentId?: string | null;
  code: string;
  name: string;
  account_type?: AccountType;
  accountType?: AccountType;
  normal_balance?: NormalBalance;
  normalBalance?: NormalBalance;
  is_system?: boolean;
  isSystem?: boolean;
  is_active?: boolean;
  isActive?: boolean;
}
