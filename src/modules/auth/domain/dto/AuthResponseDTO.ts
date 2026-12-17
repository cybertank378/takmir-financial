export interface AuthUserDTO {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  role: string;
  fullName: string;
  email: string;
}

export interface AuthSessionResponseDTO {
  user: AuthUserDTO;
  expiresAt?: number;
}

export interface AuthMessageResponseDTO {
  message: string;
}

export interface BackendAuthPayload {
  user_id?: string;
  userId?: string;
  tenant_id?: string;
  tenantId?: string;
  tenant_slug?: string;
  tenantSlug?: string;
  role?: string;
  full_name?: string;
  fullName?: string;
  email?: string;
  access_token?: string;
  accessToken?: string;
  refresh_token?: string;
  refreshToken?: string;
  expires_at?: number;
  expiresAt?: number;
  user?: {
    id?: string;
    user_id?: string;
    tenant_id?: string;
    tenant_slug?: string;
    role?: string;
    full_name?: string;
    fullName?: string;
    email?: string;
  };
}
