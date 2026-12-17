export interface LoginRequestDTO {
  email: string;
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
  token: string;
}

export interface ForgotPasswordRequestDTO {
  email: string;
}

export interface ResetPasswordRequestDTO {
  token: string;
  newPassword: string;
}
