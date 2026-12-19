export const PUBLIC_ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  VERIFY_EMAIL: "/verify-email",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  CHANGE_PASSWORD: "/change-password",
  PORTAL: "/portal",
  PORTAL_ABOUT: "/portal/tentang",
  PORTAL_FEATURES: "/portal/keunggulan",
  PORTAL_DIRECTORY: "/portal/direktori",
  PUBLIC_PREFIX: "/public",
  PUBLIC_TV: "/public/tv",
} as const;

export const PROTECTED_ROUTES = {
  DASHBOARD: "/dashboard",
  JOURNALS: "/dashboard/journals",
  RECONCILIATION: "/dashboard/reconciliation",
  FUNDS: "/dashboard/funds",
  ACCOUNTS: "/dashboard/accounts",
  REPORTS: "/dashboard/reports",
  DONATIONS: "/dashboard/donations",
  MOSQUES: "/dashboard/mosques",
  VERIFICATIONS: "/dashboard/verifications",
  ADOPTION: "/dashboard/adoption",
  BILLING: "/dashboard/billing",
  MONITORING: "/dashboard/monitoring",
  AUDIT_LOGS: "/dashboard/audit-logs",
  USERS: "/dashboard/users",
  PROFILE: "/dashboard/profile",
  SETTINGS: "/dashboard/settings",
} as const;

export const PUBLIC_API_PREFIXES = [
  "/api/auth/",
  "/api/public/",
  "/api/health",
] as const;

export const PUBLIC_PAGE_PATHS = [
  PUBLIC_ROUTES.HOME,
  PUBLIC_ROUTES.PORTAL,
  PUBLIC_ROUTES.PORTAL_ABOUT,
  PUBLIC_ROUTES.PORTAL_FEATURES,
  PUBLIC_ROUTES.PORTAL_DIRECTORY,
  PUBLIC_ROUTES.LOGIN,
  PUBLIC_ROUTES.REGISTER,
  PUBLIC_ROUTES.VERIFY_EMAIL,
  PUBLIC_ROUTES.FORGOT_PASSWORD,
  PUBLIC_ROUTES.RESET_PASSWORD,
] as const;

export const EXTERNAL_URLS = {
  TAKMIR_DIGITAL_REGISTER:
    "https://takmirdigital.ltmnukotatangerang.com/register",
  TAKMIR_DIGITAL_FORGOT_PASSWORD:
    "https://takmirdigital.ltmnukotatangerang.com/forgot-password",
} as const;

export const ROUTES = {
  ...PUBLIC_ROUTES,
  ...PROTECTED_ROUTES,
} as const;
