export interface SeedCoaReference {
  readonly code: string;
  readonly name: string;
  readonly accountType:
    | "ASSET"
    | "LIABILITY"
    | "NET_ASSET"
    | "REVENUE"
    | "EXPENSE";
  readonly normalBalance: "DEBIT" | "CREDIT";
  readonly restrictionType: "UNRESTRICTED" | "RESTRICTED";
}

export const COA_REFERENCE_DATA: readonly SeedCoaReference[] = [
  {
    code: "1101",
    name: "Kas Tunai Operasional Masjid",
    accountType: "ASSET",
    normalBalance: "DEBIT",
    restrictionType: "UNRESTRICTED",
  },
  {
    code: "1102",
    name: "Bank Syariah Operasional",
    accountType: "ASSET",
    normalBalance: "DEBIT",
    restrictionType: "UNRESTRICTED",
  },
  {
    code: "1201",
    name: "Bank Syariah Dana Pembangunan",
    accountType: "ASSET",
    normalBalance: "DEBIT",
    restrictionType: "RESTRICTED",
  },
  {
    code: "2101",
    name: "Utang Beban Operasional",
    accountType: "LIABILITY",
    normalBalance: "CREDIT",
    restrictionType: "UNRESTRICTED",
  },
  {
    code: "3101",
    name: "Aset Neto Tanpa Pembatasan",
    accountType: "NET_ASSET",
    normalBalance: "CREDIT",
    restrictionType: "UNRESTRICTED",
  },
  {
    code: "3201",
    name: "Aset Neto Dengan Pembatasan",
    accountType: "NET_ASSET",
    normalBalance: "CREDIT",
    restrictionType: "RESTRICTED",
  },
  {
    code: "4101",
    name: "Pendapatan Infak Kotak Amal Jumat",
    accountType: "REVENUE",
    normalBalance: "CREDIT",
    restrictionType: "UNRESTRICTED",
  },
  {
    code: "4201",
    name: "Pendapatan Donasi Pembangunan & Wakaf",
    accountType: "REVENUE",
    normalBalance: "CREDIT",
    restrictionType: "RESTRICTED",
  },
  {
    code: "5101",
    name: "Beban Listrik, Air, & Kebersihan",
    accountType: "EXPENSE",
    normalBalance: "DEBIT",
    restrictionType: "UNRESTRICTED",
  },
  {
    code: "5201",
    name: "Beban Material & Renovasi Masjid",
    accountType: "EXPENSE",
    normalBalance: "DEBIT",
    restrictionType: "RESTRICTED",
  },
];
