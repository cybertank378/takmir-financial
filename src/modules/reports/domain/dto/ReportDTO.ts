import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";

export type ReportType = "friday" | "position" | "activity" | "ramadan";
export type ReportExportFormat = "csv" | "pdf";

export interface ReportPeriodQueryDTO {
  readonly startDate: string;
  readonly endDate: string;
  readonly fundId?: string;
}

export interface ReportExportQueryDTO extends ReportPeriodQueryDTO {
  readonly type: ReportType;
  readonly format: ReportExportFormat;
}

export interface FridayCashTransactionItemDTO {
  readonly date: string;
  readonly description: string;
  readonly fundName: string;
  readonly restrictionType: FundRestrictionType;
  readonly income: number;
  readonly expense: number;
}

export interface FridayCashFundSummaryDTO {
  readonly fundId: string;
  readonly fundCode: string;
  readonly fundName: string;
  readonly restrictionType: FundRestrictionType;
  readonly openingBalance: number;
  readonly totalIncome: number;
  readonly totalExpense: number;
  readonly closingBalance: number;
}

export interface FridayCashReportDTO {
  readonly startDate: string;
  readonly endDate: string;
  readonly totalOpeningBalance: number;
  readonly totalIncome: number;
  readonly totalExpense: number;
  readonly totalClosingBalance: number;
  readonly funds: readonly FridayCashFundSummaryDTO[];
  readonly transactions: readonly FridayCashTransactionItemDTO[];
}

export interface Isak35LineItemDTO {
  readonly accountCode: string;
  readonly accountName: string;
  readonly amount: number;
  readonly restrictionType?: FundRestrictionType;
}

export interface Isak35PositionReportDTO {
  readonly asOfDate: string;
  readonly assets: readonly Isak35LineItemDTO[];
  readonly liabilities: readonly Isak35LineItemDTO[];
  readonly netAssetsUnrestricted: readonly Isak35LineItemDTO[];
  readonly netAssetsRestricted: readonly Isak35LineItemDTO[];
  readonly totalAssets: number;
  readonly totalLiabilities: number;
  readonly totalNetAssetsUnrestricted: number;
  readonly totalNetAssetsRestricted: number;
  readonly totalNetAssets: number;
  readonly isBalanced: boolean;
}

export interface Isak35ActivityGroupDTO {
  readonly restrictionType: FundRestrictionType;
  readonly revenues: readonly Isak35LineItemDTO[];
  readonly expenses: readonly Isak35LineItemDTO[];
  readonly totalRevenue: number;
  readonly totalExpense: number;
  readonly netChange: number;
}

export interface Isak35ActivityReportDTO {
  readonly startDate: string;
  readonly endDate: string;
  readonly unrestricted: Isak35ActivityGroupDTO;
  readonly restricted: Isak35ActivityGroupDTO;
  readonly totalRevenue: number;
  readonly totalExpense: number;
  readonly totalNetChange: number;
}

export interface RamadanDailyTransactionDTO {
  readonly id: string;
  readonly description: string;
  readonly fundName: string;
  readonly type: "INCOME" | "EXPENSE";
  readonly amount: number;
}

export interface RamadanDailyReportDTO {
  readonly gregorianDate: string;
  readonly hijriDateFormatted: string;
  readonly isRamadan: boolean;
  readonly ramadanDay: number;
  readonly hijriOffset: number;
  readonly totalIncome: number;
  readonly totalExpense: number;
  readonly netBalance: number;
  readonly transactions: readonly RamadanDailyTransactionDTO[];
}
