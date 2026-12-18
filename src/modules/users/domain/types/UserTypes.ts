import type { UserRole } from "@/libs/enums";

export type TenantMemberRole = "OWNER" | "TREASURER" | "AUDITOR" | "STAFF";

export type DomainUserRole =
  | UserRole
  | TenantMemberRole
  | "SUPER_ADMIN"
  | "ADMIN_LTMNU";
