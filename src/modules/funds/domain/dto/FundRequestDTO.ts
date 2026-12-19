import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";
import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";

export interface PaginateFundsQueryDTO extends PaginationQueryDTO {
  restrictionType?: FundRestrictionType;
  isActive?: boolean;
}

export interface CreateFundRequestDTO {
  code: string;
  name: string;
  restrictionType: FundRestrictionType;
}

export interface UpdateFundRequestDTO {
  name?: string;
  restrictionType?: FundRestrictionType;
  isActive?: boolean;
}
