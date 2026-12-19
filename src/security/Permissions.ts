export const Permissions = {
  DASHBOARD_VIEW: "dashboard:view",

  FUNDS_READ: "funds:read",
  FUNDS_WRITE: "funds:write",

  ACCOUNTS_READ: "accounts:read",
  ACCOUNTS_WRITE: "accounts:write",

  JOURNALS_READ: "journals:read",
  JOURNALS_CREATE: "journals:create",
  JOURNALS_APPROVE: "journals:approve",
  JOURNALS_REVERSE: "journals:reverse",

  PERIODS_CLOSE: "periods:close",
  RECONCILIATION_MANAGE: "reconciliation:manage",

  DONATIONS_READ: "donations:read",
  DONATIONS_MANAGE: "donations:manage",

  REPORTS_READ: "reports:read",
  REPORTS_EXPORT: "reports:export",

  MOSQUES_READ: "mosques:read",
  MOSQUES_MANAGE: "mosques:manage",

  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",

  AUDIT_READ: "audit:read",
  SETTINGS_MANAGE: "settings:manage",

  PLATFORM_BILLING_MANAGE: "platform:billing:manage",
  PLATFORM_MONITORING_READ: "platform:monitoring:read",
  PLATFORM_TENANTS_VERIFY: "platform:tenants:verify",
  PLATFORM_ADOPTION_READ: "platform:adoption:read",
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];
