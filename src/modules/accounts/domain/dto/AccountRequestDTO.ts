import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";
import type {
  AccountType,
  NormalBalance,
} from "@/modules/accounts/domain/entities/AccountEntity";

export interface PaginateAccountsQueryDTO extends PaginationQueryDTO {
  fundId?: string;
  accountType?: AccountType;
  isActive?: boolean;
}

export interface CreateAccountRequestDTO {
  fundId: string;
  parentId?: string | null;
  code: string;
  name: string;
  accountType: AccountType;
  normalBalance: NormalBalance;
}
