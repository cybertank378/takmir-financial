export enum UserRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN_LTMNU = "ADMIN_LTMNU",
  KETUA_DKM = "KETUA_DKM",
  BENDAHARA = "BENDAHARA",
  PENGAWAS = "PENGAWAS",
  PENGURUS_MASJID = "PENGURUS_MASJID",
  JAMAAH = "JAMAAH",
}

export const PLATFORM_ADMIN_ROLES: ReadonlySet<string> = new Set([
  UserRole.SUPER_ADMIN,
  UserRole.ADMIN_LTMNU,
]);

export function isPlatformAdminRole(role?: string | null): boolean {
  if (!role) {
    return false;
  }
  return PLATFORM_ADMIN_ROLES.has(role.trim().toUpperCase());
}

export enum FundRestrictionType {
  UNRESTRICTED = "UNRESTRICTED",
  TEMPORARILY_RESTRICTED = "TEMPORARILY_RESTRICTED",
  PERMANENTLY_RESTRICTED = "PERMANENTLY_RESTRICTED",
}

export enum JournalStatus {
  DRAFT = "DRAFT",
  PENDING_APPROVAL = "PENDING_APPROVAL",
  POSTED = "POSTED",
  REVERSED = "REVERSED",
  REJECTED = "REJECTED",
}

export enum AccountCategory {
  ASSET = "ASSET",
  LIABILITY = "LIABILITY",
  NET_ASSET = "NET_ASSET",
  REVENUE = "REVENUE",
  EXPENSE = "EXPENSE",
}
