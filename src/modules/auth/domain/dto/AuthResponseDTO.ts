import type { DemoPersonaKey } from "@/modules/auth/domain/dto/AuthRequestDTO";

export interface DemoPersonaDTO {
  persona: DemoPersonaKey;
  label: string;
  role: DemoPersonaKey;
  workspace: "PLATFORM" | "TENANT";
  accountName: string;
  description: string;
  mosqueName: string | null;
  tenantSlug: string | null;
}

export interface AuthUserDTO {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  role: string;
  platformRole: string;
  isPlatformRole: boolean;
  isDemo?: boolean;
  onboardingRequired: boolean;
  mosqueName: string | null;
  mosqueType: string | null;
  tenantStatus: string | null;
  planCode: string | null;
  subscriptionStatus: string | null;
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

export interface PublicTenantIdentityDTO {
  slug: string;
  mosqueName: string;
  mosqueCode?: string | null;
  mosqueType: string | null;
  region: string | null;
  address: string | null;
  status?: string | null;
  publicTransparencyEnabled: boolean;
}

export interface BackendTenantSessionPayload {
  user_id?: string;
  userId?: string;
  effective_role?: string;
  effectiveRole?: string;
  platform_role?: string;
  platformRole?: string;
  is_platform_role?: boolean;
  isPlatformRole?: boolean;
  is_demo?: boolean;
  isDemo?: boolean;
  onboarding_required?: boolean;
  onboardingRequired?: boolean;
  full_name?: string;
  fullName?: string;
  name?: string;
  email?: string;
  tenant?: {
    tenant_id?: string | null;
    tenantId?: string | null;
    id?: string | null;
    slug?: string | null;
    mosque_name?: string | null;
    mosqueName?: string | null;
    name?: string | null;
    mosque_type?: string | null;
    mosqueType?: string | null;
    status?: string | null;
    plan_code?: string | null;
    planCode?: string | null;
    subscription_status?: string | null;
    subscriptionStatus?: string | null;
  } | null;
}

export interface BackendAuthPayload {
  id?: string;
  user_id?: string;
  userId?: string;
  tenant_id?: string | null;
  tenantId?: string | null;
  mosqueId?: string | null;
  mosque_id?: string | null;
  mosqueName?: string | null;
  mosque_name?: string | null;
  mosqueType?: string | null;
  mosque_type?: string | null;
  tenant_slug?: string | null;
  tenantSlug?: string | null;
  tenant_status?: string | null;
  tenantStatus?: string | null;
  plan_code?: string | null;
  planCode?: string | null;
  subscription_status?: string | null;
  subscriptionStatus?: string | null;
  role?: string;
  effective_role?: string;
  effectiveRole?: string;
  platform_role?: string;
  platformRole?: string;
  is_platform_role?: boolean;
  isPlatformRole?: boolean;
  is_demo?: boolean;
  isDemo?: boolean;
  onboarding_required?: boolean;
  onboardingRequired?: boolean;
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
  tenant?: BackendTenantSessionPayload["tenant"];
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
