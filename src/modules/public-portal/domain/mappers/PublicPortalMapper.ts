import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";
import {
  buildTakmirDigitalPublicProfileUrl,
  isMosqueQrEligible,
  type LtmnuRegistrationTier,
  parseLtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import type {
  HijriDateDTO,
  PrayerScheduleSource,
  PrayerTimesDTO,
  PublicActiveCampaignDTO,
  PublicDashboardDTO,
  PublicFundBalanceDTO,
  PublicMosqueDirectoryDTO,
  PublicRecentTransactionDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { PublicFieldSanitizer } from "@/modules/public-portal/domain/sanitizers/PublicFieldSanitizer";

function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.trunc(amount) : 0;
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.max(0, safe))}`;
}

function normalizeScheduleSource(raw?: string): PrayerScheduleSource {
  const upper = raw?.trim().toUpperCase() ?? "";
  if (upper === "SIHAT_KEMENAG_OFFICIAL") return "SIHAT_KEMENAG_OFFICIAL";
  if (upper === "BIMAS_ISLAM_KEMENAG") return "BIMAS_ISLAM_KEMENAG";
  return "HISAB_KEMENAG_LOCAL";
}

export interface BackendHijriDatePayload {
  year?: number;
  month?: number;
  day?: number;
  month_name?: string;
  monthName?: string;
  formatted?: string;
  is_ramadan?: boolean;
  isRamadan?: boolean;
  ramadan_day?: number;
  ramadanDay?: number;
}

export interface BackendPrayerTimesPayload {
  date?: string;
  timezone?: string;
  region_name?: string;
  regionName?: string;
  schedule_source?: string;
  scheduleSource?: string;
  method?: string;
  imsak?: string;
  subuh?: string;
  terbit?: string;
  syuruq?: string;
  dhuha?: string;
  dzuhur?: string;
  ashar?: string;
  maghrib?: string;
  isya?: string;
}

export interface BackendPublicTvPayload {
  slug?: string;
  mosque_name?: string;
  mosqueName?: string;
  mosque_slug?: string;
  mosqueSlug?: string;
  mosque_address?: string | null;
  mosqueAddress?: string | null;
  address?: string | null;
  display_mode?: string;
  displayMode?: string;
  total_unrestricted?: number;
  total_unrestricted_balance?: number;
  totalUnrestrictedBalance?: number;
  total_restricted?: number;
  total_restricted_balance?: number;
  totalRestrictedBalance?: number;
  total_balance?: number;
  weekly_income?: number;
  weeklyIncome?: number;
  weekly_expense?: number;
  weeklyExpense?: number;
  gregorian_date?: string;
  day_name_id?: string;
  updated_at?: string;
  updatedAt?: string;
  hijri_date?: BackendHijriDatePayload | null;
  hijriDate?: BackendHijriDatePayload | null;
  prayer_times?: BackendPrayerTimesPayload | null;
  prayerTimes?: BackendPrayerTimesPayload | null;
  weekly_friday_report?: {
    total_inflow?: number;
    total_outflow?: number;
    closing_balance?: number;
    transactions?: Array<{
      date?: string;
      transaction_date?: string;
      description?: string;
      fund_name?: string;
      fundName?: string;
      restriction_type?: FundRestrictionType;
      restrictionType?: FundRestrictionType;
      type?: "INCOME" | "EXPENSE";
      direction?: "IN" | "OUT" | "INCOME" | "EXPENSE";
      inflow?: number;
      outflow?: number;
      amount?: number;
    }>;
  } | null;
  funds?: Array<{
    fund_code?: string;
    fundCode?: string;
    code?: string;
    fund_name?: string;
    fundName?: string;
    name?: string;
    restriction_type?: FundRestrictionType;
    restrictionType?: FundRestrictionType;
    balance?: number;
  }>;
  recent_transactions?: Array<{
    date?: string;
    description?: string;
    fund_name?: string;
    fundName?: string;
    restriction_type?: FundRestrictionType;
    restrictionType?: FundRestrictionType;
    type?: "INCOME" | "EXPENSE";
    amount?: number;
  }>;
  active_campaigns?: Array<{
    slug?: string;
    title?: string;
    target_amount?: number;
    targetAmount?: number;
    collected_amount?: number;
    collectedAmount?: number;
    qris_payload?: string | null;
    qrisPayload?: string | null;
  }>;
}

export function mapHijriDate(
  raw?: BackendHijriDatePayload | null,
): HijriDateDTO | null {
  if (!raw || !raw.formatted) {
    return null;
  }
  return {
    year: Math.max(0, Math.trunc(raw.year ?? 0)),
    month: Math.max(0, Math.trunc(raw.month ?? 0)),
    day: Math.max(0, Math.trunc(raw.day ?? 0)),
    monthName: raw.month_name ?? raw.monthName ?? "",
    formatted: raw.formatted,
    isRamadan: Boolean(raw.is_ramadan ?? raw.isRamadan),
    ramadanDay: Math.max(0, Math.trunc(raw.ramadan_day ?? raw.ramadanDay ?? 0)),
  };
}

export function mapPrayerTimes(
  raw?: BackendPrayerTimesPayload | null,
  fallbackRegion = "Kota Tangerang",
): PrayerTimesDTO | null {
  if (!raw) {
    return null;
  }
  return {
    date: raw.date ?? new Date().toISOString().slice(0, 10),
    timezone: raw.timezone ?? "Asia/Jakarta",
    regionName: raw.region_name ?? raw.regionName ?? fallbackRegion,
    scheduleSource: normalizeScheduleSource(
      raw.schedule_source ?? raw.scheduleSource ?? raw.method,
    ),
    imsak: raw.imsak ?? "04:02",
    subuh: raw.subuh ?? "04:12",
    terbit: raw.terbit ?? raw.syuruq ?? "05:32",
    dhuha: raw.dhuha ?? "06:00",
    dzuhur: raw.dzuhur ?? "11:52",
    ashar: raw.ashar ?? "15:19",
    maghrib: raw.maghrib ?? "18:06",
    isya: raw.isya ?? "19:22",
  };
}

export const PublicPortalMapper = {
  toDashboardDTO(
    slug: string,
    raw: BackendPublicTvPayload,
  ): PublicDashboardDTO {
    const clean = PublicFieldSanitizer.sanitize(raw);
    const unrestricted = Math.max(
      0,
      Math.trunc(
        clean.total_unrestricted ??
          clean.total_unrestricted_balance ??
          clean.totalUnrestrictedBalance ??
          0,
      ),
    );
    const restricted = Math.max(
      0,
      Math.trunc(
        clean.total_restricted ??
          clean.total_restricted_balance ??
          clean.totalRestrictedBalance ??
          0,
      ),
    );
    const computedTotal = unrestricted + restricted;
    const total = Math.max(
      0,
      Math.trunc(
        clean.total_balance ??
          (computedTotal > 0
            ? computedTotal
            : (clean.weekly_friday_report?.closing_balance ?? 0)),
      ),
    );
    const weeklyIncome = Math.max(
      0,
      Math.trunc(
        clean.weekly_friday_report?.total_inflow ??
          clean.weekly_income ??
          clean.weeklyIncome ??
          0,
      ),
    );
    const weeklyExpense = Math.max(
      0,
      Math.trunc(
        clean.weekly_friday_report?.total_outflow ??
          clean.weekly_expense ??
          clean.weeklyExpense ??
          0,
      ),
    );

    const funds: PublicFundBalanceDTO[] = (clean.funds ?? []).map((item) => {
      const bal = Math.max(0, Math.trunc(item.balance ?? 0));
      return {
        fundCode: item.fund_code ?? item.fundCode ?? item.code ?? "FND",
        fundName: item.fund_name ?? item.fundName ?? item.name ?? "Pos Dana",
        restrictionType:
          item.restriction_type ?? item.restrictionType ?? "UNRESTRICTED",
        balance: bal,
        formattedBalance: formatRupiah(bal),
      };
    });

    const rawTransactions =
      clean.recent_transactions && clean.recent_transactions.length > 0
        ? clean.recent_transactions
        : (clean.weekly_friday_report?.transactions ?? []);

    const recentTransactions: PublicRecentTransactionDTO[] =
      rawTransactions.map((tx) => {
        const inflow =
          "inflow" in tx && typeof tx.inflow === "number" ? tx.inflow : 0;
        const outflow =
          "outflow" in tx && typeof tx.outflow === "number" ? tx.outflow : 0;
        const hasFlowFields = inflow > 0 || outflow > 0;
        const rawDir =
          "direction" in tx && tx.direction ? tx.direction : tx.type;

        const resolvedType: "INCOME" | "EXPENSE" = hasFlowFields
          ? inflow > 0
            ? "INCOME"
            : "EXPENSE"
          : rawDir === "OUT" || rawDir === "EXPENSE"
            ? "EXPENSE"
            : "INCOME";

        const amount = Math.max(
          0,
          Math.trunc(
            hasFlowFields ? (inflow > 0 ? inflow : outflow) : (tx.amount ?? 0),
          ),
        );

        const resolvedDate: string =
          tx.date ??
          ("transaction_date" in tx && typeof tx.transaction_date === "string"
            ? tx.transaction_date
            : "");

        return {
          date: resolvedDate,
          description: tx.description ?? "",
          fundName: tx.fund_name ?? tx.fundName ?? "Kas Masjid",
          restrictionType:
            tx.restriction_type ?? tx.restrictionType ?? "UNRESTRICTED",
          type: resolvedType,
          amount,
          formattedAmount: formatRupiah(amount),
        };
      });

    const activeCampaigns: PublicActiveCampaignDTO[] = (
      clean.active_campaigns ?? []
    ).map((camp) => {
      const target = Math.max(
        0,
        Math.trunc(camp.target_amount ?? camp.targetAmount ?? 0),
      );
      const collected = Math.max(
        0,
        Math.trunc(camp.collected_amount ?? camp.collectedAmount ?? 0),
      );
      const pct =
        target > 0
          ? Math.min(100, Math.round((collected / target) * 1000) / 10)
          : 0;
      return {
        slug: camp.slug ?? "",
        title: camp.title ?? "Program Donasi",
        targetAmount: target,
        collectedAmount: collected,
        progressPercentage: pct,
        qrisPayload: camp.qris_payload ?? camp.qrisPayload ?? null,
      };
    });

    const hijriDate = mapHijriDate(clean.hijri_date ?? clean.hijriDate);
    const prayerTimes = mapPrayerTimes(clean.prayer_times ?? clean.prayerTimes);

    return {
      mosqueName: clean.mosque_name ?? clean.mosqueName ?? slug,
      mosqueSlug: clean.mosque_slug ?? clean.mosqueSlug ?? clean.slug ?? slug,
      mosqueAddress:
        clean.mosque_address ?? clean.mosqueAddress ?? clean.address ?? null,
      totalUnrestrictedBalance: unrestricted,
      formattedUnrestrictedBalance: formatRupiah(unrestricted),
      totalRestrictedBalance: restricted,
      formattedRestrictedBalance: formatRupiah(restricted),
      totalBalance: total,
      formattedTotalBalance: formatRupiah(total),
      weeklyIncome,
      formattedWeeklyIncome: formatRupiah(weeklyIncome),
      weeklyExpense,
      formattedWeeklyExpense: formatRupiah(weeklyExpense),
      funds,
      recentTransactions,
      activeCampaigns,
      hijriDate,
      prayerTimes,
      displayMode: clean.display_mode ?? clean.displayMode,
      gregorianDate: clean.gregorian_date ?? null,
      dayNameId: clean.day_name_id ?? null,
      updatedAt:
        clean.updated_at ?? clean.updatedAt ?? new Date().toISOString(),
    };
  },

  toDirectoryDTO(row: {
    slug?: string | null;
    name?: string | null;
    mosque_name?: string | null;
    mosqueName?: string | null;
    address?: string | null;
    full_address?: string | null;
    fullAddress?: string | null;
    regionCode?: string | null;
    region_code?: string | null;
    region?: string | null;
    ltmnuCode?: string | null;
    ltmnu_code?: string | null;
    mosqueCode?: string | null;
    mosque_code?: string | null;
    mosqueType?: string | null;
    mosque_type?: string | null;
    districtName?: string | null;
    district_name?: string | null;
    subDistrictName?: string | null;
    sub_district_name?: string | null;
    typology?: string | null;
    capacity?: number | null;
    verificationStatus?: string | null;
    verification_status?: string | null;
    publicationStatus?: string | null;
    publication_status?: string | null;
    verifiedAt?: string | null;
    verified_at?: string | null;
    publishedAt?: string | null;
    published_at?: string | null;
    ltmnuTier?: LtmnuRegistrationTier;
    ltmnu_tier?: LtmnuRegistrationTier;
    qrEligible?: boolean;
    qr_eligible?: boolean;
    publicProfileUrl?: string | null;
    public_profile_url?: string | null;
  }): PublicMosqueDirectoryDTO {
    const rawType = (row.mosque_type ?? row.mosqueType)?.trim().toUpperCase();
    const mosqueType =
      rawType === "MUSHOLLA"
        ? "MUSHOLLA"
        : rawType === "MASJID"
          ? "MASJID"
          : (rawType ?? null);
    const ltmnuCode =
      row.ltmnu_code ??
      row.ltmnuCode ??
      row.mosque_code ??
      row.mosqueCode ??
      null;
    const verificationStatus =
      row.verification_status ?? row.verificationStatus ?? null;
    const publicationStatus =
      row.publication_status ?? row.publicationStatus ?? null;
    const ltmnuTier =
      row.ltmnu_tier ??
      row.ltmnuTier ??
      parseLtmnuRegistrationTier(
        ltmnuCode,
        verificationStatus,
        publicationStatus,
      );
    const qrEligible =
      typeof (row.qr_eligible ?? row.qrEligible) === "boolean"
        ? Boolean(row.qr_eligible ?? row.qrEligible)
        : isMosqueQrEligible(verificationStatus, ltmnuCode);
    const publicProfileUrl = buildTakmirDigitalPublicProfileUrl(
      ltmnuCode,
      row.public_profile_url ?? row.publicProfileUrl,
    );

    return PublicFieldSanitizer.sanitize({
      slug: row.slug ?? "",
      name: row.mosque_name ?? row.mosqueName ?? row.name ?? "Masjid",
      address: row.full_address ?? row.fullAddress ?? row.address ?? null,
      regionCode: row.regionCode ?? row.region_code ?? row.region ?? null,
      ltmnuCode,
      mosqueType,
      districtName: row.district_name ?? row.districtName ?? null,
      subDistrictName: row.sub_district_name ?? row.subDistrictName ?? null,
      typology: row.typology ?? null,
      capacity: typeof row.capacity === "number" ? row.capacity : null,
      verificationStatus,
      publicationStatus,
      verifiedAt: row.verified_at ?? row.verifiedAt ?? null,
      publishedAt: row.published_at ?? row.publishedAt ?? null,
      ltmnuTier,
      qrEligible,
      publicProfileUrl,
    });
  },
};
