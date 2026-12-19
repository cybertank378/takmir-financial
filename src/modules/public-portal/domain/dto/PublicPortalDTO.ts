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

export type PrayerScheduleSource =
  | "SIHAT_KEMENAG_OFFICIAL"
  | "BIMAS_ISLAM_KEMENAG"
  | "HISAB_KEMENAG_LOCAL";

export interface HijriDateDTO {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly monthName: string;
  readonly formatted: string;
  readonly isRamadan: boolean;
  readonly ramadanDay: number;
}

export interface PrayerTimesDTO {
  readonly date: string;
  readonly timezone: string;
  readonly regionName: string;
  readonly scheduleSource: PrayerScheduleSource;
  readonly imsak: string;
  readonly subuh: string;
  readonly terbit: string;
  readonly dhuha: string;
  readonly dzuhur: string;
  readonly ashar: string;
  readonly maghrib: string;
  readonly isya: string;
}

export interface PublicPrayerScheduleResponseDTO {
  readonly hijriDate: HijriDateDTO;
  readonly prayerTimes: PrayerTimesDTO;
  readonly gregorianDate: string;
  readonly dayNameId: string;
}

export type PublicPrayerTimesDTO = PrayerTimesDTO;
export type PublicHijriDateDTO = HijriDateDTO;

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
  readonly hijriDate: HijriDateDTO | null;
  readonly prayerTimes: PrayerTimesDTO | null;
  readonly displayMode?: string;
  readonly gregorianDate?: string | null;
  readonly dayNameId?: string | null;
  readonly updatedAt: string;
}

export type PublicTvSummaryDTO = PublicDashboardDTO;

export interface PublicMosqueDirectoryDTO {
  readonly slug: string;
  readonly name: string;
  readonly address: string | null;
  readonly regionCode: string | null;
  readonly ltmnuCode?: string | null;
  readonly mosqueType?: "MASJID" | "MUSHOLLA" | string | null;
  readonly districtName?: string | null;
  readonly subDistrictName?: string | null;
  readonly typology?: string | null;
  readonly capacity?: number | null;
  readonly verificationStatus?: string | null;
  readonly publicationStatus?: string | null;
  readonly verifiedAt?: string | null;
  readonly publishedAt?: string | null;
  readonly ltmnuTier?: "T1" | "T2" | "T3";
  readonly qrEligible?: boolean;
  readonly publicProfileUrl?: string | null;
}

export interface PaginatePublicDirectoryQueryDTO extends PaginationQueryDTO {
  regionCode?: string;
  mosqueType?: string;
  district?: string;
}
