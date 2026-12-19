import { UserRole } from "@/libs/enums";
import { type Permission, Permissions } from "./Permissions";

export type RbacRole =
  | "SUPER_ADMIN"
  | "ADMIN_LTMNU"
  | "OWNER"
  | "TREASURER"
  | "AUDITOR"
  | "STAFF";

export const PLATFORM_ROLES = ["SUPER_ADMIN", "ADMIN_LTMNU"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

export const TENANT_ROLES = ["OWNER", "TREASURER", "AUDITOR", "STAFF"] as const;
export type TenantRole = (typeof TENANT_ROLES)[number];

const PLATFORM_ROLE_SET: ReadonlySet<string> = new Set(PLATFORM_ROLES);
const TENANT_ROLE_SET: ReadonlySet<string> = new Set([
  ...TENANT_ROLES,
  UserRole.KETUA_DKM,
  UserRole.BENDAHARA,
  UserRole.PENGAWAS,
  UserRole.PENGURUS_MASJID,
]);
const READ_ONLY_ROLE_SET: ReadonlySet<string> = new Set([
  "AUDITOR",
  UserRole.PENGAWAS,
]);

const PLATFORM_ROLE_ALIASES: ReadonlyMap<string, RbacRole> = new Map([
  ["SUPER_ADMIN", "SUPER_ADMIN"],
  ["ADMIN_LTMNU", "ADMIN_LTMNU"],
  ["LTMNU_ADMIN", "ADMIN_LTMNU"],
  ["ADMIN LTMNU", "ADMIN_LTMNU"],
  ["LTMNU ADMIN", "ADMIN_LTMNU"],
]);

export function normalizePlatformOrTenantRole(role?: string | null): string {
  if (!role) return "";
  const upper = role.trim().toUpperCase();
  return PLATFORM_ROLE_ALIASES.get(upper) ?? upper;
}

export function isPlatformRole(role?: string | null): boolean {
  const normalized = normalizePlatformOrTenantRole(role);
  if (!normalized) return false;
  return PLATFORM_ROLE_SET.has(normalized);
}

export function isTenantRole(role?: string | null): boolean {
  if (!role) return false;
  return TENANT_ROLE_SET.has(role.trim().toUpperCase());
}

export function isReadOnlyRole(role?: string | null): boolean {
  if (!role) return false;
  return READ_ONLY_ROLE_SET.has(role.trim().toUpperCase());
}

export interface RoleDefinition {
  readonly label: string;
  readonly permissions: readonly Permission[];
}

const SUPER_ADMIN_PLATFORM_PERMISSIONS: readonly Permission[] = [
  Permissions.DASHBOARD_VIEW,
  Permissions.MOSQUES_READ,
  Permissions.MOSQUES_MANAGE,
  Permissions.USERS_READ,
  Permissions.USERS_MANAGE,
  Permissions.AUDIT_READ,
  Permissions.SETTINGS_MANAGE,
  Permissions.PLATFORM_BILLING_MANAGE,
  Permissions.PLATFORM_MONITORING_READ,
  Permissions.PLATFORM_TENANTS_VERIFY,
  Permissions.PLATFORM_ADOPTION_READ,
];

const ADMIN_LTMNU_PERMISSIONS: readonly Permission[] = [
  Permissions.DASHBOARD_VIEW,
  Permissions.MOSQUES_READ,
  Permissions.MOSQUES_MANAGE,
  Permissions.PLATFORM_TENANTS_VERIFY,
  Permissions.PLATFORM_ADOPTION_READ,
];

const OWNER_PERMISSIONS: readonly Permission[] = [
  Permissions.DASHBOARD_VIEW,
  Permissions.FUNDS_READ,
  Permissions.FUNDS_WRITE,
  Permissions.ACCOUNTS_READ,
  Permissions.ACCOUNTS_WRITE,
  Permissions.JOURNALS_READ,
  Permissions.JOURNALS_CREATE,
  Permissions.JOURNALS_APPROVE,
  Permissions.JOURNALS_REVERSE,
  Permissions.PERIODS_CLOSE,
  Permissions.RECONCILIATION_MANAGE,
  Permissions.DONATIONS_READ,
  Permissions.DONATIONS_MANAGE,
  Permissions.REPORTS_READ,
  Permissions.REPORTS_EXPORT,
  Permissions.MOSQUES_READ,
  Permissions.MOSQUES_MANAGE,
  Permissions.USERS_READ,
  Permissions.USERS_MANAGE,
  Permissions.AUDIT_READ,
  Permissions.SETTINGS_MANAGE,
];

const TREASURER_PERMISSIONS: readonly Permission[] = [
  Permissions.DASHBOARD_VIEW,
  Permissions.FUNDS_READ,
  Permissions.FUNDS_WRITE,
  Permissions.ACCOUNTS_READ,
  Permissions.ACCOUNTS_WRITE,
  Permissions.JOURNALS_READ,
  Permissions.JOURNALS_CREATE,
  Permissions.JOURNALS_REVERSE,
  Permissions.RECONCILIATION_MANAGE,
  Permissions.DONATIONS_READ,
  Permissions.DONATIONS_MANAGE,
  Permissions.REPORTS_READ,
  Permissions.REPORTS_EXPORT,
  Permissions.MOSQUES_READ,
];

const AUDITOR_PERMISSIONS: readonly Permission[] = [
  Permissions.DASHBOARD_VIEW,
  Permissions.FUNDS_READ,
  Permissions.ACCOUNTS_READ,
  Permissions.JOURNALS_READ,
  Permissions.DONATIONS_READ,
  Permissions.REPORTS_READ,
  Permissions.REPORTS_EXPORT,
  Permissions.MOSQUES_READ,
  Permissions.AUDIT_READ,
];

const STAFF_PERMISSIONS: readonly Permission[] = [
  Permissions.DASHBOARD_VIEW,
  Permissions.FUNDS_READ,
  Permissions.ACCOUNTS_READ,
  Permissions.JOURNALS_READ,
  Permissions.DONATIONS_READ,
  Permissions.REPORTS_READ,
  Permissions.MOSQUES_READ,
];

export const roleConfig: Record<string, RoleDefinition> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    permissions: SUPER_ADMIN_PLATFORM_PERMISSIONS,
  },
  ADMIN_LTMNU: {
    label: "Admin LTMNU",
    permissions: ADMIN_LTMNU_PERMISSIONS,
  },
  OWNER: {
    label: "Ketua DKM",
    permissions: OWNER_PERMISSIONS,
  },
  TREASURER: {
    label: "Bendahara",
    permissions: TREASURER_PERMISSIONS,
  },
  AUDITOR: {
    label: "Pengawas",
    permissions: AUDITOR_PERMISSIONS,
  },
  STAFF: {
    label: "Pengurus Masjid",
    permissions: STAFF_PERMISSIONS,
  },
  [UserRole.KETUA_DKM]: {
    label: "Ketua DKM",
    permissions: OWNER_PERMISSIONS,
  },
  [UserRole.BENDAHARA]: {
    label: "Bendahara",
    permissions: TREASURER_PERMISSIONS,
  },
  [UserRole.PENGAWAS]: {
    label: "Pengawas",
    permissions: AUDITOR_PERMISSIONS,
  },
  [UserRole.PENGURUS_MASJID]: {
    label: "Pengurus Masjid",
    permissions: STAFF_PERMISSIONS,
  },
  [UserRole.JAMAAH]: {
    label: "Jamaah",
    permissions: [Permissions.DASHBOARD_VIEW, Permissions.MOSQUES_READ],
  },
};

export function getRolePermissions(role?: string): readonly Permission[] {
  if (!role) {
    return [];
  }
  return (
    roleConfig[role]?.permissions ??
    roleConfig[role.toUpperCase()]?.permissions ??
    []
  );
}

export function hasRolePermission(
  role: string | undefined,
  permission: Permission,
): boolean {
  return getRolePermissions(role).includes(permission);
}
