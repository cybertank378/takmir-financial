import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";
import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";

export interface PaginateFundsQueryDTO extends PaginationQueryDTO {
  restrictionType?: FundRestrictionType;
  isActive?: boolean;
}
