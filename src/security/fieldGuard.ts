import type { Permission } from "./Permissions";
import { hasRolePermission } from "./rbacConfig";

export const DEFAULT_RESTRICTED_FIELDS = [
  "passwordHash",
  "refreshToken",
  "secretKey",
  "apiKey",
] as const;

export function canAccess(
  role: string | undefined,
  permission?: Permission | readonly Permission[],
): boolean {
  if (!permission) {
    return true;
  }

  if (!role) {
    return false;
  }

  if (Array.isArray(permission)) {
    return permission.some((perm) => hasRolePermission(role, perm));
  }

  return hasRolePermission(role, permission as Permission);
}

export function filterSensitiveFields<T extends Record<string, unknown>>(
  record: T,
  role: string | undefined,
  allowedFieldsByRole?: Partial<Record<string, readonly (keyof T)[]>>,
  alwaysHiddenFields: readonly string[] = DEFAULT_RESTRICTED_FIELDS,
): Partial<T> {
  const result: Partial<T> = {};
  const hiddenSet = new Set<string>(alwaysHiddenFields);

  const restrictedRoleFields =
    role && allowedFieldsByRole ? allowedFieldsByRole[role] : undefined;

  for (const key of Object.keys(record) as Array<keyof T>) {
    const keyName = String(key);
    if (hiddenSet.has(keyName)) {
      continue;
    }
    if (restrictedRoleFields && !restrictedRoleFields.includes(key)) {
      continue;
    }
    result[key] = record[key];
  }

  return result;
}

export function omitFieldsForRoles<T extends Record<string, unknown>>(
  record: T,
  role: string | undefined,
  hiddenFieldsByRole: Partial<Record<string, readonly (keyof T)[]>>,
): Partial<T> {
  const hiddenForRole = new Set<string>([
    ...DEFAULT_RESTRICTED_FIELDS,
    ...((role && hiddenFieldsByRole[role]?.map(String)) ?? []),
  ]);

  const result: Partial<T> = {};
  for (const key of Object.keys(record) as Array<keyof T>) {
    if (!hiddenForRole.has(String(key))) {
      result[key] = record[key];
    }
  }

  return result;
}
