export interface LoginRequestDTO {
  identifier?: string;
  email?: string;
  password: string;
}

export interface RegisterTenantRequestDTO {
  mosqueName: string;
  tenantSlug: string;
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

export interface RefreshTokenRequestDTO {
  refreshToken: string;
}

export interface LogoutRequestDTO {
  accessToken?: string;
  refreshToken?: string;
}

export interface VerifyEmailRequestDTO {
  email?: string;
  otp?: string;
  token?: string;
}

export interface ForgotPasswordRequestDTO {
  email: string;
}

export interface ResetPasswordRequestDTO {
  email?: string;
  otp?: string;
  token?: string;
  newPassword: string;
  confirmPassword?: string;
}

export const DEMO_PERSONA_KEYS = [
  "SUPER_ADMIN",
  "ADMIN_LTMNU",
  "OWNER",
  "TREASURER",
  "AUDITOR",
  "STAFF",
] as const;

export type DemoPersonaKey = (typeof DEMO_PERSONA_KEYS)[number];

export interface DemoLoginRequestDTO {
  persona: DemoPersonaKey;
}

export interface ChangePasswordRequestDTO {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  accessToken?: string;
}
