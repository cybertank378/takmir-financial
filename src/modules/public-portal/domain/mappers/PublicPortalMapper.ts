import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";
import type {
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

export interface BackendPublicTvPayload {
  mosque_name?: string;
  mosqueName?: string;
  mosque_slug?: string;
  mosqueSlug?: string;
  mosque_address?: string | null;
  mosqueAddress?: string | null;
  total_unrestricted_balance?: number;
  totalUnrestrictedBalance?: number;
  total_restricted_balance?: number;
  totalRestrictedBalance?: number;
  weekly_income?: number;
  weeklyIncome?: number;
  weekly_expense?: number;
  weeklyExpense?: number;
  updated_at?: string;
  updatedAt?: string;
  funds?: Array<{
    fund_code?: string;
    fundCode?: string;
    fund_name?: string;
    fundName?: string;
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

export const PublicPortalMapper = {
  toDashboardDTO(
    slug: string,
    raw: BackendPublicTvPayload,
  ): PublicDashboardDTO {
    const clean = PublicFieldSanitizer.sanitize(raw);
    const unrestricted = Math.max(
      0,
      Math.trunc(
        clean.total_unrestricted_balance ?? clean.totalUnrestrictedBalance ?? 0,
      ),
    );
    const restricted = Math.max(
      0,
      Math.trunc(
        clean.total_restricted_balance ?? clean.totalRestrictedBalance ?? 0,
      ),
    );
    const total = unrestricted + restricted;
    const weeklyIncome = Math.max(
      0,
      Math.trunc(clean.weekly_income ?? clean.weeklyIncome ?? 0),
    );
    const weeklyExpense = Math.max(
      0,
      Math.trunc(clean.weekly_expense ?? clean.weeklyExpense ?? 0),
    );

    const funds: PublicFundBalanceDTO[] = (clean.funds ?? []).map((item) => {
      const bal = Math.max(0, Math.trunc(item.balance ?? 0));
      return {
        fundCode: item.fund_code ?? item.fundCode ?? "FND",
        fundName: item.fund_name ?? item.fundName ?? "Pos Dana",
        restrictionType:
          item.restriction_type ?? item.restrictionType ?? "UNRESTRICTED",
        balance: bal,
        formattedBalance: formatRupiah(bal),
      };
    });

    const recentTransactions: PublicRecentTransactionDTO[] = (
      clean.recent_transactions ?? []
    ).map((tx) => {
      const amount = Math.max(0, Math.trunc(tx.amount ?? 0));
      return {
        date: tx.date ?? "",
        description: tx.description ?? "",
        fundName: tx.fund_name ?? tx.fundName ?? "Kas Masjid",
        restrictionType:
          tx.restriction_type ?? tx.restrictionType ?? "UNRESTRICTED",
        type: tx.type ?? "INCOME",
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

    return {
      mosqueName: clean.mosque_name ?? clean.mosqueName ?? slug,
      mosqueSlug: clean.mosque_slug ?? clean.mosqueSlug ?? slug,
      mosqueAddress: clean.mosque_address ?? clean.mosqueAddress ?? null,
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
      updatedAt:
        clean.updated_at ?? clean.updatedAt ?? new Date().toISOString(),
    };
  },

  toDirectoryDTO(row: {
    slug: string;
    name: string;
    address: string | null;
    regionCode: string | null;
  }): PublicMosqueDirectoryDTO {
    return PublicFieldSanitizer.sanitize({
      slug: row.slug,
      name: row.name,
      address: row.address,
      regionCode: row.regionCode,
    });
  },
};
