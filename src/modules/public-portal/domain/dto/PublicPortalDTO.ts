import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";
import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";

export interface PublicFundBalanceDTO {
  readonly fundCode: string;
  readonly fundName: string;
  readonly restrictionType: FundRestrictionType;
  readonly balance: number;
  readonly formattedBalance: string;
}

export interface PublicRecentTransactionDTO {
  readonly date: string;
  readonly description: string;
  readonly fundName: string;
  readonly restrictionType: FundRestrictionType;
  readonly type: "INCOME" | "EXPENSE";
  readonly amount: number;
  readonly formattedAmount: string;
}

export interface PublicActiveCampaignDTO {
  readonly slug: string;
  readonly title: string;
  readonly targetAmount: number;
  readonly collectedAmount: number;
  readonly progressPercentage: number;
  readonly qrisPayload: string | null;
}

export interface PublicDashboardDTO {
  readonly mosqueName: string;
  readonly mosqueSlug: string;
  readonly mosqueAddress: string | null;
  readonly totalUnrestrictedBalance: number;
  readonly formattedUnrestrictedBalance: string;
  readonly totalRestrictedBalance: number;
  readonly formattedRestrictedBalance: string;
  readonly totalBalance: number;
  readonly formattedTotalBalance: string;
  readonly weeklyIncome: number;
  readonly formattedWeeklyIncome: string;
  readonly weeklyExpense: number;
  readonly formattedWeeklyExpense: string;
  readonly funds: readonly PublicFundBalanceDTO[];
  readonly recentTransactions: readonly PublicRecentTransactionDTO[];
  readonly activeCampaigns: readonly PublicActiveCampaignDTO[];
  readonly updatedAt: string;
}

export type PublicTvSummaryDTO = PublicDashboardDTO;

export interface PublicMosqueDirectoryDTO {
  readonly slug: string;
  readonly name: string;
  readonly address: string | null;
  readonly regionCode: string | null;
}

export interface PaginatePublicDirectoryQueryDTO extends PaginationQueryDTO {
  regionCode?: string;
}
