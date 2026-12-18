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
  id?: string;
  user_id?: string;
  userId?: string;
  tenant_id?: string | null;
  tenantId?: string | null;
  mosqueId?: string | null;
  mosque_id?: string | null;
  tenant_slug?: string | null;
  tenantSlug?: string | null;
  role?: string;
  name?: string;
  full_name?: string;
  fullName?: string;
  email?: string;
  username?: string;
  access_token?: string;
  accessToken?: string;
  refresh_token?: string;
  refreshToken?: string;
  expires_at?: number;
  expiresAt?: number;
  user?: {
    id?: string;
    user_id?: string;
    tenant_id?: string | null;
    mosqueId?: string | null;
    mosque_id?: string | null;
    tenant_slug?: string | null;
    role?: string;
    name?: string;
    full_name?: string;
    fullName?: string;
    email?: string;
  };
}
