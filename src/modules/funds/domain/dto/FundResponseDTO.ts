import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";

export interface FundResponseDTO {
  id: string;
  code: string;
  name: string;
  restrictionType: FundRestrictionType;
  balance: number;
  formattedBalance: string;
  isActive: boolean;
}

export interface FundSummaryDTO {
  unrestrictedBalance: number;
  restrictedBalance: number;
  totalBalance: number;
  fundsCount: number;
}

export interface BackendFundPayload {
  id: string;
  code: string;
  name: string;
  restriction_type?: string;
  restrictionType?: string;
  balance?: number;
  is_active?: boolean;
  isActive?: boolean;
}

export interface BackendFundSummaryPayload {
  unrestricted_balance?: number;
  unrestrictedBalance?: number;
  restricted_balance?: number;
  restrictedBalance?: number;
  total_balance?: number;
  totalBalance?: number;
  funds_count?: number;
  fundsCount?: number;
}
