export const CONSTANTS_API = {
  HEALTH: {
    HEALTHZ: "/healthz",
    READYZ: "/readyz",
  },
  AUTH: {
    LOGIN: "/api/v1/auth/login",
    REGISTER_TENANT: "/api/v1/auth/register-tenant",
    REFRESH: "/api/v1/auth/refresh",
    LOGOUT: "/api/v1/auth/logout",
    VERIFY_EMAIL: "/api/v1/auth/verify-email",
    FORGOT_PASSWORD: "/api/v1/auth/forgot-password",
    RESET_PASSWORD: "/api/v1/auth/reset-password",
  },
  TENANTS: {
    ME: "/api/v1/tenants/me",
    LIST: "/api/v1/tenants",
    BY_ID: (id: string) => `/api/v1/tenants/${id}`,
    MEMBERS: "/api/v1/tenants/members",
    MEMBER_BY_ID: (id: string) => `/api/v1/tenants/members/${id}`,
  },
  LEDGER: {
    FUNDS: "/api/v1/ledger/funds",
    FUND_SUMMARY: "/api/v1/ledger/funds/summary",
    FUND_BY_ID: (id: string) => `/api/v1/ledger/funds/${id}`,
    ACCOUNTS: "/api/v1/ledger/accounts",
    ACCOUNT_BY_ID: (id: string) => `/api/v1/ledger/accounts/${id}`,
    JOURNALS: "/api/v1/ledger/journals",
    JOURNAL_BY_ID: (id: string) => `/api/v1/ledger/journals/${id}`,
    JOURNAL_APPROVE: (id: string) => `/api/v1/ledger/journals/${id}/approve`,
    JOURNAL_REVERSE: (id: string) => `/api/v1/ledger/journals/${id}/reverse`,
    TRANSACTION_INCOME: "/api/v1/ledger/transactions/income",
    TRANSACTION_EXPENSE: "/api/v1/ledger/transactions/expense",
    TRANSACTION_TRANSFER: "/api/v1/ledger/transactions/transfer",
    PERIODS_CLOSE: "/api/v1/ledger/periods/close",
  },
  DONATIONS: {
    CAMPAIGNS: "/api/v1/donations/campaigns",
    DONATIONS: "/api/v1/donations",
  },
  REPORTS: {
    SUMMARY: "/api/v1/reports/summary",
    ISAK35: "/api/v1/reports/isak35",
  },
  PUBLIC: {
    TV_SUMMARY: (slug: string) => `/api/v1/public/${slug}/tv-summary`,
  },
} as const;
