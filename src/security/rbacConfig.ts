import { UserRole } from "@/libs/enums";
import { type Permission, Permissions } from "./Permissions";

export type RbacRole =
  | "SUPER_ADMIN"
  | "OWNER"
  | "TREASURER"
  | "AUDITOR"
  | "STAFF";

export interface RoleDefinition {
  readonly label: string;
  readonly permissions: readonly Permission[];
}

const ALL_PERMISSIONS: readonly Permission[] = Object.values(Permissions);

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
  Permissions.JOURNALS_CREATE,
  Permissions.DONATIONS_READ,
  Permissions.REPORTS_READ,
  Permissions.MOSQUES_READ,
];

export const roleConfig: Record<string, RoleDefinition> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    permissions: ALL_PERMISSIONS,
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
  return roleConfig[role]?.permissions ?? [];
}

export function hasRolePermission(
  role: string | undefined,
  permission: Permission,
): boolean {
  return getRolePermissions(role).includes(permission);
}
